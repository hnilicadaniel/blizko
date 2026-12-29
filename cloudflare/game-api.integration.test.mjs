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

const { onRequest } = await import('../functions/api/game-api.js')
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
  const body = await res.json()
  return { status: res.status, body }
}

let failed = 0
function check(name, cond, extra = '') {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`)
  if (!cond) failed++
}

const status = await call('getSiteStatus')
check('getSiteStatus', status.status === 200 && status.body.result?.maintenance === false,
  JSON.stringify(status.body).slice(0, 160))

const created = await call('createGame', ['ZzHost', 'classic', true])
check('createGame', created.status === 200 && Boolean(created.body.result?.code),
  JSON.stringify(created.body).slice(0, 200))
const code = created.body.result?.code
const hostToken = created.body.result?.token

const joined = await call('joinGame', [code, 'ZzHrac', true])
check('joinGame', joined.status === 200 && Boolean(joined.body.result?.token),
  JSON.stringify(joined.body).slice(0, 200))

const state = await call('getState', [code, hostToken])
check('getState', state.status === 200 && Boolean(state.body.result),
  JSON.stringify(state.body).slice(0, 200))

const dopyty = await call('adminListSubojDopyty')
check('adminListSubojDopyty (bez PIN-u)', dopyty.status === 200 && Array.isArray(dopyty.body.result?.dopyty),
  JSON.stringify(dopyty.body).slice(0, 160))

console.log(failed === 0 ? '\nVšetky integračné testy prešli.' : `\n${failed} testov zlyhalo.`)
process.exit(failed === 0 ? 0 : 1)
