#!/usr/bin/env node
// Presun dát zo Supabase do Cloudflare D1 (bez R2) — generátor SQL importu
// zo serverovej JSON zálohy (?BLIZKO! exportBackup).
//
// Použitie:
//   node cloudflare/import-backup-to-d1.mjs zaloha.json import.sql
//   node cloudflare/import-backup-to-d1.mjs zaloha.json > import.sql
//   node cloudflare/import-backup-to-d1.mjs - import.sql < zaloha.json
//
// Aplikovanie na D1 (schéma musí byť nasadená ako prvá):
//   wrangler d1 execute blizko --remote --file cloudflare/schema.sql
//   wrangler d1 execute blizko --remote --file import.sql
// (lokálne testovanie: --local namiesto --remote, prípadne sqlite3)
//
// Vstup je presne tvar exportBackup z game-core.ts:
//   { app, kind, exportedAt, snapshot: { at, day, counts, bytes, data: {
//       dailyStats, visitorsPerDay, dailyResults, dailyChallengeResults,
//       bugReports, subojArchive, subojEditor } } }
// Toleruje sa aj samotná snapshot ({ data: {…} }) alebo samotné data.
//
// Sémantika kopíruje restoreBackup (game-core.ts) + zápis d1-client.ts:
//   daily_stats             ON CONFLICT(day)
//   daily_results           ON CONFLICT(game_id, player_id, round_no), id sa zahodí
//   daily_challenge_results ON CONFLICT(day, kind, name_key),        id sa zahodí
//   bug_reports             ON CONFLICT(id)
//   games SUBOJ-ARCHIV / BLIZKO-SUBOJ-EDITOR
//                           ON CONFLICT(code), prepíše sa len kviz_state
//                           (ostatné polia existujúceho riadku ostanú)
// visitorsPerDay sa neimportuje — restoreBackup ho tiež neobnovuje
// (ID návštevníkov sa nezálohujú, len počty za deň).
//
// D1 tvar riadku (schema.sql): id TEXT PK + data TEXT (JSON celého riadku)
// + extrahované stĺpce. Extrahované stĺpce, defaulty a normalizácia *_at
// na ISO …Z sú prevzaté z d1-client.ts, aby importovaný riadok vyzeral
// presne ako riadok zapísaný serverom. JSON hodnoty idú do SQL ako textové
// literály (data aj json('…') v merge vetve), apostrofy sa escapujú
// zdvojením (''), spätné lomky a nové riadky sú v SQLite literáli doslovné.
//
// Idempotentnosť: opakované spustenie toho istého SQL (aj opätovné
// vygenerovanie z tej istej zálohy) dá ten istý stav — konfliktná vetva
// zlučuje len polia zo zálohy cez json_set (ako upsert v d1-client.ts),
// existujúce id riadku sa zachová. Kde záloha id nemá (daily_stats,
// daily_results, daily_challenge_results, archív/editor), id sa odvodí
// deterministicky z konfliktného kľúča (UUIDv5-tvar zo SHA-256) namiesto
// náhodného UUID, ktoré by vygeneroval server pri obnove.
//
// Veľký kviz_state archívu/editora (> 40 kB JSON) sa skladá po častiach
// cez dočasnú staging tabuľku, lebo D1 limituje dĺžku jedného SQL
// statementu (~100 kB) a stav by v INSERT-e bol dvakrát (data + merge).
// Staging tabuľka sa na konci maže; prerušený import stačí spustiť znova.
//
// Zámerne bez BEGIN/COMMIT — D1 ich v SQL súbore nepodporuje; pri chybe
// v strede stačí súbor spustiť znova (je idempotentný).
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createHash } from 'node:crypto'
import { pathToFileURL } from 'node:url'

// ---------------------------------------------------------------------------
// Register tabuliek — len tie zo zálohy. Extrahované stĺpce/defaulty/povinné
// polia musia sedieť s cloudflare/d1-client.ts (TABLES) a schema.sql.
// kind: text | bool (0/1) | int | real | jsonText (->> sémantika) | lower
// ---------------------------------------------------------------------------

const T = (field) => ({ column: field, path: [field], kind: 'text' })
const B = (field) => ({ column: field, path: [field], kind: 'bool' })
const I = (field) => ({ column: field, path: [field], kind: 'int' })
const R = (field) => ({ column: field, path: [field], kind: 'real' })
const L = (field) => ({ column: `${field}_lower`, path: [field], kind: 'lower' })
const J = (column, path) => ({ column, path, kind: 'jsonText' })

const TABLES = {
  games: {
    extracted: [
      T('code'), T('status'), T('mode'), T('created_at'), B('is_test'),
      J('kviz_version', ['kviz_state', 'version']),
      J('kviz_suboj', ['kviz_state', 'suboj']),
      J('chameleon_version', ['chameleon_state', 'version']),
      J('kresli_version', ['kresli_state', 'version']),
      J('hadajkto_version', ['hadajkto_state', 'version']),
      J('tiebreak_version', ['tiebreak_state', 'version']),
      J('asociacie_special_round', ['asociacie_state', 'classic', 'specialRound']),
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
  bug_reports: {
    extracted: [T('created_at'), L('message')],
    defaults: { game_code: null, player_name: null, email: null },
    timestamps: ['created_at'],
    required: ['message'],
    visibleId: true,
  },
  daily_stats: {
    extracted: [T('day'), I('games'), I('players')],
    defaults: { games: 0, players: 0 },
    timestamps: [],
    required: ['day'],
    visibleId: false, // id je len interný kľúč, do data nepatrí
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

const DATA_KEYS = [
  'dailyStats', 'visitorsPerDay', 'dailyResults', 'dailyChallengeResults',
  'bugReports', 'subojArchive', 'subojEditor',
]
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/
const STAGING_TABLE = '_blizko_import_staging'
// kviz_state nad touto veľkosťou (JSON bajty) ide cez staging tabuľku.
const LARGE_STATE_BYTES = 40_000
// Cieľová max. veľkosť jedného chunk statementu (D1 limit ~100 kB).
const CHUNK_BYTES = 30_000
const STATEMENT_WARN_BYTES = 95_000

// ---------------------------------------------------------------------------
// Pomocné funkcie (zrkadlia d1-client.ts)
// ---------------------------------------------------------------------------

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

/** SQL textový literál: apostrofy zdvojiť; NUL cez char(0) (literál ju nenesie). */
export function sqlText(value) {
  const s = String(value)
  if (!s.includes('\0')) return `'${s.replaceAll("'", "''")}'`
  return s
    .split('\0')
    .map((part) => `'${part.replaceAll("'", "''")}'`)
    .join(' || char(0) || ')
}

function sqlValue(value) {
  if (value === null || value === undefined) return 'NULL'
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Nekonečné číslo v dátach: ${value}`)
    return String(value)
  }
  return sqlText(value)
}

/** Deterministické UUID (tvar v5) z kľúča — stabilné naprieč generovaniami. */
function deterministicUuid(key) {
  const hash = createHash('sha256').update(`blizko-d1-import:${key}`).digest()
  const bytes = Buffer.from(hash.subarray(0, 16))
  bytes[6] = (bytes[6] & 0x0f) | 0x50 // verzia 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // variant
  const hex = bytes.toString('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** *_at / ends_at / intro_until normalizuje na ISO …Z, ak sa dajú parsovať. */
function normalizeDates(row) {
  for (const k of Object.keys(row)) {
    if (!/(_at|ends_at|intro_until)$/.test(k)) continue
    const v = row[k]
    if (typeof v !== 'string') continue
    const ms = Date.parse(v)
    if (Number.isFinite(ms)) row[k] = new Date(ms).toISOString()
  }
  return row
}

function dig(row, path) {
  let cur = row
  for (const p of path) {
    if (cur === null || typeof cur !== 'object') return undefined
    cur = cur[p]
  }
  return cur
}

/** Hodnota extrahovaného stĺpca z riadku (rovnaká konverzia ako d1-client). */
function extractedValue(def, row) {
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
      if (typeof v === 'boolean') return v ? 'true' : 'false'
      if (typeof v === 'object') return JSON.stringify(v)
      return String(v)
    default:
      return typeof v === 'object' ? JSON.stringify(v) : String(v)
  }
}

function jsonPath(path) {
  return `'$."${path.join('"."')}"'`
}

// ---------------------------------------------------------------------------
// Stavba riadkov a statementov
// ---------------------------------------------------------------------------

/**
 * Riadok na vloženie ako buildInsertRow v d1-client.ts: defaulty + payload
 * + časové pečiatky (fallback zo snímky namiesto now(), kvôli
 * reprodukovateľnosti) + id. Vracia { row, idColumn }.
 */
function buildRow(table, payload, fallbackTs, deterministicId) {
  const def = TABLES[table]
  const row = { ...structuredClone(def.defaults), ...payload }
  for (const ts of def.timestamps) {
    if (row[ts] === undefined || row[ts] === null) row[ts] = fallbackTs
  }
  if (def.visibleId && (row.id === undefined || row.id === null)) {
    row.id = deterministicId
  }
  normalizeDates(row)
  const idColumn = row.id !== undefined && row.id !== null
    ? String(row.id)
    : deterministicId
  return { row, idColumn }
}

function validateRow(table, row, context) {
  for (const field of TABLES[table].required) {
    if (row[field] === undefined || row[field] === null) {
      throw new Error(`${context}: chýba povinné pole "${field}" (tabuľka ${table}).`)
    }
  }
  for (const key of Object.keys(row)) {
    if (!IDENT.test(key)) {
      throw new Error(`${context}: neplatný názov poľa "${key}" (tabuľka ${table}).`)
    }
  }
}

/**
 * Konfliktná vetva ako upsert v d1-client.ts: do existujúceho data sa
 * zlúčia len polia z mergePayload (id/created_at existujúceho riadku
 * ostanú, ak v payloade nie sú), extrahované stĺpce payloadových polí
 * sa prepíšu z excluded.
 */
function mergeSets(table, mergePayload) {
  const def = TABLES[table]
  const sets = []
  const keys = Object.keys(mergePayload)
  if (keys.length > 0) {
    const jsonArgs = keys
      .map((k) => `${jsonPath([k])}, json(${sqlText(JSON.stringify(mergePayload[k] ?? null))})`)
      .join(', ')
    sets.push(`data = json_set(data, ${jsonArgs})`)
  }
  for (const ex of def.extracted) {
    if (ex.path[0] in mergePayload) sets.push(`"${ex.column}" = excluded."${ex.column}"`)
  }
  if ('id' in mergePayload) sets.push('id = excluded.id')
  return sets
}

function insertStatement(table, row, idColumn, conflictColumns, sets, warnings, context) {
  const def = TABLES[table]
  const columns = ['id', 'data', ...def.extracted.map((d) => d.column)]
  const values = [
    sqlText(idColumn),
    sqlText(JSON.stringify(row)),
    ...def.extracted.map((d) => sqlValue(extractedValue(d, row))),
  ]
  const sql =
    `INSERT INTO "${table}" (${columns.map((c) => `"${c}"`).join(', ')}) ` +
    `VALUES (${values.join(', ')}) ` +
    `ON CONFLICT(${conflictColumns.map((c) => `"${c}"`).join(', ')}) ` +
    `DO UPDATE SET ${sets.join(', ')};`
  const bytes = Buffer.byteLength(sql, 'utf8')
  if (bytes > STATEMENT_WARN_BYTES) {
    warnings.push(
      `${context}: statement má ${bytes} B — môže presiahnuť D1 limit dĺžky ` +
      `statementu (~100 kB) a import na ňom zlyhá.`,
    )
  }
  return sql
}

/** Rozseká text na časti, ktorých SQL literál (vrátane escapovania) drží limit. */
function chunkText(text, maxBytes) {
  const chunks = []
  let current = ''
  let currentBytes = 2 // úvodzovky literálu
  for (const ch of text) {
    const escapedBytes = ch === "'" ? 2 : Buffer.byteLength(ch, 'utf8')
    if (current && currentBytes + escapedBytes > maxBytes) {
      chunks.push(current)
      current = ''
      currentBytes = 2
    }
    current += ch
    currentBytes += escapedBytes
  }
  if (current) chunks.push(current)
  return chunks
}

// ---------------------------------------------------------------------------
// Jednotlivé časti zálohy (poradie ako restoreBackup)
// ---------------------------------------------------------------------------

function importRows({ table, rows, label, stripId, conflictColumns, keyOf, statements, warnings, fallbackTs }) {
  const seen = new Set()
  let duplicates = 0
  rows.forEach((raw, index) => {
    const context = `${label}[${index}]`
    if (!isPlainObject(raw)) throw new Error(`${context}: riadok nie je objekt.`)
    const payload = { ...raw }
    if (stripId) delete payload.id
    for (const k of Object.keys(payload)) {
      if (payload[k] === undefined) delete payload[k]
    }
    normalizeDates(payload)
    // Efektívny konfliktný kľúč až po defaultoch (napr. round_no = 1).
    const probe = { ...structuredClone(TABLES[table].defaults), ...payload }
    const key = keyOf(probe, payload, context)
    if (seen.has(key)) duplicates++
    seen.add(key)
    if (table === 'bug_reports' && (payload.id === undefined || payload.id === null)) {
      payload.id = deterministicUuid(`bug_reports:${JSON.stringify(payload)}`)
    }
    if (payload.id !== undefined && payload.id !== null) payload.id = String(payload.id)
    const { row, idColumn } = buildRow(
      table, payload, fallbackTs, deterministicUuid(`${table}:${key}`),
    )
    validateRow(table, row, context)
    statements.push(insertStatement(
      table, row, idColumn, conflictColumns,
      mergeSets(table, payload), warnings, context,
    ))
  })
  if (duplicates > 0) {
    warnings.push(
      `${label}: ${duplicates} duplicitných riadkov s rovnakým konfliktným ` +
      `kľúčom — v D1 ostane posledný z nich.`,
    )
  }
  return rows.length
}

function requireKeyFields(probe, fields, context) {
  for (const field of fields) {
    if (probe[field] === undefined || probe[field] === null) {
      throw new Error(
        `${context}: chýba konfliktné pole "${field}" — bez neho by import ` +
        `nebol idempotentný.`,
      )
    }
  }
  return fields.map((f) => String(probe[f])).join('|')
}

/** Archív/editor Súboja: záznam v games, obnova prepíše len kviz_state. */
function importGameState({ code, state, label, statements, warnings, fallbackTs, staging }) {
  // restoreBackup preskakuje falsy hodnoty (null = v Supabase záznam nebol,
  // chýbajúci subojEditor = stará snímka).
  if (!state) return 0
  const payload = {
    code,
    status: 'finished',
    mode: 'kviz',
    duration_seconds: null,
    ends_at: null,
    round: 1,
    target_score: null,
    kviz_state: state,
    is_test: true,
  }
  const { row, idColumn } = buildRow(
    'games', payload, fallbackTs, deterministicUuid(`games:${code}`),
  )
  validateRow('games', row, label)
  const stateJson = JSON.stringify(state)
  const stateBytes = Buffer.byteLength(stateJson, 'utf8')

  if (stateBytes <= LARGE_STATE_BYTES) {
    statements.push(insertStatement(
      'games', row, idColumn, ['code'],
      mergeSets('games', { kviz_state: state }), warnings, label,
    ))
    return 1
  }

  // Veľký stav: kostra riadku bez kviz_state + skladanie stavu po častiach
  // cez staging tabuľku (pozri hlavičku súboru). Extrahované kviz_version /
  // kviz_suboj sa nastavia z reálneho stavu už v kostre.
  warnings.push(
    `${label}: kviz_state má ${stateBytes} B — skladá sa po častiach cez ` +
    `dočasnú tabuľku ${STAGING_TABLE} (D1 limit dĺžky statementu).`,
  )
  staging.used = true
  const skeleton = { ...row, kviz_state: null }
  const def = TABLES.games
  const columns = ['id', 'data', ...def.extracted.map((d) => d.column)]
  const values = [
    sqlText(idColumn),
    sqlText(JSON.stringify(skeleton)),
    ...def.extracted.map((d) => sqlValue(extractedValue(d, row))),
  ]
  statements.push(
    `INSERT INTO "games" (${columns.map((c) => `"${c}"`).join(', ')}) ` +
    `VALUES (${values.join(', ')}) ` +
    `ON CONFLICT("code") DO UPDATE SET ` +
    `"kviz_version" = excluded."kviz_version", "kviz_suboj" = excluded."kviz_suboj";`,
  )
  statements.push(
    `INSERT INTO "${STAGING_TABLE}" ("k", "v") VALUES (${sqlText(code)}, '') ` +
    `ON CONFLICT("k") DO UPDATE SET "v" = '';`,
  )
  for (const chunk of chunkText(stateJson, CHUNK_BYTES)) {
    statements.push(
      `UPDATE "${STAGING_TABLE}" SET "v" = "v" || ${sqlText(chunk)} ` +
      `WHERE "k" = ${sqlText(code)};`,
    )
  }
  statements.push(
    `UPDATE "games" SET "data" = json_set("data", ${jsonPath(['kviz_state'])}, ` +
    `json((SELECT "v" FROM "${STAGING_TABLE}" WHERE "k" = ${sqlText(code)}))) ` +
    `WHERE "code" = ${sqlText(code)};`,
  )
  statements.push(`DELETE FROM "${STAGING_TABLE}" WHERE "k" = ${sqlText(code)};`)
  return 1
}

// ---------------------------------------------------------------------------
// Hlavná konverzia
// ---------------------------------------------------------------------------

function extractData(input) {
  if (!isPlainObject(input)) {
    throw new Error('Záloha nie je JSON objekt.')
  }
  let snapshot = null
  let exportedAt = null
  if (isPlainObject(input.snapshot) && isPlainObject(input.snapshot.data)) {
    snapshot = input.snapshot
    exportedAt = input.exportedAt ?? null
  } else if (isPlainObject(input.data) && DATA_KEYS.some((k) => k in input.data)) {
    snapshot = input
  } else if (DATA_KEYS.some((k) => k in input)) {
    snapshot = { data: input }
  } else {
    throw new Error(
      'Nerozpoznaný tvar zálohy: čakám exportBackup ' +
      '{ snapshot: { data: { dailyStats, dailyResults, ' +
      'dailyChallengeResults, bugReports, subojArchive, subojEditor } } }.',
    )
  }
  if (!DATA_KEYS.some((k) => k in snapshot.data)) {
    throw new Error('Záloha neobsahuje žiadnu známu časť (snapshot.data je prázdne).')
  }
  return { data: snapshot.data, at: snapshot.at ?? null, day: snapshot.day ?? null, exportedAt }
}

function arrayField(data, key, warnings) {
  const value = data[key]
  if (value === undefined) return []
  if (value === null) {
    warnings.push(`${key} je null — berie sa ako prázdne.`)
    return []
  }
  if (!Array.isArray(value)) throw new Error(`${key} nie je pole.`)
  return value
}

/**
 * Záloha (exportBackup tvar) -> { sql, counts, warnings }.
 * counts: počty importovaných riadkov podľa tabuliek (+ visitorsDaysSkipped).
 */
export function backupToSql(input) {
  const { data, at, day, exportedAt } = extractData(input)
  const warnings = []
  const statements = []
  const staging = { used: false }

  let fallbackTs = at ?? exportedAt ?? (day ? `${day}T00:00:00.000Z` : null)
  if (fallbackTs && Number.isFinite(Date.parse(fallbackTs))) {
    fallbackTs = new Date(Date.parse(fallbackTs)).toISOString()
  } else {
    fallbackTs = '1970-01-01T00:00:00.000Z'
    warnings.push(
      'Záloha nemá čas snímky (snapshot.at) — chýbajúce created_at sa ' +
      'doplnia ako 1970-01-01T00:00:00.000Z.',
    )
  }

  const counts = {}
  counts.daily_stats = importRows({
    table: 'daily_stats',
    rows: arrayField(data, 'dailyStats', warnings),
    label: 'dailyStats',
    stripId: true, // v PG daily_stats id nemá; do data nepatrí
    conflictColumns: ['day'],
    keyOf: (probe, _payload, context) => requireKeyFields(probe, ['day'], context),
    statements, warnings, fallbackTs,
  })
  counts.daily_results = importRows({
    table: 'daily_results',
    rows: arrayField(data, 'dailyResults', warnings),
    label: 'dailyResults',
    stripId: true, // ako restoreBackup (bigint id zo Supabase sa zahadzuje)
    conflictColumns: ['game_id', 'player_id', 'round_no'],
    keyOf: (probe, _payload, context) =>
      requireKeyFields(probe, ['game_id', 'player_id', 'round_no'], context),
    statements, warnings, fallbackTs,
  })
  counts.daily_challenge_results = importRows({
    table: 'daily_challenge_results',
    rows: arrayField(data, 'dailyChallengeResults', warnings),
    label: 'dailyChallengeResults',
    stripId: true,
    conflictColumns: ['day', 'kind', 'name_key'],
    keyOf: (probe, _payload, context) =>
      requireKeyFields(probe, ['day', 'kind', 'name_key'], context),
    statements, warnings, fallbackTs,
  })
  counts.bug_reports = importRows({
    table: 'bug_reports',
    rows: arrayField(data, 'bugReports', warnings),
    label: 'bugReports',
    stripId: false,
    conflictColumns: ['id'],
    keyOf: (probe, payload, context) =>
      payload.id !== undefined && payload.id !== null
        ? String(payload.id)
        : `bez-id:${JSON.stringify(payload)}`,
    statements, warnings, fallbackTs,
  })
  counts.subojArchive = importGameState({
    code: 'SUBOJ-ARCHIV', state: data.subojArchive, label: 'subojArchive',
    statements, warnings, fallbackTs, staging,
  })
  counts.subojEditor = importGameState({
    code: 'BLIZKO-SUBOJ-EDITOR', state: data.subojEditor, label: 'subojEditor',
    statements, warnings, fallbackTs, staging,
  })

  const visitors = isPlainObject(data.visitorsPerDay) ? data.visitorsPerDay : null
  counts.visitorsDaysSkipped = visitors ? Object.keys(visitors).length : 0
  if (visitors && counts.visitorsDaysSkipped > 0) {
    warnings.push(
      `visitorsPerDay (${counts.visitorsDaysSkipped} dní) sa neimportuje — ` +
      'ID návštevníkov sa nezálohujú, restoreBackup ich tiež neobnovuje.',
    )
  }

  const body = []
  if (staging.used) {
    body.push(
      `CREATE TABLE IF NOT EXISTS "${STAGING_TABLE}" ` +
      `("k" TEXT PRIMARY KEY, "v" TEXT NOT NULL);`,
    )
  }
  body.push(...statements)
  if (staging.used) body.push(`DROP TABLE IF EXISTS "${STAGING_TABLE}";`)

  const safeAt = typeof at === 'string' && /^[\dT:.\-+Z]+$/.test(at) ? at : null
  const header = [
    '-- ?BLIZKO! — import serverovej zálohy zo Supabase do Cloudflare D1.',
    '-- Vygenerované: cloudflare/import-backup-to-d1.mjs (idempotentné,',
    '-- opakované spustenie dá ten istý stav). Schéma musí byť nasadená',
    '-- ako prvá: wrangler d1 execute blizko --remote --file cloudflare/schema.sql',
    ...(safeAt ? [`-- Snímka zálohy: ${safeAt}`] : []),
    `-- Riadky: daily_stats=${counts.daily_stats}, ` +
      `daily_results=${counts.daily_results}, ` +
      `daily_challenge_results=${counts.daily_challenge_results}, ` +
      `bug_reports=${counts.bug_reports}, ` +
      `SUBOJ-ARCHIV=${counts.subojArchive}, ` +
      `BLIZKO-SUBOJ-EDITOR=${counts.subojEditor}` +
      (counts.visitorsDaysSkipped
        ? `, visitorsPerDay preskočené (${counts.visitorsDaysSkipped} dní)`
        : ''),
  ]
  const sql = [...header, ...body].join('\n') + '\n'
  return { sql, counts, warnings }
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

const USAGE = `Použitie:
  node cloudflare/import-backup-to-d1.mjs <zaloha.json> [import.sql]
  node cloudflare/import-backup-to-d1.mjs <zaloha.json> > import.sql
  node cloudflare/import-backup-to-d1.mjs - import.sql < zaloha.json

Vstup: JSON záloha zo servera (exportBackup: { snapshot: { data: {…} } }).
Výstup: idempotentný SQL pre Cloudflare D1 (bez výstupného súboru na stdout,
súhrn a upozornenia idú na stderr).

Aplikovanie (schéma ako prvá):
  wrangler d1 execute blizko --remote --file cloudflare/schema.sql
  wrangler d1 execute blizko --remote --file import.sql`

function main(argv) {
  const args = argv.slice(2)
  if (args.includes('--help') || args.includes('-h')) {
    console.log(USAGE)
    return 0
  }
  const positional = args.filter((a) => !a.startsWith('--'))
  const unknown = args.filter((a) => a.startsWith('--'))
  if (unknown.length > 0 || positional.length < 1 || positional.length > 2) {
    console.error(USAGE)
    return 1
  }
  const [inputPath, outputPath] = positional
  if (inputPath !== '-' && outputPath && outputPath !== '-' &&
      resolve(inputPath) === resolve(outputPath)) {
    console.error('Chyba: výstupný súbor nesmie prepísať vstupnú zálohu.')
    return 1
  }

  let raw
  try {
    raw = inputPath === '-' ? readFileSync(0, 'utf8') : readFileSync(inputPath, 'utf8')
  } catch (e) {
    console.error(`Chyba: zálohu sa nepodarilo prečítať (${e.message}).`)
    return 1
  }
  let backup
  try {
    backup = JSON.parse(raw)
  } catch (e) {
    console.error(`Chyba: vstup nie je platný JSON (${e.message}).`)
    return 1
  }

  let result
  try {
    result = backupToSql(backup)
  } catch (e) {
    console.error(`Chyba: ${e.message}`)
    return 1
  }

  if (!outputPath || outputPath === '-') {
    process.stdout.write(result.sql)
  } else {
    writeFileSync(outputPath, result.sql, 'utf8')
  }
  const c = result.counts
  console.error(
    `Import SQL: daily_stats=${c.daily_stats}, daily_results=${c.daily_results}, ` +
    `daily_challenge_results=${c.daily_challenge_results}, ` +
    `bug_reports=${c.bug_reports}, SUBOJ-ARCHIV=${c.subojArchive}, ` +
    `BLIZKO-SUBOJ-EDITOR=${c.subojEditor}` +
    (outputPath && outputPath !== '-' ? ` -> ${outputPath}` : ' -> stdout'),
  )
  for (const warning of result.warnings) console.error(`Pozor: ${warning}`)
  return 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv)
}
