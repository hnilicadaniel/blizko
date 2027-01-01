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
// Integračný test Človeče nad fake D1 (31. 12. 2026): celá hra v test
// režime s vymyslenými menami Zz…, živá databáza ani štatistiky sa
// nehýbu. Spustenie: node scripts/build-cloudflare-function.mjs &&
// node cloudflare/clovece.integration.test.mjs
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
// Celá cesta: sólo proti botom + divák, hod, pohyb, krok bota,
// reakcia, predčasný koniec hostiteľom a odveta. Test režim, Zz mená.
const created = await call('createGame', ['ZzCloveceHost', null, 'asociacie', null, true])
const code = created.body.result?.code
const host = created.body.result?.token
const divak = await call('joinGame', [code, 'ZzDivak', true])
check('vytvorenie + pripojenie diváka', Boolean(code && divak.body.result?.token))
await call('initClovece', [code, host])
await call('updateCloveceSettings', [code, host, { botCount: 2, speed: 'fast' }])
await call('setCloveceSpectator', [code, divak.body.result.token, true])
let st = await view(code, host)
check('lobby: divák označený', st.asociacie.clovece.spectatorNames.includes('ZzDivak'))
await call('startGame', [code, host])
st = await view(code, host)
check('štart sólo: hostiteľ + 2 boti, doska pre 4 (40)',
  st.asociacie.clovece.order.length === 3 && st.asociacie.clovece.track === 40 &&
  st.asociacie.clovece.order.filter((p) => p.isBot).length === 2,
  JSON.stringify(st.asociacie.clovece.order.map((p) => p.name)))
const divakView = await view(code, divak.body.result.token)
check('divák vidí dosku a je divák', divakView.asociacie.clovece.isSpectator === true)
// Hraj kroky: keď som na ťahu, hoď a pohni prvou legálnou figúrkou;
// keď je na ťahu bot, hostiteľ spustí krok bota.
let moved = false
let botMoved = false
for (let i = 0; i < 120 && !(moved && botMoved); i++) {
  st = await view(code, host)
  const c = st.asociacie.clovece
  if (c.phase !== 'playing') break
  if (c.currentIsBot) {
    const before = JSON.stringify(c.order.map((p) => p.pawns)) + c.dice
    await call('cloveceBotStep', [code, host])
    const after = await view(code, host)
    if (JSON.stringify(after.asociacie.clovece.order.map((p) => p.pawns)) + after.asociacie.clovece.dice !== before) botMoved = true
  } else if (c.isMyTurn) {
    if (c.dice === null) await call('cloveceRoll', [code, host])
    else {
      await call('cloveceMove', [code, host, c.legalPawns[0]])
      moved = true
    }
  }
}
check('hráč hodil a pohol figúrkou', moved)
check('bot hodil/pohol cez krok hostiteľa', botMoved)
await call('reactClovece', [code, divak.body.result.token, '🎲'])
st = await view(code, host)
check('reakcia diváka vo view', st.asociacie.clovece.reactions.some((r) => r.emoji === '🎲'))
await call('endGame', [code, host])
st = await view(code, host)
check('predčasný koniec: finále s umiestnením',
  st.status === 'finished' && st.asociacie.clovece.phase === 'finished' && st.asociacie.clovece.placements.length >= 1)
const rem = await call('rematch', [code, host])
st = await view(code, host)
check('odveta: nová hra, nastavenia ostali',
  rem.status === 200 && st.status === 'playing' && st.asociacie.clovece.botCount === 2 &&
  st.asociacie.clovece.speed === 'fast' && st.asociacie.clovece.spectatorNames.includes('ZzDivak'))
console.log(failed === 0 ? '\nČloveče integrácia: všetko ok' : `\nČloveče integrácia: ${failed} FAIL`)
process.exit(failed === 0 ? 0 : 1)
