// Náhrada supabase-js klienta nad Cloudflare D1 pre ?BLIZKO! herný server.
//
// Použitie (Cloudflare Worker, binding DB v wrangler.toml):
//   import { createD1Client } from './d1-client.ts'
//   const supabase = createD1Client(env.DB)
// Zvyšok kódu (game-core.ts, suboj.ts, admin.ts) volá supabase.from(...)
// a supabase.rpc(...) presne ako doteraz — bez zmien volaní. Pozor:
// env.DB existuje len v rámci requestu, takže klient sa vytvára per
// request (nie modulová konštanta ako v db.ts pre Supabase).
//
// Návrh úložiska (schéma: schema.sql vedľa tohto súboru):
// Každá tabuľka má id TEXT PRIMARY KEY, data TEXT (JSON celého riadku
// presne v tvare, aký vracal Postgres/PostgREST) + extrahované stĺpce
// pre polia, podľa ktorých sa reálne filtruje/radí (zistené grepom
// .eq/.in/.gte/.like/.ilike/.order nad supabase/functions). Shim pri
// každom zápise extrahované stĺpce prepíše z data, takže sa nikdy
// nerozídu. Filtre na neextrahované polia idú cez json_extract(data,…),
// takže funguje aj dynamický kľúč (napr. expect v updateGuessState).
//
// Prečo nie plné stĺpce podľa migrácií: riadky nesú veľa JSONB stavov
// (kviz_state, kresli_state, …), schéma sa vyvíjala 27 migráciami a kód
// je tolerantný voči chýbajúcim stĺpcom; plné stĺpce by znamenali
// mapovanie typov (bool/int/timestamptz/uuid[]/jsonb) pre ~90 stĺpcov
// a každá nová hra = migrácia. Blob + extrakcia drží jeden zdroj pravdy
// (data) a indexy len tam, kde ich dotazy potrebujú.
//
// Vedome NEPOKRYTÉ / odlišnosti oproti Postgresu:
// - Žiadne CHECK constrainty (mode/status/kind…): neplatná hodnota sa
//   uloží. Fallbacky v kóde na chybu 23514 / PGRST204 (chýbajúci stĺpec)
//   sa preto nikdy nespustia — všetky polia sa prijmú vrátane
//   neznámych (uložia sa do data). Dôsledok: daily_challenge_results
//   kind='obrazok' sa teraz zapíše (PG check ho odmietal).
// - FK kaskády nie sú v schéme, robí ich shim pri delete (games,
//   players, missions) v jednom D1 batchi.
// - created_at a ostatné *_at sa normalizujú na ISO …Z (PG vracal
//   …+00:00); kód ich parsuje cez Date.parse, poradie je konzistentné.
// - daily_results / daily_challenge_results id je UUID string namiesto
//   bigint identity; kód ho používa len ako nepriehľadný kľúč.
// - order() bez explicitného poradia: sekundárne rowid ASC (PG poradie
//   pri zhode negarantoval).
// - rpc suboj_* bežia ako čítanie + CAS zápis s retry (ako fallback
//   updateSuboj), nie ako jeden UPDATE s row lockom; sémantika vrátane
//   chybových textov je rovnaká, pri 15 súbežných tímoch môže byť
//   viac opakovaní pokusov.
// deno-lint-ignore-file no-explicit-any

export interface D1PreparedStatementLike {
  bind(...params: unknown[]): D1PreparedStatementLike
  all<T = any>(): Promise<{ results: T[]; success: boolean; meta?: any }>
  first<T = any>(): Promise<T | null>
  run(): Promise<{ success: boolean; meta?: any }>
}

export interface D1DatabaseLike {
  prepare(sql: string): D1PreparedStatementLike
  batch<T = any>(
    statements: D1PreparedStatementLike[],
  ): Promise<{ results: T[]; success: boolean; meta?: any }[]>
}

export interface DbError {
  code: string
  message: string
  details: string | null
  hint: string | null
}

export interface DbResult {
  data: any
  error: DbError | null
  count: number | null
  status: number
  statusText: string
}

type Row = Record<string, unknown>

// ---------------------------------------------------------------------------
// Register tabuliek: extrahované stĺpce, defaulty a povinné polia podľa
// migrácií supabase/migrations/0001–0027. Musí sedieť so schema.sql.
// kind: text | bool (0/1) | int | real | jsonText (hodnota JSON cesty ako
// text, sémantika operátora ->>) | lower (JS toLowerCase, pre unikátnosť
// a ilike s diakritikou — SQLite lower() skladá len ASCII).
// ---------------------------------------------------------------------------

type ExtractKind = 'text' | 'bool' | 'int' | 'real' | 'jsonText' | 'lower'

interface ExtractDef {
  column: string
  path: string[]
  kind: ExtractKind
  /** Reťazec poľa vo filtri, ktorý na tento stĺpec mapuje. */
  filter?: string
}

const T = (field: string): ExtractDef => ({ column: field, path: [field], kind: 'text', filter: field })
const B = (field: string): ExtractDef => ({ column: field, path: [field], kind: 'bool', filter: field })
const I = (field: string): ExtractDef => ({ column: field, path: [field], kind: 'int', filter: field })
const R = (field: string): ExtractDef => ({ column: field, path: [field], kind: 'real', filter: field })
const L = (field: string): ExtractDef => ({ column: `${field}_lower`, path: [field], kind: 'lower' })
const J = (column: string, path: string[], filter: string): ExtractDef => ({
  column,
  path,
  kind: 'jsonText',
  filter,
})

interface TableDef {
  extracted: ExtractDef[]
  /** Statické defaulty z migrácií (bez časových pečiatok). */
  defaults: Row
  /** Polia, ktoré defaultujú na now() (created_at / updated_at). */
  timestamps: string[]
  /** NOT NULL polia bez defaultu — chýbajúce = chyba 23502 ako v PG. */
  required: string[]
  /** false = riadok v PG nemá id (dealt_words, daily_stats, daily_visitors);
   *  id stĺpec je vtedy len interný kľúč a do data sa nedostane. */
  visibleId: boolean
}

const TABLES: Record<string, TableDef> = {
  games: {
    extracted: [
      T('code'), T('status'), T('mode'), T('created_at'), B('is_test'),
      J('kviz_version', ['kviz_state', 'version'], 'kviz_state->>version'),
      J('kviz_suboj', ['kviz_state', 'suboj'], 'kviz_state->>suboj'),
      J('chameleon_version', ['chameleon_state', 'version'], 'chameleon_state->>version'),
      J('kresli_version', ['kresli_state', 'version'], 'kresli_state->>version'),
      J('hadajkto_version', ['hadajkto_state', 'version'], 'hadajkto_state->>version'),
      J('tiebreak_version', ['tiebreak_state', 'version'], 'tiebreak_state->>version'),
      J(
        'asociacie_special_round',
        ['asociacie_state', 'classic', 'specialRound'],
        'asociacie_state->classic->>specialRound',
      ),
    ],
    defaults: {
      status: 'lobby', mode: 'classic', host_player_id: null,
      duration_seconds: null, ends_at: null, intro_until: null, round: 1,
      target_score: null, is_test: false, paused_remaining_ms: null,
      tiebreak_state: null, chameleon_state: null, kresli_state: null,
      hadajkto_state: null, asociacie_state: null, neprezrad_state: null,
      kviz_state: null, pesnicka_state: null, obrazok_state: null,
    },
    timestamps: ['created_at'],
    required: ['code'],
    visibleId: true,
  },
  players: {
    extracted: [
      T('game_id'), T('token_hash'), B('active'), B('is_bot'),
      T('created_at'), I('total_points'), I('score'), L('name'),
    ],
    defaults: {
      token_hash: null, is_host: false, is_bot: false, active: true,
      total_points: 0, score: 0, last_seen_at: null,
    },
    timestamps: ['created_at'],
    required: ['game_id', 'name'],
    visibleId: true,
  },
  missions: {
    extracted: [
      T('game_id'), T('hunter_id'), T('target_id'), T('status'),
      I('round'), T('created_at'),
    ],
    defaults: { status: 'active', round: 1, word: null, difficulty: null, completed_at: null },
    timestamps: ['created_at'],
    required: ['game_id', 'hunter_id', 'target_id', 'kind', 'template'],
    visibleId: true,
  },
  reactions: {
    extracted: [T('mission_id'), T('player_id'), T('created_at')],
    defaults: {},
    timestamps: ['created_at'],
    required: ['mission_id', 'player_id', 'emoji'],
    visibleId: true,
  },
  custom_words: {
    extracted: [T('game_id'), L('word'), T('created_at')],
    defaults: { added_by: null, category: null },
    timestamps: ['created_at'],
    required: ['game_id', 'word'],
    visibleId: true,
  },
  dealt_words: {
    extracted: [T('game_id'), T('word')],
    defaults: { round: 1 },
    timestamps: ['created_at'],
    required: ['game_id', 'word'],
    visibleId: false,
  },
  bug_reports: {
    extracted: [T('created_at'), L('message')],
    defaults: { game_code: null, player_name: null, email: null },
    timestamps: ['created_at'],
    required: ['message'],
    visibleId: true,
  },
  guess_state: {
    extracted: [
      T('game_id'), T('describer_id'), T('status'), T('buzzed_by'),
      B('swapped'), I('round'),
    ],
    defaults: {
      word_no: 1, round: 1, status: 'hinting', buzzed_by: null,
      eliminated: [], swapped: false, question_order: [], question_idx: 0,
      describer_counts: {}, streaks: {},
    },
    timestamps: ['created_at'],
    required: ['game_id', 'describer_id', 'word'],
    visibleId: true,
  },
  daily_stats: {
    extracted: [T('day'), I('games'), I('players')],
    defaults: { games: 0, players: 0 },
    timestamps: [],
    required: ['day'],
    visibleId: false,
  },
  push_subscriptions: {
    extracted: [T('game_id'), T('player_id'), T('created_at')],
    defaults: {},
    timestamps: ['created_at'],
    required: ['game_id', 'player_id', 'endpoint', 'p256dh', 'auth'],
    visibleId: true,
  },
  daily_visitors: {
    extracted: [T('day'), T('visitor_id')],
    defaults: {},
    timestamps: [],
    required: ['day', 'visitor_id'],
    visibleId: false,
  },
  device_push_subscriptions: {
    extracted: [T('device_id'), T('endpoint')],
    defaults: {},
    timestamps: ['created_at', 'updated_at'],
    required: ['device_id', 'endpoint', 'p256dh', 'auth'],
    visibleId: true,
  },
  daily_results: {
    extracted: [
      T('day'), T('game_id'), T('player_id'), I('round_no'),
      T('name_key'), T('created_at'),
    ],
    defaults: { round_no: 1, points: 0, is_winner: false },
    timestamps: ['created_at'],
    required: ['day', 'game_id', 'player_id', 'mode', 'name', 'name_key'],
    visibleId: true,
  },
  daily_challenge_results: {
    extracted: [
      T('day'), T('kind'), T('name_key'), I('points'), R('seconds'),
      T('created_at'),
    ],
    defaults: { points: 0, seconds: null, detail: null },
    timestamps: ['created_at', 'updated_at'],
    required: ['day', 'kind', 'name', 'name_key'],
    visibleId: true,
  },
}

export const D1_TABLE_NAMES = Object.keys(TABLES)

// ---------------------------------------------------------------------------
// Pomocné funkcie
// ---------------------------------------------------------------------------

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/

function uuid(): string {
  return crypto.randomUUID()
}

function nowIso(): string {
  return new Date().toISOString()
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms))
}

/** Odstráni undefined hodnoty (JSON serializácia supabase-js ich zahodí). */
function cleanPayload(payload: Row): Row {
  const out: Row = {}
  for (const [k, v] of Object.entries(payload)) {
    if (v !== undefined) out[k] = v
  }
  return out
}

/** *_at / ends_at / intro_until normalizuje na ISO …Z, ak sa dajú parsovať. */
function normalizeDates(row: Row): Row {
  for (const k of Object.keys(row)) {
    if (!/(_at|ends_at|intro_until)$/.test(k)) continue
    const v = row[k]
    if (typeof v !== 'string') continue
    const ms = Date.parse(v)
    if (Number.isFinite(ms)) row[k] = new Date(ms).toISOString()
  }
  return row
}

function dig(row: Row, path: string[]): unknown {
  let cur: unknown = row
  for (const p of path) {
    if (cur === null || typeof cur !== 'object') return undefined
    cur = (cur as Row)[p]
  }
  return cur
}

/** Hodnota extrahovaného stĺpca z riadku (alebo z patchu). */
function extractedValue(def: ExtractDef, row: Row): string | number | null {
  const v = dig(row, def.path)
  if (v === undefined || v === null) return null
  switch (def.kind) {
    case 'bool':
      return v === true || v === 'true' || v === 1 ? 1 : 0
    case 'int':
    case 'real': {
      const n = Number(v)
      return Number.isFinite(n) ? n : null
    }
    case 'lower':
      return String(v).toLowerCase()
    case 'jsonText':
      // Sémantika PG ->>: boolean ako 'true'/'false', číslo ako text.
      if (typeof v === 'boolean') return v ? 'true' : 'false'
      if (typeof v === 'object') return JSON.stringify(v)
      return String(v)
    default:
      return typeof v === 'object' ? JSON.stringify(v) : String(v)
  }
}

function dbError(code: string, message: string): DbError {
  return { code, message, details: null, hint: null }
}

function errorResult(error: DbError): DbResult {
  const status = error.code === '23505' ? 409 : error.code === 'PGRST116' ? 406 : 400
  return { data: null, error, count: null, status, statusText: '' }
}

function okResult(data: any, count: number | null = null, status = 200): DbResult {
  return { data, error: null, count, status, statusText: status === 201 ? 'Created' : 'OK' }
}

/** SQLite/D1 chybu preloží na PG kódy, na ktoré sa kód spolieha. */
function mapSqlError(e: unknown): DbError {
  const message = e instanceof Error ? e.message : String(e)
  if (/UNIQUE constraint failed/i.test(message)) {
    return dbError('23505', `duplicate key value violates unique constraint (${message})`)
  }
  if (/NOT NULL constraint failed/i.test(message)) return dbError('23502', message)
  if (/CHECK constraint failed/i.test(message)) return dbError('23514', message)
  if (/no such table/i.test(message)) return dbError('42P01', message)
  return dbError('XX000', message)
}

// --- Rozklad názvu poľa: 'code', 'kviz_state->version', 'a->b->>c' --------

interface FieldRef {
  path: string[]
  /** Posledný operátor bol ->> (text), nie -> (JSON hodnota). */
  text: boolean
  raw: string
}

function parseField(field: string): FieldRef | null {
  const parts = field.split(/(->>|->)/)
  const path: string[] = []
  let text = false
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 1) {
      text = parts[i] === '->>'
      continue
    }
    const seg = parts[i].trim()
    if (!IDENT.test(seg)) return null
    path.push(seg)
  }
  if (path.length === 0) return null
  if (path.length === 1) text = false
  return { path, text, raw: field }
}

function jsonPath(path: string[]): string {
  return `'$."${path.join('"."')}"'`
}

/** SQL výraz pre ->> (text) nad data blobom, vrátane booleanov. */
function jsonTextExpr(path: string[]): string {
  const p = jsonPath(path)
  return `(CASE json_type(data, ${p}) WHEN 'true' THEN 'true' WHEN 'false' THEN 'false' ` +
    `WHEN 'null' THEN NULL ELSE CAST(json_extract(data, ${p}) AS TEXT) END)`
}

interface ResolvedField {
  expr: string
  kind: ExtractKind | 'json'
  ref: FieldRef
}

function resolveField(table: string, field: string): ResolvedField | null {
  const ref = parseField(field)
  if (!ref) return null
  const def = TABLES[table]
  const extracted = def.extracted.find((d) => d.filter === field)
  if (extracted) {
    return { expr: `"${extracted.column}"`, kind: extracted.kind, ref }
  }
  if (ref.text) return { expr: jsonTextExpr(ref.path), kind: 'text', ref }
  return { expr: `json_extract(data, ${jsonPath(ref.path)})`, kind: 'json', ref }
}

/** Hodnota filtra -> bind parameter podľa druhu poľa. */
function bindValue(kind: ExtractKind | 'json', value: unknown): unknown {
  if (value === undefined) return null
  if (value === null) return null
  switch (kind) {
    case 'bool':
      return value === true || value === 'true' || value === 1 ? 1 : 0
    case 'int':
    case 'real':
      return Number(value)
    case 'json':
      if (typeof value === 'boolean') return value ? 1 : 0
      if (typeof value === 'object') return JSON.stringify(value)
      return value
    default: // text, jsonText, lower
      if (typeof value === 'boolean') return value ? 'true' : 'false'
      if (typeof value === 'object') return JSON.stringify(value)
      return String(value)
  }
}

/** LIKE vzor -> GLOB vzor (SQLite LIKE je ASCII case-insensitive,
 *  PG LIKE je case-sensitive; GLOB je case-sensitive). */
function likeToGlob(pattern: string): string {
  let out = ''
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]
    if (c === '\\' && i + 1 < pattern.length) {
      const n = pattern[++i]
      out += n === '*' || n === '?' || n === '[' || n === ']' ? `[${n}]` : n
    } else if (c === '%') out += '*'
    else if (c === '_') out += '?'
    else if (c === '*' || c === '?' || c === '[' || c === ']') out += `[${c}]`
    else out += c
  }
  return out
}

// --- Projekcia selectu ------------------------------------------------------
// Select sa prekladá na json_extract/json_type výrazy, aby D1 vracala len
// vyžiadané polia (dôležité pri ping selectoch Súboja nad veľkým
// kviz_state). json_type rozlíši boolean/objekt/pole/null od čísla/textu.

interface SelectItem {
  alias: string
  path: string[]
  text: boolean
  star: boolean
}

function parseSelect(cols: string): SelectItem[] | null {
  const items: SelectItem[] = []
  for (const rawPart of cols.split(',')) {
    const part = rawPart.trim()
    if (!part) continue
    if (part === '*') {
      items.push({ alias: '*', path: [], text: false, star: true })
      continue
    }
    const colon = part.indexOf(':')
    let alias: string
    let field: string
    if (colon >= 0) {
      alias = part.slice(0, colon).trim()
      field = part.slice(colon + 1).trim()
      if (!IDENT.test(alias)) return null
    } else {
      field = part
      const ref0 = parseField(field)
      if (!ref0) return null
      alias = ref0.path[ref0.path.length - 1]
    }
    const ref = parseField(field)
    if (!ref) return null
    items.push({ alias, path: ref.path, text: ref.text, star: false })
  }
  return items.length > 0 ? items : null
}

function projectionSql(items: SelectItem[]): string {
  const parts: string[] = []
  for (const item of items) {
    if (item.star) {
      parts.push('data AS "__data"')
      continue
    }
    const p = jsonPath(item.path)
    if (item.text) {
      parts.push(`${jsonTextExpr(item.path)} AS "${item.alias}"`)
    } else if (item.path.length === 1 && item.path[0] === 'id') {
      // id môže žiť len v id stĺpci (tabuľky bez viditeľného id).
      parts.push(`COALESCE(json_extract(data, ${p}), id) AS "id"`)
      parts.push(`COALESCE(json_type(data, ${p}), 'text') AS "__t_id"`)
    } else {
      parts.push(`json_extract(data, ${p}) AS "${item.alias}"`)
      parts.push(`json_type(data, ${p}) AS "__t_${item.alias}"`)
    }
  }
  return parts.join(', ')
}

function rowFromProjection(items: SelectItem[], raw: Row): Row {
  const out: Row = {}
  for (const item of items) {
    if (item.star) {
      Object.assign(out, JSON.parse(String(raw.__data ?? '{}')))
      continue
    }
    if (item.text) {
      out[item.alias] = raw[item.alias] ?? null
      continue
    }
    const type = raw[`__t_${item.alias}`]
    const value = raw[item.alias]
    if (type === null || type === undefined || type === 'null') out[item.alias] = null
    else if (type === 'true') out[item.alias] = true
    else if (type === 'false') out[item.alias] = false
    else if (type === 'object' || type === 'array') {
      out[item.alias] = typeof value === 'string' ? JSON.parse(value) : value
    } else out[item.alias] = value ?? null
  }
  return out
}

// ---------------------------------------------------------------------------
// Query builder — thenable ako supabase-js PostgrestFilterBuilder.
// Metódy mutujú builder a vracajú ho (kód robí q = q.eq(...) aj priame
// zreťazenie). Každé await vykoná dotaz nanovo, ako supabase-js.
// ---------------------------------------------------------------------------

interface Filter {
  sql: string
  params: unknown[]
}

interface Order {
  field: string
  ascending: boolean
  nullsFirst?: boolean
}

type Op = 'select' | 'insert' | 'update' | 'delete' | 'upsert'

const COMPARISONS: Record<string, string> = {
  eq: '=', neq: '<>', gt: '>', gte: '>=', lt: '<', lte: '<=',
}

class QueryBuilder implements PromiseLike<DbResult> {
  private op: Op = 'select'
  private payload: Row | Row[] | null = null
  private upsertOpts: { onConflict?: string; ignoreDuplicates?: boolean } = {}
  private filters: Filter[] = []
  private orders: Order[] = []
  private limitN: number | null = null
  private offsetN: number | null = null
  /** null = select() nebol zavolaný; pri mutácii to znamená data: null. */
  private selectCols: string | null = null
  private countMode: string | null = null
  private head = false
  private singleMode: 'many' | 'single' | 'maybe' = 'many'
  private builderError: DbError | null = null

  private db: D1DatabaseLike
  private table: string

  constructor(db: D1DatabaseLike, table: string) {
    this.db = db
    this.table = table
  }

  // --- operácie -----------------------------------------------------------
  select(cols?: string, opts?: { count?: string; head?: boolean }): this {
    this.selectCols = cols && cols.trim() ? cols : '*'
    if (opts?.count) this.countMode = opts.count
    if (opts?.head) this.head = true
    return this
  }

  insert(rows: Row | Row[]): this {
    this.op = 'insert'
    this.payload = rows
    return this
  }

  update(patch: Row): this {
    this.op = 'update'
    this.payload = patch
    return this
  }

  delete(): this {
    this.op = 'delete'
    return this
  }

  upsert(
    rows: Row | Row[],
    opts?: { onConflict?: string; ignoreDuplicates?: boolean },
  ): this {
    this.op = 'upsert'
    this.payload = rows
    this.upsertOpts = opts ?? {}
    return this
  }

  // --- filtre -------------------------------------------------------------
  private addComparison(op: string, field: string, value: unknown): Filter | null {
    const resolved = resolveField(this.table, field)
    if (!resolved) {
      this.builderError ??= dbError('PGRST100', `Neplatné pole filtra: ${field}`)
      return null
    }
    const sqlOp = COMPARISONS[op]
    // Porovnanie JSON objektu/pola: json_extract vracia JSON text,
    // json(?) normalizuje bindovanú hodnotu rovnako.
    const rhs = resolved.kind === 'json' && value !== null && typeof value === 'object'
      ? 'json(?)'
      : '?'
    return {
      sql: `${resolved.expr} ${sqlOp} ${rhs}`,
      params: [bindValue(resolved.kind, value)],
    }
  }

  private pushFilter(filter: Filter | null): this {
    if (filter) this.filters.push(filter)
    return this
  }

  eq(field: string, value: unknown): this {
    return this.pushFilter(this.addComparison('eq', field, value))
  }
  neq(field: string, value: unknown): this {
    return this.pushFilter(this.addComparison('neq', field, value))
  }
  gt(field: string, value: unknown): this {
    return this.pushFilter(this.addComparison('gt', field, value))
  }
  gte(field: string, value: unknown): this {
    return this.pushFilter(this.addComparison('gte', field, value))
  }
  lt(field: string, value: unknown): this {
    return this.pushFilter(this.addComparison('lt', field, value))
  }
  lte(field: string, value: unknown): this {
    return this.pushFilter(this.addComparison('lte', field, value))
  }

  like(field: string, pattern: string): this {
    const resolved = resolveField(this.table, field)
    if (!resolved) {
      this.builderError ??= dbError('PGRST100', `Neplatné pole filtra: ${field}`)
      return this
    }
    return this.pushFilter({
      sql: `${resolved.expr} GLOB ?`,
      params: [likeToGlob(String(pattern))],
    })
  }

  ilike(field: string, pattern: string): this {
    return this.pushFilter(this.ilikeFilter(field, pattern))
  }

  private ilikeFilter(field: string, pattern: string): Filter | null {
    // Ak má tabuľka <pole>_lower extrakciu, ilike ide cez ňu a skladá
    // aj diakritiku (DOPYT SÚBOJ MOZGOV, mená hráčov). Inak SQLite LIKE
    // skladá len ASCII.
    const def = TABLES[this.table]
    const lower = def?.extracted.find(
      (d) => d.kind === 'lower' && d.path.length === 1 && d.path[0] === field,
    )
    if (lower) {
      return {
        sql: `"${lower.column}" LIKE ? ESCAPE '\\'`,
        params: [String(pattern).toLowerCase()],
      }
    }
    const resolved = resolveField(this.table, field)
    if (!resolved) {
      this.builderError ??= dbError('PGRST100', `Neplatné pole filtra: ${field}`)
      return null
    }
    return { sql: `${resolved.expr} LIKE ? ESCAPE '\\'`, params: [String(pattern)] }
  }

  is(field: string, value: unknown): this {
    return this.pushFilter(this.isFilter(field, value))
  }

  private isFilter(field: string, value: unknown): Filter | null {
    const resolved = resolveField(this.table, field)
    if (!resolved) {
      this.builderError ??= dbError('PGRST100', `Neplatné pole filtra: ${field}`)
      return null
    }
    if (resolved.kind !== 'json') {
      if (value === null) return { sql: `${resolved.expr} IS NULL`, params: [] }
      if (value === true) return { sql: `${resolved.expr} = 1`, params: [] }
      if (value === false) return { sql: `${resolved.expr} = 0`, params: [] }
      return { sql: `${resolved.expr} IS ?`, params: [bindValue(resolved.kind, value)] }
    }
    const p = jsonPath(resolved.ref.path)
    if (value === null) {
      return {
        sql: `(json_type(data, ${p}) IS NULL OR json_type(data, ${p}) = 'null')`,
        params: [],
      }
    }
    if (value === true) return { sql: `json_type(data, ${p}) = 'true'`, params: [] }
    if (value === false) return { sql: `json_type(data, ${p}) = 'false'`, params: [] }
    return { sql: `${resolved.expr} IS ?`, params: [bindValue('json', value)] }
  }

  in(field: string, values: unknown[]): this {
    return this.pushFilter(this.inFilter(field, values))
  }

  private inFilter(field: string, values: unknown[]): Filter | null {
    const resolved = resolveField(this.table, field)
    if (!resolved) {
      this.builderError ??= dbError('PGRST100', `Neplatné pole filtra: ${field}`)
      return null
    }
    if (!Array.isArray(values) || values.length === 0) {
      return { sql: '1 = 0', params: [] }
    }
    const bound = values.map((v) => bindValue(resolved.kind, v))
    // D1 má limit 100 bind parametrov na statement; dlhý zoznam ide
    // ako jeden JSON parameter cez json_each.
    if (bound.length > 50) {
      return {
        sql: `${resolved.expr} IN (SELECT value FROM json_each(?))`,
        params: [JSON.stringify(bound)],
      }
    }
    return {
      sql: `${resolved.expr} IN (${bound.map(() => '?').join(', ')})`,
      params: bound,
    }
  }

  not(field: string, op: string, value: unknown): this {
    const inner = this.conditionFor(op, field, value)
    if (inner) this.filters.push({ sql: `NOT (${inner.sql})`, params: inner.params })
    return this
  }

  private conditionFor(op: string, field: string, value: unknown): Filter | null {
    if (op in COMPARISONS) return this.addComparison(op, field, value)
    if (op === 'is') return this.isFilter(field, value)
    if (op === 'in') return this.inFilter(field, value as unknown[])
    if (op === 'ilike') return this.ilikeFilter(field, String(value))
    if (op === 'like') {
      const resolved = resolveField(this.table, field)
      if (!resolved) {
        this.builderError ??= dbError('PGRST100', `Neplatné pole filtra: ${field}`)
        return null
      }
      return { sql: `${resolved.expr} GLOB ?`, params: [likeToGlob(String(value))] }
    }
    this.builderError ??= dbError('PGRST100', `Nepodporovaný operátor filtra: ${op}`)
    return null
  }

  /** PostgREST or() syntax, plochá: 'is_test.is.null,is_test.eq.false'.
   *  Vnorené and()/or() sa nepoužívajú a nie sú podporované. */
  or(expression: string): this {
    const terms: Filter[] = []
    for (const rawTerm of splitOrTerms(expression)) {
      const term = rawTerm.trim()
      const m = term.match(/^([A-Za-z0-9_>.-]+?)\.(not\.)?(eq|neq|gt|gte|lt|lte|like|ilike|is|in)\.([\s\S]*)$/)
      if (!m) {
        this.builderError ??= dbError('PGRST100', `Nepodporovaný or() výraz: ${term}`)
        return this
      }
      const [, field, notPart, op, rawValue] = m
      let value: unknown
      if (op === 'in') {
        const inner = rawValue.replace(/^\(|\)$/g, '')
        value = inner === '' ? [] : inner.split(',').map(parseOrValue)
      } else {
        value = parseOrValue(rawValue)
      }
      const cond = this.conditionFor(op, field, value)
      if (!cond) return this
      terms.push(notPart ? { sql: `NOT (${cond.sql})`, params: cond.params } : cond)
    }
    if (terms.length > 0) {
      this.filters.push({
        sql: `(${terms.map((t) => t.sql).join(' OR ')})`,
        params: terms.flatMap((t) => t.params),
      })
    }
    return this
  }

  order(field: string, opts?: { ascending?: boolean; nullsFirst?: boolean }): this {
    this.orders.push({
      field,
      ascending: opts?.ascending !== false,
      nullsFirst: opts?.nullsFirst,
    })
    return this
  }

  limit(n: number): this {
    this.limitN = Math.max(0, Math.floor(Number(n) || 0))
    return this
  }

  range(from: number, to: number): this {
    this.offsetN = Math.max(0, Math.floor(from))
    this.limitN = Math.max(0, Math.floor(to) - Math.floor(from) + 1)
    return this
  }

  maybeSingle(): this {
    this.singleMode = 'maybe'
    return this
  }

  single(): this {
    this.singleMode = 'single'
    return this
  }

  then<TResult1 = DbResult, TResult2 = never>(
    onfulfilled?: ((value: DbResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: any) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected)
  }

  catch<TResult = never>(
    onrejected?: ((reason: any) => TResult | PromiseLike<TResult>) | null,
  ): Promise<DbResult | TResult> {
    return this.execute().catch(onrejected)
  }

  finally(onfinally?: (() => void) | null): Promise<DbResult> {
    return this.execute().finally(onfinally)
  }

  // --- vykonanie ----------------------------------------------------------
  private whereSql(): { sql: string; params: unknown[] } {
    if (this.filters.length === 0) return { sql: '', params: [] }
    return {
      sql: ` WHERE ${this.filters.map((f) => `(${f.sql})`).join(' AND ')}`,
      params: this.filters.flatMap((f) => f.params),
    }
  }

  private orderSql(): string {
    const parts: string[] = []
    for (const o of this.orders) {
      const resolved = resolveField(this.table, o.field)
      if (!resolved) continue
      const dir = o.ascending ? 'ASC' : 'DESC'
      // PG default: ASC nulls last, DESC nulls first (SQLite opačne).
      const nullsFirst = o.nullsFirst ?? !o.ascending
      parts.push(`${resolved.expr} ${dir} NULLS ${nullsFirst ? 'FIRST' : 'LAST'}`)
    }
    if (parts.length === 0) return ''
    parts.push('rowid ASC')
    return ` ORDER BY ${parts.join(', ')}`
  }

  private async execute(): Promise<DbResult> {
    try {
      if (!TABLES[this.table]) {
        return errorResult(dbError('42P01', `relation "public.${this.table}" does not exist`))
      }
      if (this.builderError) return errorResult(this.builderError)
      switch (this.op) {
        case 'select':
          return await this.executeSelect()
        case 'insert':
          return await this.executeInsert(false)
        case 'upsert':
          return await this.executeInsert(true)
        case 'update':
          return await this.executeUpdate()
        case 'delete':
          return await this.executeDelete()
      }
    } catch (e) {
      return errorResult(mapSqlError(e))
    }
  }

  /** Aplikuje single/maybeSingle na vrátené riadky. */
  private shapeRows(rows: Row[], count: number | null, status = 200): DbResult {
    if (this.singleMode === 'single') {
      if (rows.length !== 1) {
        return errorResult(dbError(
          'PGRST116',
          'JSON object requested, multiple (or no) rows returned',
        ))
      }
      return okResult(rows[0], count, status)
    }
    if (this.singleMode === 'maybe') {
      if (rows.length > 1) {
        return errorResult(dbError(
          'PGRST116',
          'JSON object requested, multiple (or no) rows returned',
        ))
      }
      return okResult(rows[0] ?? null, count, status)
    }
    return okResult(rows, count, status)
  }

  private selectItems(): SelectItem[] | null {
    return parseSelect(this.selectCols ?? '*')
  }

  private async executeSelect(): Promise<DbResult> {
    const items = this.selectItems()
    if (!items) return errorResult(dbError('PGRST100', `Neplatný select: ${this.selectCols}`))
    const where = this.whereSql()
    const wantCount = this.countMode === 'exact'
    if (this.head) {
      if (!wantCount) return okResult(null)
      const res = await this.db
        .prepare(`SELECT COUNT(*) AS c FROM "${this.table}"${where.sql}`)
        .bind(...where.params)
        .all()
      return okResult(null, Number(res.results[0]?.c ?? 0))
    }
    let sql = `SELECT ${projectionSql(items)} FROM "${this.table}"${where.sql}${this.orderSql()}`
    const params = [...where.params]
    if (this.limitN !== null) {
      sql += ' LIMIT ?'
      params.push(this.limitN)
    }
    if (this.offsetN !== null) {
      if (this.limitN === null) sql += ' LIMIT -1'
      sql += ' OFFSET ?'
      params.push(this.offsetN)
    }
    const dataStmt = this.db.prepare(sql).bind(...params)
    if (wantCount) {
      const countStmt = this.db
        .prepare(`SELECT COUNT(*) AS c FROM "${this.table}"${where.sql}`)
        .bind(...where.params)
      const [countRes, dataRes] = await this.db.batch([countStmt, dataStmt])
      const rows = dataRes.results.map((r: Row) => rowFromProjection(items, r))
      return this.shapeRows(rows, Number(countRes.results[0]?.c ?? 0))
    }
    const res = await dataStmt.all()
    const rows = res.results.map((r: Row) => rowFromProjection(items, r))
    return this.shapeRows(rows, null)
  }

  /** Riadok na vloženie: defaulty + payload + id + časové pečiatky. */
  private buildInsertRow(payload: Row): { row: Row; idColumn: string } {
    const def = TABLES[this.table]
    const row: Row = { ...structuredClone(def.defaults), ...cleanPayload(payload) }
    for (const ts of def.timestamps) {
      if (row[ts] === undefined || row[ts] === null) row[ts] = nowIso()
    }
    if (def.visibleId && (row.id === undefined || row.id === null)) row.id = uuid()
    normalizeDates(row)
    const idColumn = row.id !== undefined && row.id !== null ? String(row.id) : uuid()
    return { row, idColumn }
  }

  private validateRequired(row: Row): DbError | null {
    for (const field of TABLES[this.table].required) {
      if (row[field] === undefined || row[field] === null) {
        return dbError(
          '23502',
          `null value in column "${field}" of relation "${this.table}" violates not-null constraint`,
        )
      }
    }
    return null
  }

  private async executeInsert(isUpsert: boolean): Promise<DbResult> {
    const def = TABLES[this.table]
    const payloads = (Array.isArray(this.payload) ? this.payload : [this.payload ?? {}]) as Row[]
    if (payloads.length === 0) {
      return this.selectCols === null ? okResult(null, null, 201) : okResult([], null, 201)
    }
    const items = this.selectCols === null ? null : this.selectItems()
    if (this.selectCols !== null && !items) {
      return errorResult(dbError('PGRST100', `Neplatný select: ${this.selectCols}`))
    }

    // Konfliktový cieľ upsertu musí byť id alebo extrahovaný stĺpec
    // s unikátnym indexom (pozri schema.sql).
    let conflictColumns: string[] | null = null
    if (isUpsert) {
      if (this.upsertOpts.onConflict) {
        conflictColumns = []
        for (const field of this.upsertOpts.onConflict.split(',').map((s) => s.trim())) {
          if (field === 'id') conflictColumns.push('id')
          else {
            const ex = def.extracted.find((d) => d.filter === field)
            if (!ex) {
              return errorResult(dbError(
                '42P10',
                `there is no unique or exclusion constraint matching the ON CONFLICT specification (${field})`,
              ))
            }
            conflictColumns.push(ex.column)
          }
        }
      } else if (!this.upsertOpts.ignoreDuplicates) {
        conflictColumns = ['id']
      }
    }

    const statements: D1PreparedStatementLike[] = []
    for (const rawPayload of payloads) {
      const payload = normalizeDates(cleanPayload(rawPayload))
      const { row, idColumn } = this.buildInsertRow(payload)
      const invalid = this.validateRequired(row)
      if (invalid) return errorResult(invalid)

      const columns = ['id', 'data', ...def.extracted.map((d) => d.column)]
      const values: unknown[] = [
        idColumn,
        JSON.stringify(row),
        ...def.extracted.map((d) => extractedValue(d, row)),
      ]
      let sql = `INSERT INTO "${this.table}" (${columns.map((c) => `"${c}"`).join(', ')}) ` +
        `VALUES (${columns.map(() => '?').join(', ')})`
      const params = [...values]

      if (isUpsert) {
        const target = conflictColumns
          ? `(${conflictColumns.map((c) => `"${c}"`).join(', ')})`
          : ''
        if (this.upsertOpts.ignoreDuplicates) {
          sql += ` ON CONFLICT${target} DO NOTHING`
        } else {
          // Update vetva: do existujúceho data sa zlúčia len polia
          // z payloadu (id/created_at existujúceho riadku ostávajú),
          // extrahované stĺpce payloadových polí sa prepíšu z excluded.
          const sets: string[] = []
          const keys = Object.keys(payload)
          if (keys.length > 0) {
            const jsonArgs = keys
              .map((k) => `${jsonPath([k])}, json(?)`)
              .join(', ')
            sets.push(`data = json_set(data, ${jsonArgs})`)
            for (const k of keys) params.push(JSON.stringify(payload[k] ?? null))
          }
          for (const ex of def.extracted) {
            if (ex.path[0] in payload) sets.push(`"${ex.column}" = excluded."${ex.column}"`)
          }
          if ('id' in payload) sets.push('id = excluded.id')
          sql += ` ON CONFLICT${target} DO UPDATE SET ${sets.join(', ')}`
        }
      }
      sql += ` RETURNING ${items ? projectionSql(items) : 'id'}`
      statements.push(this.db.prepare(sql).bind(...params))
    }

    const results = statements.length === 1
      ? [await statements[0].all()]
      : await this.db.batch(statements)
    if (!items) return okResult(null, this.countMode === 'exact' ? payloads.length : null, 201)
    const rows = results.flatMap((r) =>
      r.results.map((raw: Row) => rowFromProjection(items, raw)),
    )
    return this.shapeRows(
      rows,
      this.countMode === 'exact' ? rows.length : null,
      201,
    )
  }

  private async executeUpdate(): Promise<DbResult> {
    const def = TABLES[this.table]
    const patch = normalizeDates(cleanPayload((this.payload ?? {}) as Row))
    for (const field of def.required) {
      if (field in patch && patch[field] === null) {
        return errorResult(dbError(
          '23502',
          `null value in column "${field}" of relation "${this.table}" violates not-null constraint`,
        ))
      }
    }
    const items = this.selectCols === null ? null : this.selectItems()
    if (this.selectCols !== null && !items) {
      return errorResult(dbError('PGRST100', `Neplatný select: ${this.selectCols}`))
    }
    const where = this.whereSql()
    const keys = Object.keys(patch)
    if (keys.length === 0) {
      // Prázdny patch: PostgREST by vrátil nezmenené riadky.
      if (!items) return okResult(null)
      const res = await this.db
        .prepare(`SELECT ${projectionSql(items)} FROM "${this.table}"${where.sql}`)
        .bind(...where.params)
        .all()
      return this.shapeRows(res.results.map((r: Row) => rowFromProjection(items, r)), null)
    }
    // Jeden atomický UPDATE: data sa prepíše cez json_set (null v patchi
    // nastaví JSON null, nie zmaže kľúč ako json_patch), extrahované
    // stĺpce dotknutých polí sa prepočítajú z patchu. CAS podmienky
    // (eq na kviz_state->>version a pod.) sú vo WHERE — optimistický
    // zámok tak drží aj pri súbežných requestoch.
    const sets: string[] = []
    const params: unknown[] = []
    const jsonArgs = keys.map((k) => `${jsonPath([k])}, json(?)`).join(', ')
    sets.push(`data = json_set(data, ${jsonArgs})`)
    for (const k of keys) params.push(JSON.stringify(patch[k] ?? null))
    for (const ex of def.extracted) {
      if (ex.path[0] in patch) {
        sets.push(`"${ex.column}" = ?`)
        params.push(extractedValue(ex, patch))
      }
    }
    if ('id' in patch) {
      sets.push('id = ?')
      params.push(String(patch.id))
    }
    const sql = `UPDATE "${this.table}" SET ${sets.join(', ')}${where.sql} ` +
      `RETURNING ${items ? projectionSql(items) : 'id'}`
    const res = await this.db.prepare(sql).bind(...params, ...where.params).all()
    if (!items) {
      return okResult(null, this.countMode === 'exact' ? res.results.length : null)
    }
    const rows = res.results.map((r: Row) => rowFromProjection(items, r))
    return this.shapeRows(rows, this.countMode === 'exact' ? rows.length : null)
  }

  private async executeDelete(): Promise<DbResult> {
    const items = this.selectCols === null ? null : this.selectItems()
    if (this.selectCols !== null && !items) {
      return errorResult(dbError('PGRST100', `Neplatný select: ${this.selectCols}`))
    }
    const where = this.whereSql()
    const returning = items ? projectionSql(items) : 'id'
    const parentDelete = `DELETE FROM "${this.table}"${where.sql} RETURNING ${returning}`
    const cascade = cascadeStatements(this.table, where)
    if (cascade.length === 0) {
      const res = await this.db.prepare(parentDelete).bind(...where.params).all()
      if (!items) return okResult(null, this.countMode === 'exact' ? res.results.length : null)
      const rows = res.results.map((r: Row) => rowFromProjection(items, r))
      return this.shapeRows(rows, this.countMode === 'exact' ? rows.length : null)
    }
    const statements = [
      ...cascade.map((c) => this.db.prepare(c.sql).bind(...c.params)),
      this.db.prepare(parentDelete).bind(...where.params),
    ]
    const results = await this.db.batch(statements)
    const last = results[results.length - 1]
    if (!items) return okResult(null, this.countMode === 'exact' ? last.results.length : null)
    const rows = last.results.map((r: Row) => rowFromProjection(items, r))
    return this.shapeRows(rows, this.countMode === 'exact' ? rows.length : null)
  }
}

function splitOrTerms(expression: string): string[] {
  const terms: string[] = []
  let depth = 0
  let current = ''
  for (const c of expression) {
    if (c === '(') depth++
    if (c === ')') depth--
    if (c === ',' && depth === 0) {
      terms.push(current)
      current = ''
    } else current += c
  }
  if (current) terms.push(current)
  return terms
}

function parseOrValue(raw: string): unknown {
  const v = raw.trim().replace(/^"|"$/g, '')
  if (v === 'null') return null
  if (v === 'true') return true
  if (v === 'false') return false
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v)
  return v
}

/** FK kaskády z migrácií, ktoré shim robí ručne pred delete rodiča.
 *  WHERE rodiča sa opakuje v poddotazoch, celý delete beží v batchi. */
function cascadeStatements(
  table: string,
  where: { sql: string; params: unknown[] },
): { sql: string; params: unknown[] }[] {
  const w = where.sql ? where.sql.replace(/^ WHERE /, '') : '1 = 1'
  const p = where.params
  const repeat = (sql: string, times: number) => ({
    sql,
    params: Array.from({ length: times }, () => p).flat(),
  })
  if (table === 'games') {
    const gameIds = `(SELECT id FROM games WHERE ${w})`
    return [
      repeat(
        `DELETE FROM reactions WHERE mission_id IN (SELECT id FROM missions WHERE game_id IN ${gameIds}) ` +
          `OR player_id IN (SELECT id FROM players WHERE game_id IN ${gameIds})`,
        2,
      ),
      repeat(`DELETE FROM missions WHERE game_id IN ${gameIds}`, 1),
      repeat(`DELETE FROM push_subscriptions WHERE game_id IN ${gameIds}`, 1),
      repeat(`DELETE FROM custom_words WHERE game_id IN ${gameIds}`, 1),
      repeat(`DELETE FROM dealt_words WHERE game_id IN ${gameIds}`, 1),
      repeat(`DELETE FROM guess_state WHERE game_id IN ${gameIds}`, 1),
      repeat(`DELETE FROM players WHERE game_id IN ${gameIds}`, 1),
    ]
  }
  if (table === 'players') {
    const playerIds = `(SELECT id FROM players WHERE ${w})`
    return [
      repeat(
        `DELETE FROM reactions WHERE player_id IN ${playerIds} ` +
          `OR mission_id IN (SELECT id FROM missions WHERE hunter_id IN ${playerIds} OR target_id IN ${playerIds})`,
        3,
      ),
      repeat(
        `DELETE FROM missions WHERE hunter_id IN ${playerIds} OR target_id IN ${playerIds}`,
        2,
      ),
      repeat(`DELETE FROM push_subscriptions WHERE player_id IN ${playerIds}`, 1),
      repeat(`DELETE FROM guess_state WHERE describer_id IN ${playerIds}`, 1),
      // ON DELETE SET NULL:
      repeat(
        `UPDATE custom_words SET data = json_set(data, '$.added_by', json('null')) ` +
          `WHERE json_extract(data, '$.added_by') IN ${playerIds}`,
        1,
      ),
      repeat(
        `UPDATE guess_state SET data = json_set(data, '$.buzzed_by', json('null')), buzzed_by = NULL ` +
          `WHERE buzzed_by IN ${playerIds}`,
        1,
      ),
    ]
  }
  if (table === 'missions') {
    return [
      repeat(
        `DELETE FROM reactions WHERE mission_id IN (SELECT id FROM missions WHERE ${w})`,
        1,
      ),
    ]
  }
  return []
}

// ---------------------------------------------------------------------------
// RPC funkcie (migrácie 0004, 0016, 0027)
// ---------------------------------------------------------------------------

function bratislavaDay(date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Bratislava',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

async function rpcIncrementDailyStats(
  db: D1DatabaseLike,
  args: Row,
): Promise<DbResult> {
  const day = String(args.p_day ?? '')
  const games = Math.trunc(Number(args.p_games) || 0)
  const players = Math.trunc(Number(args.p_players) || 0)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) {
    return errorResult(dbError('22007', `invalid input syntax for type date: "${day}"`))
  }
  // Jeden atomický upsert: počítadlá sa pripočítajú v SQL, nie v JS.
  // Záporná hodnota je spätný odpočet testovacej partie (test vstúpil
  // do už započítanej hry); výsledok nikdy nesmie ísť pod nulu.
  await db
    .prepare(
      `INSERT INTO daily_stats (id, data, day, games, players)
       VALUES (?, ?, ?, MAX(0, ?), MAX(0, ?))
       ON CONFLICT(day) DO UPDATE SET
         games = MAX(0, daily_stats.games + ?),
         players = MAX(0, daily_stats.players + ?),
         data = json_set(data,
           '$.games', MAX(0, COALESCE(json_extract(data, '$.games'), 0) + ?),
           '$.players', MAX(0, COALESCE(json_extract(data, '$.players'), 0) + ?))`,
    )
    .bind(
      uuid(),
      JSON.stringify({ day, games: Math.max(0, games), players: Math.max(0, players) }),
      day,
      games,
      players,
      games,
      players,
      games,
      players,
    )
    .all()
  return okResult(null)
}

async function rpcRegisterVisit(db: D1DatabaseLike, args: Row): Promise<DbResult> {
  const visitorId = args.p_visitor_id
  if (typeof visitorId !== 'string' || visitorId.length < 8 || visitorId.length > 64) {
    return okResult(null)
  }
  const day = bratislavaDay()
  const [, countRes] = await db.batch([
    db
      .prepare(
        `INSERT INTO daily_visitors (id, data, day, visitor_id) VALUES (?, ?, ?, ?)
         ON CONFLICT(day, visitor_id) DO NOTHING`,
      )
      .bind(uuid(), JSON.stringify({ day, visitor_id: visitorId }), day, visitorId),
    db.prepare('SELECT COUNT(*) AS c FROM daily_visitors WHERE day = ?').bind(day),
  ])
  return okResult(Number(countRes.results[0]?.c ?? 0))
}

// --- Súboj mozgov RPC (migrácia 0027) --------------------------------------
// Sémantika PL/pgSQL funkcií vrátane chybových textov; chybový stav sa
// vracia ako data { error: '…' } s error: null, presne ako jsonb návrat
// v PG (suboj.ts to číta cez rpcError). Zápis je CAS na kviz_version
// s retry namiesto row locku.

const SUBOJ_NOT_FOUND = 'Večer s týmto kódom neexistuje. Skontroluj kód na TV obrazovke.'

type SubojMutator = (
  state: Row,
) => { error: string } | { result: Row }

async function mutateSubojState(
  db: D1DatabaseLike,
  code: string,
  mutator: SubojMutator,
): Promise<DbResult> {
  for (let attempt = 0; attempt < 50; attempt++) {
    const found = await db
      .prepare("SELECT id, data FROM games WHERE code = ? AND kviz_suboj = 'true'")
      .bind(code)
      .all()
    const row = found.results[0] as Row | undefined
    if (!row) return okResult({ error: SUBOJ_NOT_FOUND })
    const game = JSON.parse(String(row.data)) as Row
    const state = game.kviz_state as Row | null
    if (!state || typeof state !== 'object') return okResult({ error: SUBOJ_NOT_FOUND })

    const outcome = mutator(state)
    if ('error' in outcome) return okResult({ error: outcome.error })

    const rawVersion = state.version
    const oldVersion = typeof rawVersion === 'number'
      ? rawVersion
      : typeof rawVersion === 'string' && /^-?\d+$/.test(rawVersion)
        ? Number(rawVersion)
        : 0
    const oldVersionText = rawVersion === undefined || rawVersion === null
      ? null
      : String(rawVersion)
    state.version = oldVersion + 1

    const updated = await db
      .prepare(
        `UPDATE games
         SET data = json_set(data, '$.kviz_state', json(?)),
             kviz_version = ?, kviz_suboj = ?
         WHERE id = ? AND kviz_version IS ?
         RETURNING id`,
      )
      .bind(
        JSON.stringify(state),
        String(state.version),
        state.suboj === true ? 'true' : state.suboj === false ? 'false' : null,
        String(row.id),
        oldVersionText,
      )
      .all()
    if (updated.results.length === 1) return okResult(outcome.result)
    // Súbežný zápis medzitým zvýšil verziu — načítaj a skús znova.
    if (attempt + 1 < 50) await sleep(Math.random() * Math.min(60, 4 * 2 ** attempt))
  }
  return errorResult(dbError('40001', 'could not serialize access due to concurrent update'))
}

function activeSubojTeams(state: Row): Row[] {
  const teams = Array.isArray(state.teams) ? (state.teams as Row[]) : []
  return teams.filter((t) => t && typeof t === 'object' && !t.removed)
}

function rpcSubojJoinTeam(db: D1DatabaseLike, args: Row): Promise<DbResult> {
  const code = String(args.p_code ?? '')
  const team = (args.p_team ?? {}) as Row
  const color = typeof args.p_color === 'string' ? args.p_color : ''
  const palette = Array.isArray(args.p_palette) ? (args.p_palette as string[]) : []
  return mutateSubojState(db, code, (state) => {
    if (state.phase === 'finished') return { error: 'Tento večer už skončil.' }
    const teams = activeSubojTeams(state)
    if (teams.length >= 15) return { error: 'Večer je plný (najviac 15 tímov).' }
    const name = String(team.name ?? '')
    if (teams.some((t) => String(t.name ?? '').toLowerCase() === name.toLowerCase())) {
      return { error: 'Tím s týmto názvom už hrá. Vyberte si iný názov.' }
    }
    let chosen: string | undefined
    if (/^#[0-9a-fA-F]{6}$/.test(color) && !teams.some((t) => t.color === color)) {
      chosen = color
    } else {
      chosen = palette.find((c) => !teams.some((t) => t.color === c))
      if (chosen === undefined && palette.length > 0) {
        chosen = palette[teams.length % palette.length]
      }
    }
    const now = nowIso()
    const newTeam: Row = {
      ...team,
      color: chosen ?? color,
      score: 0,
      roundScores: [],
      correct: 0,
      fastestMs: null,
      joinedAt: now,
      lastSeenAt: now,
    }
    if (!Array.isArray(state.teams)) state.teams = []
    ;(state.teams as Row[]).push(newTeam)
    if (!Array.isArray(state.log)) state.log = []
    // Text vrátane ASCII úvodzovky je presne ako v PL/pgSQL funkcii.
    ;(state.log as string[]).push(`Tím „${name}" sa pripojil (${team.members} ľudí).`)
    return { result: { ok: true, teamId: team.id } }
  })
}

function rpcSubojVoteBreak(db: D1DatabaseLike, args: Row): Promise<DbResult> {
  const code = String(args.p_code ?? '')
  const tokenHash = String(args.p_token_hash ?? '')
  const choice = args.p_choice
  return mutateSubojState(db, code, (state) => {
    const team = activeSubojTeams(state).find((t) => t.tokenHash === tokenHash)
    if (!team) {
      return { error: 'Tento telefón nie je pripojený ako tím. Pripoj sa kódom večera.' }
    }
    const breakVote = (state.breakVote ?? {}) as Row
    if (breakVote.open !== true) {
      return { error: 'Hlasovanie o prestávkach práve nebeží.' }
    }
    if (!breakVote.votes || typeof breakVote.votes !== 'object') breakVote.votes = {}
    ;(breakVote.votes as Row)[String(team.id)] = choice
    state.breakVote = breakVote
    return { result: { ok: true } }
  })
}

function rpcSubojAnswer(db: D1DatabaseLike, args: Row): Promise<DbResult> {
  const code = String(args.p_code ?? '')
  const tokenHash = String(args.p_token_hash ?? '')
  const choice = args.p_choice
  return mutateSubojState(db, code, (state) => {
    const team = activeSubojTeams(state).find((t) => t.tokenHash === tokenHash)
    if (!team) {
      return { error: 'Tento telefón nie je pripojený ako tím. Pripoj sa kódom večera.' }
    }
    const cur = state.current as Row | null
    if (
      !cur || typeof cur !== 'object' || cur.revealed === true ||
      (state.phase !== 'question' && state.phase !== 'practice')
    ) {
      return { error: 'Otázka práve nebeží.' }
    }
    if (!cur.startedAt || !cur.endsAt) {
      return { error: 'Počkajte, kým moderátor spustí časomieru — až vtedy sa zobrazia možnosti.' }
    }
    if (!cur.answers || typeof cur.answers !== 'object') cur.answers = {}
    const answers = cur.answers as Row
    if (String(team.id) in answers) {
      return { error: 'Odpoveď už máte odoslanú — prvá odpoveď je konečná.' }
    }
    const now = Date.now()
    if (now > Date.parse(String(cur.endsAt)) + 2000) {
      return { error: 'Čas na odpoveď vypršal.' }
    }
    const index = Math.trunc(Number(cur.index) || 0)
    const pool = (cur.practice === true ? state.practice : state.questions) as Row[] | undefined
    const question = Array.isArray(pool) ? pool[index] : undefined
    if (question?.type === 'zoradovacka') {
      const valid = Array.isArray(choice) && choice.length === 4 &&
        new Set(choice.map((v) => String(v))).size === 4 &&
        choice.every((v) => /^[0-3]$/.test(String(v)))
      if (!valid) return { error: 'Zoraďte všetky 4 položky.' }
    } else if (
      typeof choice !== 'number' || !Number.isInteger(choice) || choice < 0 || choice > 3
    ) {
      return { error: 'Neplatná odpoveď.' }
    }
    const secs = cur.seconds === undefined || cur.seconds === null
      ? 20
      : Math.trunc(Number(cur.seconds) || 20)
    const ms = Math.min(
      secs * 1000,
      Math.max(0, Math.round(now - Date.parse(String(cur.startedAt)))),
    )
    answers[String(team.id)] = { choice, at: new Date(now).toISOString(), ms }
    const teams = activeSubojTeams(state)
    const answered = teams.filter((t) => String(t.id) in answers).length
    return {
      result: { ok: true, allAnswered: teams.length > 0 && answered >= teams.length },
    }
  })
}

// ---------------------------------------------------------------------------
// Klient
// ---------------------------------------------------------------------------

export interface D1Client {
  from(table: string): QueryBuilder
  rpc(fn: string, args?: Row): Promise<DbResult>
}

export function createD1Client(db: D1DatabaseLike): D1Client {
  return {
    from(table: string): QueryBuilder {
      return new QueryBuilder(db, table)
    },
    async rpc(fn: string, args: Row = {}): Promise<DbResult> {
      try {
        switch (fn) {
          case 'increment_daily_stats':
            return await rpcIncrementDailyStats(db, args)
          case 'register_visit':
            return await rpcRegisterVisit(db, args)
          case 'suboj_join_team':
            return await rpcSubojJoinTeam(db, args)
          case 'suboj_vote_break':
            return await rpcSubojVoteBreak(db, args)
          case 'suboj_answer':
            return await rpcSubojAnswer(db, args)
          default:
            // Rovnaká chyba ako PostgREST pri chýbajúcej funkcii —
            // suboj.ts podľa nej padá späť na CAS zápis.
            return errorResult(dbError(
              'PGRST202',
              `Could not find the function public.${fn} in the schema cache`,
            ))
        }
      } catch (e) {
        return errorResult(mapSqlError(e))
      }
    },
  }
}

export default createD1Client
