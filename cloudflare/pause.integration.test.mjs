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
// Integračný test Pauzy nad fake D1 (31. 12. 2026): celá hra v test
// režime s vymyslenými menami Zz…, živá databáza ani štatistiky sa
// nehýbu. Spustenie: node scripts/build-cloudflare-function.mjs &&
// node cloudflare/pause.integration.test.mjs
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
// Pauza v Šaradách (časomiera 60 s) aj v klasike: hostiteľ zapne,
// akcie server odmieta, po pokračovaní je deadline posunutý o pauzu.
// Test režim, vymyslené mená Zz… — štatistiky sa nehýbu.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const created = await call('createGame', ['ZzPauseHost', null, 'asociacie', null, true])
const code = created.body.result?.code
const host = created.body.result?.token
const tokens = {}
for (const name of ['ZzPauseB', 'ZzPauseC', 'ZzPauseD']) {
  tokens[name] = (await call('joinGame', [code, name, true])).body.result?.token
}
await call('initSarady', [code, host])
await call('startGame', [code, host])
await call('pickSaradyCard', [code, host, 0])
let st = await view(code, host)
const endsBefore = Date.parse(st.asociacie.sarady.endsAt)
check('Šarády bežia s časomierou', st.asociacie.sarady.phase === 'performing' && endsBefore > Date.now())
const nonHost = await call('pauseGame', [code, tokens.ZzPauseB])
check('pauzu nesmie zapnúť nehostiteľ', Boolean(nonHost.body.error), JSON.stringify(nonHost.body).slice(0, 120))
await call('pauseGame', [code, host])
st = await view(code, tokens.ZzPauseB)
check('všetci vidia pauzu a kto ju zapol', st.pause?.byName === 'ZzPauseHost')
const blocked = await call('skipSaradyWord', [code, host])
check('akcia počas pauzy odmietnutá serverom',
  Boolean(blocked.body.error) && blocked.body.error.includes('pozastavená'),
  JSON.stringify(blocked.body).slice(0, 140))
const blockedReact = await call('reactSarady', [code, tokens.ZzPauseC, '😂'])
check('reakcia počas pauzy odmietnutá', Boolean(blockedReact.body.error))
await sleep(1600)
const nonHostResume = await call('resumeGame', [code, tokens.ZzPauseB])
check('pokračovať smie len hostiteľ', Boolean(nonHostResume.body.error))
await call('resumeGame', [code, host])
st = await view(code, host)
const endsAfter = Date.parse(st.asociacie.sarady.endsAt)
check('po pauze deadline posunutý o dĺžku pauzy (~1,6 s)',
  !st.pause && endsAfter - endsBefore >= 1400 && endsAfter - endsBefore <= 2600,
  `${endsAfter - endsBefore} ms`)
const skip = await call('skipSaradyWord', [code, host])
check('po pokračovaní akcie znova idú', !skip.body.error, JSON.stringify(skip.body).slice(0, 120))
// Klasika: hlavná časomiera hry (ends_at) sa posunie tiež.
const classic = await call('createGame', ['ZzClassicHost', 900, 'classic', null, true])
const cCode = classic.body.result?.code
const cHost = classic.body.result?.token
await call('joinGame', [cCode, 'ZzClassicB', true])
await call('startGame', [cCode, cHost])
let cst = await view(cCode, cHost)
const cEndsBefore = Date.parse(cst.endsAt)
await call('pauseGame', [cCode, cHost])
const cBlocked = await call('claimMission', [cCode, cHost, 'x'])
check('klasika: akcia počas pauzy odmietnutá',
  Boolean(cBlocked.body.error) && cBlocked.body.error.includes('pozastavená'),
  JSON.stringify(cBlocked.body).slice(0, 140))
await sleep(1200)
await call('resumeGame', [cCode, cHost])
cst = await view(cCode, cHost)
check('klasika: ends_at posunuté o pauzu',
  Date.parse(cst.endsAt) - cEndsBefore >= 1000 && Date.parse(cst.endsAt) - cEndsBefore <= 2200,
  `${Date.parse(cst.endsAt) - cEndsBefore} ms`)
console.log(failed === 0 ? '\nPauza integrácia: všetko ok' : `\nPauza integrácia: ${failed} FAIL`)
process.exit(failed === 0 ? 0 : 1)
