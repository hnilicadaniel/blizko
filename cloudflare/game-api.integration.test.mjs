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

const { onRequest } = await import('../functions/api/game-api/[[path]].js')

// Testovacie VAPID a odberové kľúče pre claim push (generované,
// žiadne skutočné secrety).
const b64url = (bytes) => Buffer.from(bytes).toString('base64url')
const vapidKeys = await crypto.subtle.generateKey(
  { name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
const vapidPublic = b64url(new Uint8Array(
  await crypto.subtle.exportKey('raw', vapidKeys.publicKey)))
const vapidPrivate = (await crypto.subtle.exportKey('jwk', vapidKeys.privateKey)).d
async function makePushSub(endpoint) {
  const keys = await crypto.subtle.generateKey(
    { name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  return {
    endpoint,
    p256dh: b64url(new Uint8Array(await crypto.subtle.exportKey('raw', keys.publicKey))),
    auth: b64url(crypto.getRandomValues(new Uint8Array(16))),
  }
}

const env = {
  DB: new FakeD1(),
  MAINTENANCE_PIN: '1234',
  SUBOJ_DEFAULT_PIN: '1234',
  PRIPAD_PIN: '1234',
  MEDIA_BASE_URL: 'https://blizko.win/api/game-api',
  VAPID_PUBLIC_KEY: vapidPublic,
  VAPID_PRIVATE_KEY: vapidPrivate,
  VAPID_SUBJECT: 'mailto:test@blizko.win',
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

// Čmáranica bez broadcastu (Cloudflare záloha): kresliaci nahrá
// živé ťahy akciou saveKresliLiveStrokes a hádač ich dostane
// vo view pri pollingu; hádač ani staré kolo ich prepísať nesmú.
{
  const kCreated = await call('createGame', ['ZzKresliHost', null, 'kresli', null, true])
  const kCode = kCreated.body.result?.code
  const kJoined = await call('joinGame', [kCode, 'ZzKresliHrac', true])
  await call('startGame', [kCode, kCreated.body.result?.token])
  const hostView = (await call('getState', [kCode, kCreated.body.result?.token])).body.result
  const drawerToken = hostView.kresli.isDrawer
    ? kCreated.body.result?.token
    : kJoined.body.result?.token
  const guesserToken = hostView.kresli.isDrawer
    ? kJoined.body.result?.token
    : kCreated.body.result?.token
  await call('pickKresliWord', [kCode, drawerToken, 0])
  const drawerView = (await call('getState', [kCode, drawerToken])).body.result
  const roundSeq = drawerView.kresli.roundSeq
  const strokes = [{ c: '#dc2626', w: 9, p: [10, 10, 100, 100, 200, 50] }]
  await call('saveKresliLiveStrokes', [kCode, drawerToken, roundSeq, strokes])
  const guesserView = (await call('getState', [kCode, guesserToken])).body.result
  check('Čmáranica liveStrokes: hádač vidí ťahy kresliaceho',
    JSON.stringify(guesserView.kresli.liveStrokes) === JSON.stringify(strokes),
    JSON.stringify(guesserView.kresli.liveStrokes))
  const drawerView2 = (await call('getState', [kCode, drawerToken])).body.result
  check('Čmáranica liveStrokes: kresliacemu sa neposielajú',
    drawerView2.kresli.liveStrokes === null)
  await call('saveKresliLiveStrokes', [kCode, guesserToken, roundSeq,
    [{ c: '#000000', w: 9, p: [0, 0, 5, 5] }]])
  await call('saveKresliLiveStrokes', [kCode, drawerToken, roundSeq + 99,
    [{ c: '#000000', w: 9, p: [0, 0, 5, 5] }]])
  const guesserView2 = (await call('getState', [kCode, guesserToken])).body.result
  check('Čmáranica liveStrokes: hádač ani staré kolo neprepíšu',
    JSON.stringify(guesserView2.kresli.liveStrokes) === JSON.stringify(strokes),
    JSON.stringify(guesserView2.kresli.liveStrokes))
}

// Claim push priamo z claimMission (Cloudflare/D1, bez Database
// Webhooku): fetch na push endpoint je zachytený, overí sa priame
// odoslanie cieľovi, dedupe 120 s aj mazanie odberu pri 410
// (claim pritom musí prejsť — best-effort).
{
  const pushCalls = []
  let pushStatus = 201
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url, opts) => {
    if (String(url).startsWith('https://push.example/')) {
      pushCalls.push({ url: String(url), headers: opts.headers, body: opts.body })
      return new Response(null, { status: pushStatus })
    }
    return realFetch(url, opts)
  }
  try {
    const created1 = await call('createGame', ['ZzHost1', null, 'classic', null, true])
    const code1 = created1.body.result?.code
    const joined1 = await call('joinGame', [code1, 'ZzHrac1', true])
    await call('startGame', [code1, created1.body.result?.token])
    const saved = await call('savePushSubscription',
      [code1, joined1.body.result?.token, await makePushSub('https://push.example/claim-1')])
    check('savePushSubscription cieľa', saved.body.result === true,
      JSON.stringify(saved.body).slice(0, 160))
    const claim = await call('claimMission', [code1, created1.body.result?.token])
    check('claimMission', claim.status === 200 && !claim.body.error,
      JSON.stringify(claim.body).slice(0, 160))
    check('claim push odoslaný priamo cieľovi (vapid + aes128gcm)',
      pushCalls.length === 1 &&
      pushCalls[0].url === 'https://push.example/claim-1' &&
      String(pushCalls[0].headers.Authorization).startsWith('vapid t=') &&
      pushCalls[0].headers['Content-Encoding'] === 'aes128gcm' &&
      pushCalls[0].body?.length > 0,
      `calls=${pushCalls.length}`)
    await call('withdrawClaim', [code1, created1.body.result?.token])
    await call('claimMission', [code1, created1.body.result?.token])
    check('claim push dedupe 120 s (withdraw + reclaim bez 2. pushu)',
      pushCalls.length === 1, `calls=${pushCalls.length}`)

    pushStatus = 410
    const created2 = await call('createGame', ['ZzHost2', null, 'classic', null, true])
    const code2 = created2.body.result?.code
    const joined2 = await call('joinGame', [code2, 'ZzHrac2', true])
    await call('startGame', [code2, created2.body.result?.token])
    await call('savePushSubscription',
      [code2, joined2.body.result?.token, await makePushSub('https://push.example/claim-2')])
    const claim2 = await call('claimMission', [code2, created2.body.result?.token])
    // D1 schéma drží riadok ako JSON v data (endpoint je vnútri).
    const remaining = env.DB.sqlite
      .prepare("SELECT COUNT(*) AS n FROM push_subscriptions WHERE data LIKE '%claim-2%'")
      .get().n
    check('claim pri 410 prejde a expirovaný odber sa zmaže',
      claim2.status === 200 && !claim2.body.error &&
      pushCalls.length === 2 && Number(remaining) === 0,
      `calls=${pushCalls.length} remaining=${remaining} ${JSON.stringify(claim2.body).slice(0, 120)}`)
  } finally {
    globalThis.fetch = realFetch
  }
}

// Dlaždica Čo je to? cez reálny imagescript v bundle (nie stub):
// Wikimedia fetch je nahradený syntetickým JPEG, startedAt sa vo
// fake D1 posunie dozadu, aby už boli dlaždice odkryté.
{
  const { Image } = await import('imagescript')
  const src = new Image(320, 240)
  const bm = src.bitmap
  for (let y = 0; y < 240; y++) for (let x = 0; x < 320; x++) {
    const i = (y * 320 + x) * 4
    bm[i] = x / 1.25; bm[i + 1] = y; bm[i + 2] = (x + y) / 2.2; bm[i + 3] = 255
  }
  const jpeg = await src.encodeJPEG({ quality: 85 })
  const realFetch = globalThis.fetch
  globalThis.fetch = async (url, opts) => {
    if (/(^|\.)wikimedia\.org$/.test(new URL(String(url)).hostname)) {
      return new Response(jpeg, { headers: { 'Content-Type': 'image/jpeg' } })
    }
    return realFetch(url, opts)
  }
  try {
    const created = await call('createGame', ['ZzObrazok', null, 'obrazok', null, true])
    const oCode = created.body.result?.code
    await call('startGame', [oCode, created.body.result?.token])
    const row = env.DB.sqlite.prepare('SELECT data FROM games WHERE code = ?').get(oCode)
    const data = JSON.parse(row.data)
    data.obrazok_state.startedAt = new Date(Date.now() - 10_000).toISOString()
    env.DB.sqlite.prepare('UPDATE games SET data = ? WHERE code = ?')
      .run(JSON.stringify(data), oCode)
    const view = (await call('getState', [oCode, created.body.result?.token])).body.result
    const tileUrl = view?.obrazok?.tiles?.find(Boolean)
    check('Čo je to?: view nesie URL odkrytej dlaždice', Boolean(tileUrl),
      JSON.stringify(view?.obrazok?.tiles).slice(0, 160))
    const res = await onRequest({ request: new Request(tileUrl), env })
    const bytes = new Uint8Array(await res.arrayBuffer())
    check('Čo je to?: dlaždica je JPEG z imagescriptu v bundle',
      res.status === 200 &&
      (res.headers.get('content-type') ?? '').startsWith('image/jpeg') &&
      bytes.length > 0 && bytes[0] === 0xff && bytes[1] === 0xd8,
      `status=${res.status} bytes=${bytes.length}`)
  } finally {
    globalThis.fetch = realFetch
  }
}

console.log(failed === 0 ? '\nVšetky integračné testy prešli.' : `\n${failed} testov zlyhalo.`)
process.exit(failed === 0 ? 0 : 1)
