// Test d1-client.ts nad fake D1 (node:sqlite emuluje prepare/bind/
// all/first/run/batch). Spustenie: node cloudflare/d1-client.test.mjs
// Node 24 vie importovať .ts priamo (type stripping), netreba build.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { createD1Client } from './d1-client.ts'

const here = dirname(fileURLToPath(import.meta.url))

// --- Fake D1 ----------------------------------------------------------------
// Zámerne prísne ako D1: bind prijme len null/number/string (boolean ani
// undefined neprejdú — shim ich musí previesť), batch je transakcia.
class FakeStatement {
  constructor(db, sql, params = []) {
    this.db = db
    this.sql = sql
    this.params = params
  }
  bind(...params) {
    for (const p of params) {
      if (p !== null && typeof p !== 'number' && typeof p !== 'string') {
        throw new Error(`D1 bind: nepodporovaný typ ${typeof p}`)
      }
    }
    return new FakeStatement(this.db, this.sql, params)
  }
  execute() {
    const stmt = this.db.sqlite.prepare(this.sql)
    if (/^\s*(SELECT|WITH)/i.test(this.sql) || /RETURNING/i.test(this.sql)) {
      const results = stmt.all(...this.params).map((r) => ({ ...r }))
      return { results, success: true, meta: { changes: results.length } }
    }
    const info = stmt.run(...this.params)
    return { results: [], success: true, meta: { changes: Number(info.changes) } }
  }
  async all() {
    return this.execute()
  }
  async first() {
    return this.execute().results[0] ?? null
  }
  async run() {
    const { success, meta } = this.execute()
    return { success, meta }
  }
}

class FakeD1 {
  constructor() {
    this.sqlite = new DatabaseSync(':memory:')
    this.sqlite.exec(readFileSync(join(here, 'schema.sql'), 'utf8'))
  }
  prepare(sql) {
    return new FakeStatement(this, sql)
  }
  async batch(statements) {
    this.sqlite.exec('BEGIN')
    try {
      const out = statements.map((s) => s.execute())
      this.sqlite.exec('COMMIT')
      return out
    } catch (e) {
      this.sqlite.exec('ROLLBACK')
      throw e
    }
  }
}

// --- Mini test harness -------------------------------------------------------
let passed = 0
let failed = 0
async function test(name, fn) {
  try {
    await fn()
    passed++
    console.log(`ok   ${name}`)
  } catch (e) {
    failed++
    console.log(`FAIL ${name}\n     ${e.message}`)
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg ?? 'assert zlyhal')
}
function eq(actual, expected, msg) {
  const a = JSON.stringify(actual)
  const b = JSON.stringify(expected)
  if (a !== b) throw new Error(`${msg ?? 'eq'}: ${a} !== ${b}`)
}

const supabase = createD1Client(new FakeD1())

// --- Insert / select / defaulty ---------------------------------------------
let game
await test('insert games + select().maybeSingle() + defaulty', async () => {
  const { data, error } = await supabase
    .from('games')
    .insert({ code: 'ABC123', mode: 'kviz', kviz_state: { version: 3, suboj: true, phase: 'lobby' } })
    .select()
    .maybeSingle()
  assert(!error, JSON.stringify(error))
  assert(typeof data.id === 'string' && data.id.length === 36, 'id je uuid')
  eq(data.status, 'lobby')
  eq(data.round, 1)
  eq(data.is_test, false)
  eq(data.host_player_id, null)
  eq(data.kresli_state, null)
  assert(/Z$/.test(data.created_at), 'created_at ISO Z')
  game = data
})

await test('duplicitný code -> chyba 23505', async () => {
  const { data, error } = await supabase.from('games').insert({ code: 'ABC123' }).select().maybeSingle()
  eq(data, null)
  eq(error?.code, '23505')
})

await test('chýbajúce povinné pole -> 23502', async () => {
  const { error } = await supabase.from('games').insert({ mode: 'kviz' })
  eq(error?.code, '23502')
})

await test('select eq code + projekcia len vyžiadaných polí', async () => {
  const { data, error } = await supabase.from('games').select('id, code').eq('code', 'ABC123').maybeSingle()
  assert(!error)
  eq(Object.keys(data).sort(), ['code', 'id'])
})

await test('select JSON aliasy -> a ->> (číslo, text, boolean, pole)', async () => {
  await supabase.from('games').update({
    kviz_state: {
      version: 7, suboj: true, phase: 'question', test: false,
      teams: [{ id: 't1', name: 'A' }],
      current: { endsAt: '2026-12-29T23:00:00.000Z', revealed: true },
    },
  }).eq('id', game.id)
  const { data, error } = await supabase
    .from('games')
    .select('ver:kviz_state->version, phase:kviz_state->>phase, test:kviz_state->test, teams:kviz_state->teams, endsAt:kviz_state->current->>endsAt, revealed:kviz_state->current->revealed, missing:kviz_state->>nope')
    .eq('code', 'ABC123')
    .eq('kviz_state->>suboj', 'true')
    .maybeSingle()
  assert(!error, JSON.stringify(error))
  eq(data.ver, 7)
  eq(data.phase, 'question')
  eq(data.test, false)
  eq(data.teams, [{ id: 't1', name: 'A' }])
  eq(data.endsAt, '2026-12-29T23:00:00.000Z')
  eq(data.revealed, true)
  eq(data.missing, null)
})

// --- Optimistický zámok (CAS) ------------------------------------------------
await test('update s eq kviz_state->>version prejde len so správnou verziou', async () => {
  const ok = await supabase
    .from('games')
    .update({ kviz_state: { version: 8, suboj: true, phase: 'question' } })
    .eq('id', game.id)
    .eq('kviz_state->>version', '7')
    .select('id')
    .maybeSingle()
  assert(!ok.error && ok.data?.id === game.id, 'CAS so správnou verziou')
  const stale = await supabase
    .from('games')
    .update({ kviz_state: { version: 9, suboj: true } })
    .eq('id', game.id)
    .eq('kviz_state->>version', '7')
    .select('id')
    .maybeSingle()
  assert(!stale.error, 'zastaraná verzia nie je chyba')
  eq(stale.data, null)
  const { data } = await supabase.from('games').select('kviz_state').eq('id', game.id).single()
  eq(data.kviz_state.version, 8)
})

await test('CAS na vnorenú cestu asociacie_state->classic->>specialRound', async () => {
  await supabase.from('games').insert({
    code: 'ASOC01', mode: 'asociacie',
    asociacie_state: { classic: { specialRound: 2 } },
  })
  const hit = await supabase.from('games')
    .update({ asociacie_state: { classic: { specialRound: 3 } } })
    .eq('code', 'ASOC01')
    .eq('asociacie_state->classic->>specialRound', '2')
    .select('id').maybeSingle()
  assert(hit.data, 'vnorený CAS hit')
  const miss = await supabase.from('games')
    .update({ asociacie_state: { classic: { specialRound: 4 } } })
    .eq('code', 'ASOC01')
    .eq('asociacie_state->classic->>specialRound', '2')
    .select('id').maybeSingle()
  eq(miss.data, null)
})

await test('update patch s null nastaví null (nie zmaže kľúč)', async () => {
  await supabase.from('games').update({ ends_at: '2026-12-29T23:59:00.000Z' }).eq('id', game.id)
  const { data } = await supabase.from('games')
    .update({ ends_at: null }).eq('id', game.id).select().single()
  assert('ends_at' in data && data.ends_at === null)
})

// --- Hráči, unikátne meno, filtre -------------------------------------------
let playerA
let playerB
await test('insert players + unikátne meno case/diakritika-insensitive', async () => {
  const a = await supabase.from('players')
    .insert({ game_id: game.id, name: 'Ľubo', token_hash: 'hash-a', is_host: true })
    .select().single()
  assert(!a.error, JSON.stringify(a.error))
  playerA = a.data
  eq(playerA.active, true)
  eq(playerA.total_points, 0)
  eq(playerA.score, 0)
  const dup = await supabase.from('players')
    .insert({ game_id: game.id, name: 'ľubo', token_hash: 'hash-x' }).select().maybeSingle()
  eq(dup.error?.code, '23505')
  const b = await supabase.from('players')
    .insert({ game_id: game.id, name: 'ZzTest', token_hash: 'hash-b' }).select().single()
  playerB = b.data
})

await test('eq boolean + in + order + limit', async () => {
  const { data } = await supabase.from('players').select('*')
    .eq('game_id', game.id).eq('active', true).order('created_at', { ascending: true })
  eq(data.map((p) => p.name), ['Ľubo', 'ZzTest'])
  const inRes = await supabase.from('players').select('id')
    .in('game_id', [game.id, 'neexistuje']).eq('is_bot', false)
  eq(inRes.data.length, 2)
  const limited = await supabase.from('players').select('name')
    .eq('game_id', game.id).order('created_at', { ascending: false }).limit(1)
  eq(limited.data.length, 1)
  const emptyIn = await supabase.from('players').select('id').in('game_id', [])
  eq(emptyIn.data, [])
})

await test('count exact head + or() + not ilike + gte', async () => {
  const counted = await supabase.from('players')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', '2000-01-01T00:00:00.000Z')
    .eq('is_bot', false)
    .not('name', 'ilike', 'zz%')
  eq(counted.data, null)
  eq(counted.count, 1)
  const games = await supabase.from('games')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', '2000-01-01T00:00:00.000Z')
    .or('is_test.is.null,is_test.eq.false')
  eq(games.count, 2)
})

await test('is null / eq na číselný CAS (total_points)', async () => {
  const { data } = await supabase.from('players').select('id').is('last_seen_at', null)
  eq(data.length, 2)
  const cas = await supabase.from('players')
    .update({ total_points: 5, score: 5 }).eq('id', playerA.id)
    .eq('total_points', 0).eq('score', 0).select('id').maybeSingle()
  assert(cas.data, 'číselný CAS')
  const stale = await supabase.from('players')
    .update({ total_points: 9 }).eq('id', playerA.id)
    .eq('total_points', 0).select('id').maybeSingle()
  eq(stale.data, null)
})

await test('neq/gt/lt/lte', async () => {
  const { data } = await supabase.from('players').select('name')
    .gt('total_points', 1).lte('total_points', 5).neq('name', 'ZzTest')
  eq(data.map((p) => p.name), ['Ľubo'])
  const none = await supabase.from('players').select('id').lt('total_points', 0)
  eq(none.data, [])
})

await test('maybeSingle >1 riadok a single 0 riadkov -> PGRST116', async () => {
  const many = await supabase.from('players').select('id').eq('game_id', game.id).maybeSingle()
  eq(many.error?.code, 'PGRST116')
  eq(many.data, null)
  const none = await supabase.from('players').select('id').eq('id', 'neexistuje').single()
  eq(none.error?.code, 'PGRST116')
  const maybeNone = await supabase.from('players').select('id').eq('id', 'neexistuje').maybeSingle()
  assert(!maybeNone.error)
  eq(maybeNone.data, null)
})

// --- Upsert ------------------------------------------------------------------
await test('upsert dealt_words onConflict game_id,word aktualizuje round', async () => {
  await supabase.from('dealt_words').upsert(
    { game_id: game.id, word: 'g:pizza', round: 1 }, { onConflict: 'game_id,word' })
  const { error } = await supabase.from('dealt_words').upsert(
    { game_id: game.id, word: 'g:pizza', round: 2 }, { onConflict: 'game_id,word' })
  assert(!error)
  const { data } = await supabase.from('dealt_words').select('word, round').eq('game_id', game.id)
  eq(data, [{ word: 'g:pizza', round: 2 }])
})

await test('upsert guess_state onConflict game_id zachová id a created_at', async () => {
  const row = {
    game_id: game.id, describer_id: playerA.id, word: 'pizza', word_no: 1,
    round: 1, status: 'guessing', buzzed_by: null, eliminated: [],
    swapped: false, question_order: [playerB.id], question_idx: 0,
    describer_counts: {}, streaks: {},
  }
  await supabase.from('guess_state').upsert(row, { onConflict: 'game_id' })
  const first = await supabase.from('guess_state').select('*').eq('game_id', game.id).single()
  await supabase.from('guess_state').upsert(
    { ...row, word: 'sushi', word_no: 2 }, { onConflict: 'game_id' })
  const second = await supabase.from('guess_state').select('*').eq('game_id', game.id).single()
  eq(second.data.id, first.data.id)
  eq(second.data.created_at, first.data.created_at)
  eq(second.data.word, 'sushi')
  eq(second.data.question_order, [playerB.id])
})

await test('upsert pole + ignoreDuplicates (daily_results)', async () => {
  const rows = [
    { day: '2026-12-29', game_id: game.id, player_id: playerA.id, round_no: 1, mode: 'kviz', name: 'Ľubo', name_key: 'ľubo', points: 10, is_winner: true },
    { day: '2026-12-29', game_id: game.id, player_id: playerB.id, round_no: 1, mode: 'kviz', name: 'ZzTest', name_key: 'zztest', points: 3, is_winner: false },
  ]
  const first = await supabase.from('daily_results')
    .upsert(rows, { onConflict: 'game_id,player_id,round_no', ignoreDuplicates: true })
  assert(!first.error, JSON.stringify(first.error))
  const again = await supabase.from('daily_results')
    .upsert(rows.map((r) => ({ ...r, points: 99 })),
      { onConflict: 'game_id,player_id,round_no', ignoreDuplicates: true })
  assert(!again.error)
  const { data } = await supabase.from('daily_results')
    .select('name, points').eq('day', '2026-12-29').order('created_at', { ascending: true })
  eq(data.map((r) => r.points), [10, 3])
})

await test('upsert device_push onConflict device_id + konflikt endpointu', async () => {
  const row = { device_id: 'dev-1', endpoint: 'https://push.example/1', p256dh: 'k1', auth: 'a1', updated_at: new Date().toISOString() }
  assert(!(await supabase.from('device_push_subscriptions').upsert(row, { onConflict: 'device_id' })).error)
  assert(!(await supabase.from('device_push_subscriptions')
    .upsert({ ...row, p256dh: 'k2' }, { onConflict: 'device_id' })).error)
  const clash = await supabase.from('device_push_subscriptions')
    .upsert({ ...row, device_id: 'dev-2' }, { onConflict: 'device_id' })
  eq(clash.error?.code, '23505')
  const { data } = await supabase.from('device_push_subscriptions')
    .select('device_id, endpoint, p256dh, auth').limit(500)
  eq(data, [{ device_id: 'dev-1', endpoint: 'https://push.example/1', p256dh: 'k2', auth: 'a1' }])
})

await test('restore-style upsert bug_reports onConflict id a daily_stats onConflict day', async () => {
  const bug = {
    id: '11111111-1111-4111-8111-111111111111', game_code: null,
    player_name: 'Ľubo', message: 'DOPYT SÚBOJ MOZGOV\nPodnik: Test',
    email: null, created_at: '2026-12-28T10:00:00.000+00:00',
  }
  assert(!(await supabase.from('bug_reports').upsert([bug], { onConflict: 'id' })).error)
  assert(!(await supabase.from('bug_reports')
    .upsert([{ ...bug, message: 'DOPYT SÚBOJ MOZGOV\nPodnik: Iný' }], { onConflict: 'id' })).error)
  const { data } = await supabase.from('bug_reports')
    .select('id, created_at, player_name, message, email')
    .ilike('message', 'DOPYT SÚBOJ MOZGOV%')
    .order('created_at', { ascending: false })
    .limit(200)
  eq(data.length, 1)
  assert(data[0].message.includes('Iný'))
  eq(data[0].created_at, '2026-12-28T10:00:00.000Z')
  await supabase.from('daily_stats').upsert([{ day: '2026-12-01', games: 4, players: 9 }], { onConflict: 'day' })
  const stats = await supabase.from('daily_stats').select('day, games, players').order('day', { ascending: true })
  eq(stats.data, [{ day: '2026-12-01', games: 4, players: 9 }])
  const star = await supabase.from('daily_stats').select('*').eq('day', '2026-12-01').single()
  assert(!('id' in star.data), 'daily_stats nemá viditeľné id')
})

await test('ilike skladá diakritiku, like je case-sensitive', async () => {
  const lower = await supabase.from('bug_reports').select('id').ilike('message', 'dopyt súboj%')
  eq(lower.data.length, 1)
  await supabase.from('dealt_words').upsert(
    { game_id: game.id, word: 'G:veľké', round: 1 }, { onConflict: 'game_id,word' })
  const likeG = await supabase.from('dealt_words')
    .select('word', { count: 'exact', head: true }).eq('game_id', game.id).like('word', 'g:%')
  eq(likeG.count, 1)
})

// --- Delete + kaskády ---------------------------------------------------------
await test('delete dealt_words like prefix', async () => {
  await supabase.from('dealt_words').delete().eq('game_id', game.id).like('word', 'g:%')
  const { data } = await supabase.from('dealt_words').select('word').eq('game_id', game.id)
  eq(data.map((r) => r.word), ['G:veľké'])
})

await test('delete games kaskáduje players/missions/reactions/dealt/guess/push/custom', async () => {
  const mission = await supabase.from('missions').insert({
    game_id: game.id, hunter_id: playerA.id, target_id: playerB.id,
    kind: 'word', template: 'povedz {target}', word: 'pizza', difficulty: 'lahka',
    status: 'done', round: 1, completed_at: new Date().toISOString(),
  }).select().single()
  assert(!mission.error, JSON.stringify(mission.error))
  await supabase.from('reactions').insert({ mission_id: mission.data.id, player_id: playerB.id, emoji: '🔥' })
  const dupReaction = await supabase.from('reactions')
    .insert({ mission_id: mission.data.id, player_id: playerB.id, emoji: '👏' })
  eq(dupReaction.error?.code, '23505')
  await supabase.from('custom_words').insert({ game_id: game.id, word: 'Pizza', added_by: playerA.id, category: 'jedlo' })
  const dupWord = await supabase.from('custom_words')
    .insert({ game_id: game.id, word: 'pizza', added_by: playerB.id })
  eq(dupWord.error?.code, '23505')
  await supabase.from('push_subscriptions').upsert(
    { game_id: game.id, player_id: playerA.id, endpoint: 'https://push.example/g', p256dh: 'k', auth: 'a' },
    { onConflict: 'game_id,player_id' })

  const { error } = await supabase.from('games').delete().eq('id', game.id)
  assert(!error, JSON.stringify(error))
  for (const table of ['players', 'missions', 'reactions', 'custom_words', 'dealt_words', 'guess_state', 'push_subscriptions']) {
    const { data } = await supabase.from(table).select('id')
    eq(data.length, 0, `${table} po kaskáde prázdna`)
  }
  // daily_results nemá FK na games — ostáva (ako v PG).
  const kept = await supabase.from('daily_results').select('id')
  eq(kept.data.length, 2)
})

await test('delete players: misie/reakcie preč, custom_words.added_by = null', async () => {
  const g = await supabase.from('games').insert({ code: 'DEL001', mode: 'classic' }).select().single()
  const p1 = await supabase.from('players').insert({ game_id: g.data.id, name: 'Anna', token_hash: 'h1' }).select().single()
  const p2 = await supabase.from('players').insert({ game_id: g.data.id, name: 'Boris', token_hash: 'h2' }).select().single()
  await supabase.from('missions').insert({
    game_id: g.data.id, hunter_id: p1.data.id, target_id: p2.data.id,
    kind: 'action', template: 't', word: null, difficulty: null, status: 'active', round: 1, completed_at: null,
  })
  await supabase.from('custom_words').insert({ game_id: g.data.id, word: 'slovo', added_by: p1.data.id })
  await supabase.from('players').delete().eq('id', p1.data.id)
  eq((await supabase.from('missions').select('id')).data.length, 0)
  const words = await supabase.from('custom_words').select('word, category, added_by').eq('game_id', g.data.id)
  eq(words.data, [{ word: 'slovo', category: null, added_by: null }])
  // Meno po odchode (active=false) sa dá použiť znova.
  await supabase.from('players').update({ active: false }).eq('id', p2.data.id)
  const rejoin = await supabase.from('players')
    .insert({ game_id: g.data.id, name: 'boris', token_hash: 'h3' }).select().maybeSingle()
  assert(!rejoin.error && rejoin.data, 'meno neaktívneho hráča je voľné')
})

// --- RPC ----------------------------------------------------------------------
await test('rpc increment_daily_stats pripočítava atomicky', async () => {
  const day = '2026-12-29'
  assert(!(await supabase.rpc('increment_daily_stats', { p_day: day, p_games: 1, p_players: 4 })).error)
  assert(!(await supabase.rpc('increment_daily_stats', { p_day: day, p_games: 2, p_players: 3 })).error)
  const { data } = await supabase.from('daily_stats').select('games, players').eq('day', day).single()
  eq(data, { games: 3, players: 7 })
  // Spätný odpočet testovacej partie nikdy nejde pod nulu.
  assert(!(await supabase.rpc('increment_daily_stats', { p_day: day, p_games: -99, p_players: -2 })).error)
  const clamped = await supabase.from('daily_stats').select('games, players').eq('day', day).single()
  eq(clamped.data, { games: 0, players: 5 })
  const emptyDay = '2026-12-28'
  assert(!(await supabase.rpc('increment_daily_stats', { p_day: emptyDay, p_games: -1, p_players: -1 })).error)
  const empty = await supabase.from('daily_stats').select('games, players').eq('day', emptyDay).single()
  eq(empty.data, { games: 0, players: 0 })
})

await test('rpc register_visit počíta unikátnych návštevníkov dňa', async () => {
  const first = await supabase.rpc('register_visit', { p_visitor_id: 'visitor-aaaa' })
  eq(first.data, 1)
  const again = await supabase.rpc('register_visit', { p_visitor_id: 'visitor-aaaa' })
  eq(again.data, 1)
  const second = await supabase.rpc('register_visit', { p_visitor_id: 'visitor-bbbb' })
  eq(second.data, 2)
  const invalid = await supabase.rpc('register_visit', { p_visitor_id: 'krátke' })
  eq(invalid.data, null)
})

await test('rpc neznáma funkcia -> PGRST202 (fallback v suboj.ts)', async () => {
  const { data, error } = await supabase.rpc('neexistuje', {})
  eq(data, null)
  eq(error?.code, 'PGRST202')
})

await test('rpc suboj_join_team / vote_break / answer', async () => {
  const endsAt = new Date(Date.now() + 20_000).toISOString()
  const startedAt = new Date(Date.now() - 1000).toISOString()
  const state = {
    suboj: true, version: 1, phase: 'lobby', teams: [], log: [],
    breakVote: { open: true, votes: {}, result: null },
    questions: [{ type: 'klasicka', options: ['a', 'b', 'c', 'd'], correct: 1 }],
    practice: [],
    current: null,
  }
  const g = await supabase.from('games')
    .insert({ code: 'SUBOJ1', mode: 'kviz', status: 'lobby', kviz_state: state })
    .select('id').single()
  assert(!g.error, JSON.stringify(g.error))

  const join = await supabase.rpc('suboj_join_team', {
    p_code: 'SUBOJ1',
    p_team: { id: 'team-1', name: 'Pizza team', avatar: '🧠', captain: 'Ľubo', members: 4, tokenHash: 'th-1' },
    p_color: '#ff4fa3',
    p_palette: ['#ff4fa3', '#ffd23f'],
  })
  assert(!join.error, JSON.stringify(join.error))
  eq(join.data, { ok: true, teamId: 'team-1' })

  const dup = await supabase.rpc('suboj_join_team', {
    p_code: 'SUBOJ1',
    p_team: { id: 'team-2', name: 'pizza TEAM', avatar: '🧠', captain: '', members: 2, tokenHash: 'th-2' },
    p_color: '',
    p_palette: ['#ff4fa3', '#ffd23f'],
  })
  eq(dup.data?.error, 'Tím s týmto názvom už hrá. Vyberte si iný názov.')

  // Farba obsadená -> prvá voľná z palety.
  const join2 = await supabase.rpc('suboj_join_team', {
    p_code: 'SUBOJ1',
    p_team: { id: 'team-2', name: 'Druhý', avatar: '🧠', captain: '', members: 3, tokenHash: 'th-2' },
    p_color: '#ff4fa3',
    p_palette: ['#ff4fa3', '#ffd23f'],
  })
  assert(join2.data?.ok, JSON.stringify(join2.data))

  const vote = await supabase.rpc('suboj_vote_break', {
    p_code: 'SUBOJ1', p_token_hash: 'th-1', p_choice: 'dve-styri',
  })
  eq(vote.data, { ok: true })
  const badVote = await supabase.rpc('suboj_vote_break', {
    p_code: 'SUBOJ1', p_token_hash: 'cudzí', p_choice: 'kazde',
  })
  assert(badVote.data?.error?.includes('nie je pripojený'))

  // Moderátor otvorí otázku (bežný CAS update ako updateSuboj).
  const cur = await supabase.from('games').select('kviz_state').eq('code', 'SUBOJ1').single()
  const st = cur.data.kviz_state
  eq(st.version, 4) // 1 + join + join + vote (neúspešné pokusy verziu nezvyšujú)
  eq(st.teams[1].color, '#ffd23f')
  eq(st.breakVote.votes['team-1'], 'dve-styri')
  st.phase = 'question'
  st.current = { index: 0, practice: false, startedAt, endsAt, seconds: 20, revealed: false, answers: {}, order: [0, 1, 2, 3] }
  st.version += 1
  await supabase.from('games').update({ kviz_state: st, status: 'playing' })
    .eq('code', 'SUBOJ1').eq('kviz_state->>version', '4').select('id').maybeSingle()

  const answer = await supabase.rpc('suboj_answer', {
    p_code: 'SUBOJ1', p_token_hash: 'th-1', p_choice: 1,
  })
  eq(answer.data, { ok: true, allAnswered: false })
  const again = await supabase.rpc('suboj_answer', {
    p_code: 'SUBOJ1', p_token_hash: 'th-1', p_choice: 2,
  })
  eq(again.data?.error, 'Odpoveď už máte odoslanú — prvá odpoveď je konečná.')
  const invalid = await supabase.rpc('suboj_answer', {
    p_code: 'SUBOJ1', p_token_hash: 'th-2', p_choice: 7,
  })
  eq(invalid.data?.error, 'Neplatná odpoveď.')
  const last = await supabase.rpc('suboj_answer', {
    p_code: 'SUBOJ1', p_token_hash: 'th-2', p_choice: 0,
  })
  eq(last.data, { ok: true, allAnswered: true })

  const after = await supabase.from('games').select('kviz_state').eq('code', 'SUBOJ1').single()
  const ans = after.data.kviz_state.current.answers['team-1']
  eq(ans.choice, 1)
  assert(typeof ans.ms === 'number' && ans.ms >= 0 && ans.ms <= 20_000, 'ms v rozsahu')
  assert(typeof ans.at === 'string', 'at časová pečiatka')

  const missing = await supabase.rpc('suboj_answer', {
    p_code: 'XXXXXX', p_token_hash: 'th-1', p_choice: 0,
  })
  assert(missing.data?.error?.includes('neexistuje'))
})

await test('dynamický CAS ${column}->>version bez extrakcie (pesnicka_state)', async () => {
  // updateModeState v game-core stavia názov poľa dynamicky; pre
  // pesnicka/obrazok/neprezrad/asociacie_state shim filtruje cez
  // json_extract nad riadkom nájdeným podľa PK.
  const column = 'pesnicka_state'
  const g = await supabase.from('games')
    .insert({ code: 'PES001', mode: 'pesnicka', [column]: { version: 2, phase: 'playing' } })
    .select('id').single()
  const hit = await supabase.from('games')
    .update({ [column]: { version: 3, phase: 'playing' } })
    .eq('id', g.data.id)
    .eq(`${column}->>version`, '2')
    .select(column)
    .maybeSingle()
  eq(hit.data?.[column]?.version, 3)
  const miss = await supabase.from('games')
    .update({ [column]: { version: 4, phase: 'playing' } })
    .eq('id', g.data.id)
    .eq(`${column}->>version`, '2')
    .select(column)
    .maybeSingle()
  eq(miss.data, null)
})

await test('Promise.all nad buildermi (vzor zálohy/prehľadu)', async () => {
  const [stats, visitors, bugs] = await Promise.all([
    supabase.from('daily_stats').select('day, games, players').order('day', { ascending: true }),
    supabase.from('daily_visitors').select('day').limit(100000),
    supabase.from('bug_reports').select('*').order('created_at', { ascending: false }).limit(1000),
  ])
  assert(!stats.error && !visitors.error && !bugs.error)
  eq(visitors.data.length, 2)
  eq(bugs.data.length, 1)
})

console.log(`\n${passed} passed, ${failed} failed`)
process.exit(failed === 0 ? 0 : 1)
