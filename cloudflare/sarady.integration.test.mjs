// Integračný test Cloudflare bundlu nad fake D1 (node:sqlite).
// Spustenie:
//   node scripts/build-cloudflare-function.mjs
//   node cloudflare/game-api.integration.test.mjs
// Overí, že celý herný server (game-core + D1 shim) beží mimo
// Supabase: stav stránky, vytvorenie hry, pripojenie a stav hry.
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))

class FakeStatement {
  constructor(db, sql, params = []) {
    this.db = db
    this.sql = sql
    this.params = params
  }
  bind(...params) {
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
  async all() { return this.execute() }
  async first() { return this.execute().results[0] ?? null }
  async run() { const { success, meta } = this.execute(); return { success, meta } }
}

class FakeD1 {
  constructor() {
    this.sqlite = new DatabaseSync(':memory:')
    this.sqlite.exec(readFileSync(join(here, 'schema.sql'), 'utf8'))
  }
  prepare(sql) { return new FakeStatement(this, sql) }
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

const { onRequest } = await import('../functions/api/[[path]].js')

// Testovacie VAPID a odberové kľúče pre claim push (generované,
// Integračný test Šarad nad fake D1 (31. 12. 2026): celá hra v test
// režime s vymyslenými menami Zz…, živá databáza ani štatistiky sa
// nehýbu. Spustenie: node scripts/build-cloudflare-function.mjs &&
// node cloudflare/sarady.integration.test.mjs
const env = {
  DB: new FakeD1(),
  MAINTENANCE_PIN: '1234',
  SUBOJ_DEFAULT_PIN: '1234',
  PRIPAD_PIN: '1234',
  MEDIA_BASE_URL: 'https://blizko.win/api/game-api',
}
async function call(action, args = []) {
  const res = await onRequest({
    request: new Request('https://blizko.win/api/game-api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, args }),
    }),
    env,
  })
  return { status: res.status, body: await res.json() }
}
let failed = 0
function check(name, cond, extra = '') {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`)
  if (!cond) failed++
}
const view = async (code, token) => (await call('getState', [code, token])).body.result

const created = await call('createGame', ['ZzSaradyHost', null, 'asociacie', null, true])
const code = created.body.result?.code
const host = created.body.result?.token
check('vytvorenie hry', created.status === 200 && Boolean(code), JSON.stringify(created.body).slice(0, 160))
const tokens = { ZzSaradyHost: host }
for (const name of ['ZzSaradyB', 'ZzSaradyC', 'ZzSaradyD']) {
  const j = await call('joinGame', [code, name, true])
  tokens[name] = j.body.result?.token
}
check('pripojenie 3 hráčov kódom', Object.values(tokens).every(Boolean))
await call('initSarady', [code, host])
let st = await view(code, host)
check('initSarady: lobby so Šaradami', st?.asociacie?.sarady?.phase === 'lobby', JSON.stringify(st?.asociacie?.sarady).slice(0, 160))
await call('updateSaradySettings', [code, host, { playMode: 'teams', lengthMode: 'rounds', totalRounds: 1 }])
await call('startGame', [code, host])
st = await view(code, host)
const sar = st.asociacie.sarady
check('štart: picking, 3 karty predvádzajúcemu (hostiteľ prvý)',
  sar.phase === 'picking' && sar.performerName === 'ZzSaradyHost' && sar.choices?.length === 3,
  JSON.stringify(sar).slice(0, 200))
const otherView = await view(code, tokens.ZzSaradyB)
check('hádajúci NEVIDÍ karty ani slová',
  otherView.asociacie.sarady.choices === null && otherView.asociacie.sarady.word === null)
// Kresliaca karta je jedna z troch; vyberieme kartu za 3 body.
const cardIdx = sar.choices.findIndex((c) => c.points === 3)
const card = sar.choices[cardIdx]
await call('pickSaradyCard', [code, host, cardIdx])
st = await view(code, host)
check('po výbere: performing, slovo len predvádzajúcemu',
  st.asociacie.sarady.phase === 'performing' && st.asociacie.sarady.word === card.word)
const guesserView = await view(code, tokens.ZzSaradyC)
check('hádajúci NEVIDÍ tajné slovo, vidí spôsob/kategóriu/body',
  guesserView.asociacie.sarady.word === null &&
  guesserView.asociacie.sarady.method === card.method &&
  guesserView.asociacie.sarady.points === 3)
// Reakcia + (ak kreslenie) ťahy.
await call('reactSarady', [code, tokens.ZzSaradyC, '😂'])
if (card.method === 'kreslenie') {
  await call('saveSaradyStrokes', [code, host, st.asociacie.sarady.turnSeq,
    [{ c: '#dc2626', w: 9, p: [10, 10, 100, 100] }]])
  const gv = await view(code, tokens.ZzSaradyC)
  check('kreslenie: ostatní vidia ťahy', gv.asociacie.sarady.strokes?.length === 1)
}
// Súperný tím (ZzSaradyB) potvrdiť nesmie, vlastný (ZzSaradyC) áno.
const players = st.players
const idOf = (name) => players.find((p) => p.name === name)?.id
const bad = await call('confirmSaradyGuess', [code, host, idOf('ZzSaradyB')])
check('potvrdenie súperného tímu zlyhá', bad.status !== 200 || Boolean(bad.body.error),
  JSON.stringify(bad.body).slice(0, 160))
await call('confirmSaradyGuess', [code, host, idOf('ZzSaradyC')])
st = await view(code, host)
check('uhádnuté: reveal, body tímu 3, slovo odhalené všetkým',
  st.asociacie.sarady.phase === 'reveal' && st.asociacie.sarady.teamScores[0] === 3 &&
  st.asociacie.sarady.word === card.word)
check('reakcia je vo view', st.asociacie.sarady.reactions.some((r) => r.emoji === '😂'))
// Dohráme zvyšné 3 ťahy (kolá=1, 4 hráči) cez preskok+timeout cestu:
// každý ďalší ťah potvrdíme správnym hádačom podľa canGuess.
for (let turn = 0; turn < 3; turn++) {
  await call('nextSaradyTurn', [code, host])
  st = await view(code, host)
  const performerName = st.players.find((p) => p.id === st.asociacie.sarady.performerId)?.name
  const performerToken = tokens[performerName]
  const pv = await view(code, performerToken)
  await call('pickSaradyCard', [code, performerToken, 0])
  st = await view(code, host)
  const guesser = st.players.find((p) => st.asociacie.sarady.guesserIds.includes(p.id))
  await call('confirmSaradyGuess', [code, performerToken, guesser.id])
}
await call('nextSaradyTurn', [code, host])
st = await view(code, host)
check('finále po 1 kole všetkých', st.status === 'finished' && st.asociacie.sarady.phase === 'finished',
  JSON.stringify({ status: st.status, phase: st.asociacie.sarady.phase, winners: st.asociacie.sarady.winnerNames }))
check('víťazný tím má meno v archíve', Array.isArray(st.asociacie.winnerNames))
// Odveta jedným klikom: tá istá partia a nastavenia.
const rem = await call('rematch', [code, host])
st = await view(code, host)
check('odveta: rovno nová hra, tá istá partia a nastavenia',
  rem.status === 200 && st.status === 'playing' && st.asociacie?.sarady?.phase === 'picking' &&
  st.asociacie.sarady.lengthMode === 'rounds' && st.asociacie.sarady.totalRounds === 1,
  JSON.stringify(st.asociacie?.sarady).slice(0, 200))

console.log(failed === 0 ? '\nŠarády integrácia: všetko ok' : `\nŠarády integrácia: ${failed} FAIL`)
process.exit(failed === 0 ? 0 : 1)
