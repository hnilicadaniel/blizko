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

  // Rýchly delta protokol: len nové body, nie celé plátno.
  const epoch0 = guesserView2.kresli.liveStrokesEpoch
  const seq0 = guesserView2.kresli.liveStrokesSeq
  const extended = await call('saveKresliLiveDelta', [kCode, drawerToken, roundSeq, {
    reset: false,
    epoch: epoch0,
    baseCounts: [3],
    segments: [{ i: 0, from: 2, c: '#dc2626', w: 9, p: [200, 50, 300, 80, 400, 90] }],
    strokes: [],
  }])
  check('Čmáranica delta: predĺženie ťahu sa aplikuje',
    extended.body.result?.applied === true &&
      JSON.stringify(extended.body.result?.counts) === '[5]',
    JSON.stringify(extended.body.result))
  const delta1 = await call('getKresliLiveDelta',
    [kCode, guesserToken, roundSeq, seq0, epoch0, [3]])
  check('Čmáranica delta: hádač dostane len chýbajúci segment',
    delta1.body.result?.reset === false &&
      delta1.body.result?.segments?.length === 1 &&
      JSON.stringify(delta1.body.result.segments[0].p) === '[200,50,300,80,400,90]',
    JSON.stringify(delta1.body.result))
  const noChange = await call('getKresliLiveDelta',
    [kCode, guesserToken, roundSeq, delta1.body.result.seq, epoch0, [5]])
  check('Čmáranica delta: bez zmeny príde prázdna odpoveď',
    noChange.body.result?.segments === null && noChange.body.result?.strokes === null,
    JSON.stringify(noChange.body.result))
  const stale = await call('saveKresliLiveDelta', [kCode, drawerToken, roundSeq, {
    reset: false,
    epoch: epoch0,
    baseCounts: [3],
    segments: [{ i: 0, from: 2, c: '#dc2626', w: 9, p: [200, 50, 1, 1] }],
    strokes: [],
  }])
  check('Čmáranica delta: starý základ sa odmietne',
    stale.body.result?.applied === false, JSON.stringify(stale.body.result))
  const guesserDelta = await call('saveKresliLiveDelta', [kCode, guesserToken, roundSeq, {
    reset: true,
    strokes: [{ c: '#000000', w: 9, p: [0, 0, 5, 5] }],
  }])
  check('Čmáranica delta: hádač nesmie zapisovať',
    guesserDelta.body.result?.applied === false, JSON.stringify(guesserDelta.body.result))
  const cleared = await call('saveKresliLiveDelta', [kCode, drawerToken, roundSeq, {
    reset: true,
    strokes: [],
  }])
  const afterClear = await call('getKresliLiveDelta',
    [kCode, guesserToken, roundSeq, delta1.body.result.seq, epoch0, [5]])
  check('Čmáranica delta: vymazanie pošle reset s prázdnym plátnom',
    cleared.body.result?.applied === true &&
      cleared.body.result?.epoch === epoch0 + 1 &&
      afterClear.body.result?.reset === true &&
      JSON.stringify(afterClear.body.result?.strokes) === '[]',
    JSON.stringify({ cleared: cleared.body.result, afterClear: afterClear.body.result }))
  const redrawn = await call('saveKresliLiveDelta', [kCode, drawerToken, roundSeq, {
    reset: false,
    epoch: cleared.body.result.epoch,
    baseCounts: [],
    segments: [{ i: 0, from: 0, c: '#2563eb', w: 9, p: [20, 20, 120, 120] }],
    strokes: [],
  }])
  const finalView = (await call('getState', [kCode, guesserToken])).body.result
  check('Čmáranica delta: po vymazaní sa kreslí nanovo',
    redrawn.body.result?.applied === true &&
      JSON.stringify(finalView.kresli.liveStrokes) ===
        JSON.stringify([{ c: '#2563eb', w: 9, p: [20, 20, 120, 120] }]),
    JSON.stringify(finalView.kresli.liveStrokes))
}

// Živý WebRTC kanál Čmáranice: signalizačná schránka kresliaci ↔
// hádač (hello/offer/answer/ICE), cudzie smery a staré kolo odmietne.
{
  const sCreated = await call('createGame', ['ZzSignalHost', null, 'kresli', null, true])
  const sCode = sCreated.body.result?.code
  const sJoined = await call('joinGame', [sCode, 'ZzSignalHrac', true])
  await call('startGame', [sCode, sCreated.body.result?.token])
  const sHostView = (await call('getState', [sCode, sCreated.body.result?.token])).body.result
  const sDrawerToken = sHostView.kresli.isDrawer
    ? sCreated.body.result?.token
    : sJoined.body.result?.token
  const sGuesserToken = sHostView.kresli.isDrawer
    ? sJoined.body.result?.token
    : sCreated.body.result?.token
  const sDrawerId = sHostView.kresli.drawerId
  const sRound = sHostView.kresli.roundSeq
  const guesserId = sHostView.players.find((p) => p.id !== sDrawerId)?.id
  const hello = await call('kresliSignalSend',
    [sCode, sGuesserToken, sRound, sDrawerId, 'hello', ''])
  check('Čmáranica signal: hello hádača kresliacemu prejde',
    hello.body.result?.ok === true, JSON.stringify(hello.body.result))
  const drawerInbox = await call('kresliSignalPoll', [sCode, sDrawerToken, sRound, 0])
  check('Čmáranica signal: kresliaci hello dostane',
    drawerInbox.body.result?.messages?.length === 1 &&
      drawerInbox.body.result.messages[0].kind === 'hello' &&
      drawerInbox.body.result.messages[0].from === guesserId,
    JSON.stringify(drawerInbox.body.result))
  const offer = await call('kresliSignalSend',
    [sCode, sDrawerToken, sRound, guesserId, 'offer', '{"type":"offer","sdp":"x"}'])
  const answer = await call('kresliSignalSend',
    [sCode, sGuesserToken, sRound, sDrawerId, 'answer', '{"type":"answer","sdp":"y"}'])
  const ice = await call('kresliSignalSend',
    [sCode, sDrawerToken, sRound, guesserId, 'ice', '{"candidate":"c"}'])
  check('Čmáranica signal: offer/answer/ice prejdú',
    offer.body.result?.ok === true && answer.body.result?.ok === true &&
      ice.body.result?.ok === true,
    JSON.stringify({ offer: offer.body.result, answer: answer.body.result, ice: ice.body.result }))
  const guesserInbox = await call('kresliSignalPoll', [sCode, sGuesserToken, sRound, 0])
  check('Čmáranica signal: hádač dostane offer aj ICE v poradí',
    JSON.stringify(guesserInbox.body.result?.messages?.map((m) => m.kind)) ===
      JSON.stringify(['offer', 'ice']),
    JSON.stringify(guesserInbox.body.result))
  const lastId = guesserInbox.body.result.messages.at(-1).id
  const emptyInbox = await call('kresliSignalPoll', [sCode, sGuesserToken, sRound, lastId])
  check('Čmáranica signal: po poslednom id je schránka prázdna',
    emptyInbox.body.result?.messages?.length === 0,
    JSON.stringify(emptyInbox.body.result))
  const badOffer = await call('kresliSignalSend',
    [sCode, sGuesserToken, sRound, sDrawerId, 'offer', '{}'])
  const badHello = await call('kresliSignalSend',
    [sCode, sDrawerToken, sRound, guesserId, 'hello', ''])
  const badRound = await call('kresliSignalSend',
    [sCode, sGuesserToken, sRound + 99, sDrawerId, 'hello', ''])
  const badKind = await call('kresliSignalSend',
    [sCode, sGuesserToken, sRound, sDrawerId, 'strokes', '[]'])
  check('Čmáranica signal: opačný smer, staré kolo a cudzí druh odmietne',
    badOffer.body.result?.ok === false && badHello.body.result?.ok === false &&
      badRound.body.result?.ok === false && badKind.body.result?.ok === false,
    JSON.stringify({
      badOffer: badOffer.body.result, badHello: badHello.body.result,
      badRound: badRound.body.result, badKind: badKind.body.result,
    }))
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

// Potvrdenie preklepu + okamžité odhalenie, keď hádali všetci
// (Daniel 31. 12. 2026): Hlobus → „Mali ste na mysli: Glóbus?",
// tip platí až po Áno; po Nie / nesprávnom tipe všetkých sa
// obrázok odhalí hneď, bez čakania na odkrytie a poslednú šancu.
{
  const setObrazokState = (code, mutate) => {
    const row = env.DB.sqlite.prepare('SELECT data FROM games WHERE code = ?').get(code)
    const data = JSON.parse(row.data)
    mutate(data.obrazok_state)
    env.DB.sqlite.prepare('UPDATE games SET data = ? WHERE code = ?')
      .run(JSON.stringify(data), code)
  }
  const globus = {
    id: '714', name: 'Glóbus', aliases: ['Globe'], category: 'veci',
    difficulty: 1, img: 'https://upload.wikimedia.org/globus.jpg',
  }
  const viewOf = async (code, token) =>
    (await call('getState', [code, token])).body.result?.obrazok

  // Sólo: preklep čaká na potvrdenie, Áno = správny tip.
  const c1 = await call('createGame', ['ZzPreklep', null, 'obrazok', null, true])
  const code1 = c1.body.result?.code
  const tok1 = c1.body.result?.token
  await call('startGame', [code1, tok1])
  setObrazokState(code1, (st) => {
    st.picture = { ...globus }
    st.startedAt = new Date(Date.now() - 1000).toISOString()
  })
  await call('buzzObrazok', [code1, tok1])
  const typoRes = await call('guessObrazok', [code1, tok1, 'Hlobus'])
  check('Čo je to?: Hlobus je preklep na potvrdenie, nie nesprávny tip',
    typoRes.body.result === 'typo', JSON.stringify(typoRes.body).slice(0, 160))
  const typoView = await viewOf(code1, tok1)
  check('Čo je to?: hráč vidí „Mali ste na mysli: Glóbus?" a kolo beží ďalej',
    typoView?.typoConfirmMe?.suggestion === 'Glóbus' &&
      typoView?.typoConfirmMe?.guessText === 'Hlobus' &&
      typoView?.phase === 'round' && typoView?.guesses?.length === 0,
    JSON.stringify(typoView?.typoConfirmMe))
  const confirmRes = await call('confirmObrazokTypo', [code1, tok1, true])
  const afterYes = await viewOf(code1, tok1)
  check('Čo je to?: po Áno tip platí ako správny a kolo sa odhalí',
    confirmRes.body.result === 'correct' && afterYes?.phase === 'reveal' &&
      afterYes?.revealed?.name === 'Glóbus' &&
      afterYes?.guesses?.[0]?.correct === true,
    JSON.stringify({ confirmRes: confirmRes.body, phase: afterYes?.phase }))

  // Sólo: nesprávny tip = hádali všetci → odhalenie hneď.
  const c2 = await call('createGame', ['ZzVsetci', null, 'obrazok', null, true])
  const code2 = c2.body.result?.code
  const tok2 = c2.body.result?.token
  await call('startGame', [code2, tok2])
  setObrazokState(code2, (st) => {
    st.picture = { ...globus }
    st.startedAt = new Date(Date.now() - 1000).toISOString()
  })
  await call('buzzObrazok', [code2, tok2])
  const wrongRes = await call('guessObrazok', [code2, tok2, 'auto'])
  const afterWrong = await viewOf(code2, tok2)
  check('Čo je to?: sólo nesprávny tip odhalí obrázok hneď',
    wrongRes.body.result === 'wrong' && afterWrong?.phase === 'reveal' &&
      afterWrong?.revealed?.name === 'Glóbus',
    JSON.stringify({ wrongRes: wrongRes.body, phase: afterWrong?.phase }))

  // Dvaja hráči: po nesprávnom tipe druhého sa odhalí hneď.
  const c3 = await call('createGame', ['ZzDvajaA', null, 'obrazok', null, true])
  const code3 = c3.body.result?.code
  const tok3a = c3.body.result?.token
  const joined3 = await call('joinGame', [code3, 'ZzDvajaB', true])
  const tok3b = joined3.body.result?.token
  await call('startGame', [code3, tok3a])
  setObrazokState(code3, (st) => {
    st.picture = { ...globus }
    st.startedAt = new Date(Date.now() - 1000).toISOString()
  })
  await call('buzzObrazok', [code3, tok3a])
  await call('guessObrazok', [code3, tok3a, 'auto'])
  const midView = await viewOf(code3, tok3a)
  check('Čo je to?: po prvom nesprávnom tipe kolo ešte beží',
    midView?.phase === 'round', JSON.stringify({ phase: midView?.phase }))
  await call('buzzObrazok', [code3, tok3b])
  await call('guessObrazok', [code3, tok3b, 'vlak'])
  const afterBoth = await viewOf(code3, tok3a)
  check('Čo je to?: keď hádali všetci, obrázok sa odhalí hneď',
    afterBoth?.phase === 'reveal' && afterBoth?.revealed?.name === 'Glóbus',
    JSON.stringify({ phase: afterBoth?.phase }))

  // Posledná šanca sólo: preklep + Nie = nesprávny tip a hneď odhalenie.
  const c4 = await call('createGame', ['ZzPosledna', null, 'obrazok', null, true])
  const code4 = c4.body.result?.code
  const tok4 = c4.body.result?.token
  await call('startGame', [code4, tok4])
  setObrazokState(code4, (st) => {
    st.picture = { ...globus }
    st.phase = 'last'
    st.buzzQueue = []
    st.lastChanceEndsAt = new Date(Date.now() + 60_000).toISOString()
    st.lastChanceGuessedIds = []
  })
  const lastTypo = await call('guessObrazok', [code4, tok4, 'Hlobus'])
  const lastTypoView = await viewOf(code4, tok4)
  check('Čo je to?: preklep sa potvrdzuje aj v poslednej šanci',
    lastTypo.body.result === 'typo' &&
      lastTypoView?.typoConfirmMe?.suggestion === 'Glóbus',
    JSON.stringify(lastTypo.body).slice(0, 160))
  const noRes = await call('confirmObrazokTypo', [code4, tok4, false])
  const afterNo = await viewOf(code4, tok4)
  check('Čo je to?: po Nie v poslednej šanci sa odhalí hneď',
    noRes.body.result === 'wrong' && afterNo?.phase === 'reveal' &&
      afterNo?.revealed?.name === 'Glóbus',
    JSON.stringify({ noRes: noRes.body, phase: afterNo?.phase }))
}

// Testy sa do štatistík nepočítajú nikdy (Daniel 31. 12. 2026):
// ani testovací hráč v už započítanej partii, ani bežné meno
// v testovacej partii, ani návštevník v testovacom režime.
{
  const stats = async () => (await call('getTodayStats')).body.result
  const before = await stats()
  const real = await call('createGame', ['VymyslenyHost', null, 'classic', null, false, null])
  const realCode = real.body.result?.code
  await call('joinGame', [realCode, 'VymyslenyHrac', false])
  const counted = await stats()
  check('štatistiky: bežná partia sa započíta',
    counted.games === before.games + 1 && counted.players === before.players + 2,
    JSON.stringify({ before, counted }))
  await call('joinGame', [realCode, 'ZzTestHrac', false])
  const afterTestJoin = await stats()
  check('štatistiky: testovací hráč spätne odpočíta celú partiu',
    afterTestJoin.games === before.games && afterTestJoin.players === before.players,
    JSON.stringify({ before, afterTestJoin }))
  await call('joinGame', [realCode, 'VymyslenyDalsi', false])
  const afterRealJoinTestGame = await stats()
  check('štatistiky: bežné meno v testovacej partii sa nepočíta',
    afterRealJoinTestGame.games === before.games &&
      afterRealJoinTestGame.players === before.players,
    JSON.stringify({ before, afterRealJoinTestGame }))

  const testGame = await call('createGame', ['ZzTestHost', null, 'classic', null, true, null])
  await call('joinGame', [testGame.body.result?.code, 'VymyslenyHost2', false])
  const afterTestGame = await stats()
  check('štatistiky: testovacia partia od začiatku nič nepridá',
    afterTestGame.games === before.games && afterTestGame.players === before.players,
    JSON.stringify({ before, afterTestGame }))

  const visitorsBefore = Number(env.DB.sqlite
    .prepare('SELECT COUNT(*) AS n FROM daily_visitors').get().n)
  await call('registerVisit', ['zz-test-visitor-1234', true])
  const visitorsAfterTest = Number(env.DB.sqlite
    .prepare('SELECT COUNT(*) AS n FROM daily_visitors').get().n)
  check('štatistiky: návštevník v testovacom režime sa nezapíše',
    visitorsAfterTest === visitorsBefore,
    `${visitorsBefore} -> ${visitorsAfterTest}`)
}

// Import zálohy (importBackup) na D1: PIN, validácia tvaru,
// zápis všetkých častí snapshotu, idempotentný re-import celého
// exportu { snapshot: … }, export/restore round-trip a telo
// väčšie než bežný 512 KB strop (platí len pre importBackup).
{
  const snapshot = {
    at: '2026-12-21T20:00:00.000Z',
    day: '2026-12-21',
    counts: {},
    bytes: 0,
    data: {
      dailyStats: [
        { day: '2026-12-20', games: 3, players: 7 },
        { day: '2026-12-21', games: 1, players: 2 },
      ],
      visitorsPerDay: { '2026-12-20': 5 },
      dailyResults: [{
        id: 123,
        day: '2026-12-20',
        game_id: '11111111-1111-4111-8111-111111111111',
        player_id: '22222222-2222-4222-8222-222222222222',
        round_no: 1,
        mode: 'kviz',
        name: 'ZzImport',
        name_key: 'zzimport',
        points: 5,
        is_winner: true,
        created_at: '2026-12-20T20:00:00.000Z',
      }],
      dailyChallengeResults: [{
        id: 456,
        day: '2026-12-20',
        kind: 'schody',
        name: 'ZzImport',
        name_key: 'zzimport',
        points: 9,
        seconds: 42,
        detail: null,
        created_at: '2026-12-20T20:00:00.000Z',
        updated_at: '2026-12-20T20:00:00.000Z',
      }],
      bugReports: [{
        id: '33333333-3333-4333-8333-333333333333',
        message: 'ZzImport test hlásenie',
        game_code: null,
        player_name: 'ZzImport',
        email: null,
        created_at: '2026-12-20T20:00:00.000Z',
      }],
      subojArchive: { zzImportMarker: 'archiv', evenings: [] },
      subojEditor: { zzImportMarker: 'editor', packs: {} },
    },
  }
  const countWhere = (sql, ...params) =>
    Number(env.DB.sqlite.prepare(sql).get(...params).n)

  const wrongPin = await call('importBackup', ['9999', snapshot])
  check('importBackup: zlý PIN odmietnutý',
    wrongPin.status === 400 && String(wrongPin.body.error).includes('PIN'),
    JSON.stringify(wrongPin.body).slice(0, 160))

  const badArray = await call('importBackup', ['1234', {
    data: { ...snapshot.data, dailyStats: {} },
  }])
  check('importBackup: data.dailyStats nie je pole',
    badArray.status === 400 && String(badArray.body.error).includes('data.dailyStats'),
    JSON.stringify(badArray.body).slice(0, 160))
  const badArchive = await call('importBackup', ['1234', {
    data: { ...snapshot.data, subojArchive: 'nie-objekt' },
  }])
  check('importBackup: data.subojArchive nie je objekt ani null',
    badArchive.status === 400 && String(badArchive.body.error).includes('data.subojArchive'),
    JSON.stringify(badArchive.body).slice(0, 160))
  const badShape = await call('importBackup', ['1234', { snapshot: 'nie' }])
  check('importBackup: chýba data',
    badShape.status === 400 && String(badShape.body.error).includes('Neplatný tvar zálohy'),
    JSON.stringify(badShape.body).slice(0, 160))
  check('importBackup: po odmietnutiach nič nezapísané',
    countWhere("SELECT COUNT(*) AS n FROM daily_stats WHERE day IN ('2026-12-20', '2026-12-21')") === 0)

  const imported = await call('importBackup', ['1234', snapshot])
  check('importBackup: snapshot importovaný',
    imported.status === 200 &&
    imported.body.result?.restored?.daily_stats === 2 &&
    imported.body.result?.restored?.daily_results === 1 &&
    imported.body.result?.restored?.daily_challenge_results === 1 &&
    imported.body.result?.restored?.bug_reports === 1 &&
    imported.body.result?.restored?.subojArchive === 1 &&
    imported.body.result?.restored?.subojEditor === 1,
    JSON.stringify(imported.body).slice(0, 240))
  const statsRow = env.DB.sqlite
    .prepare("SELECT games, players FROM daily_stats WHERE day = '2026-12-20'").get()
  const archiveRow = env.DB.sqlite
    .prepare("SELECT data FROM games WHERE code = 'SUBOJ-ARCHIV'").get()
  const editorRow = env.DB.sqlite
    .prepare("SELECT data FROM games WHERE code = 'BLIZKO-SUBOJ-EDITOR'").get()
  check('importBackup: dáta v D1 (daily_stats, archív, editor)',
    Number(statsRow?.games) === 3 && Number(statsRow?.players) === 7 &&
    JSON.parse(archiveRow.data).kviz_state?.zzImportMarker === 'archiv' &&
    JSON.parse(editorRow.data).kviz_state?.zzImportMarker === 'editor')

  // Re-import celého exportu { snapshot: … } s pozmenenou hodnotou:
  // upsert aktualizuje, neduplikuje (vrátane update vetvy archívu).
  const wrapper = {
    app: '?BLIZKO!',
    kind: 'server-backup',
    exportedAt: '2026-12-21T20:05:00.000Z',
    snapshot: {
      ...snapshot,
      data: {
        ...snapshot.data,
        dailyStats: [
          { day: '2026-12-20', games: 4, players: 7 },
          { day: '2026-12-21', games: 1, players: 2 },
        ],
      },
    },
  }
  const reimported = await call('importBackup', ['1234', wrapper])
  check('importBackup: re-import celého exportu bez duplicít',
    reimported.status === 200 &&
    countWhere("SELECT COUNT(*) AS n FROM daily_stats WHERE day IN ('2026-12-20', '2026-12-21')") === 2 &&
    countWhere('SELECT COUNT(*) AS n FROM daily_results WHERE game_id = ?',
      '11111111-1111-4111-8111-111111111111') === 1 &&
    countWhere('SELECT COUNT(*) AS n FROM bug_reports WHERE id = ?',
      '33333333-3333-4333-8333-333333333333') === 1 &&
    Number(env.DB.sqlite
      .prepare("SELECT games FROM daily_stats WHERE day = '2026-12-20'").get().games) === 4,
    JSON.stringify(reimported.body).slice(0, 200))

  const exported = await call('exportBackup', ['1234'])
  const exportedData = exported.body.result?.snapshot?.data
  check('exportBackup po importe: round-trip dát',
    exported.status === 200 &&
    exportedData?.dailyStats?.some((r) => r.day === '2026-12-20' && r.games === 4) &&
    exportedData?.subojArchive?.zzImportMarker === 'archiv' &&
    exportedData?.bugReports?.some((r) => r.id === '33333333-3333-4333-8333-333333333333'),
    JSON.stringify(exported.body).slice(0, 240))
  const restored = await call('restoreBackup',
    ['1234', exported.body.result?.snapshot?.at])
  check('restoreBackup po refaktore: obnova zo serverovej snímky',
    restored.status === 200 && restored.body.result?.restored?.daily_stats >= 2,
    JSON.stringify(restored.body).slice(0, 200))

  const bigSnapshot = {
    data: {
      dailyStats: [],
      visitorsPerDay: {},
      dailyResults: [],
      dailyChallengeResults: [],
      bugReports: [],
      subojArchive: { zzImportMarker: 'archiv', padding: 'x'.repeat(600_000) },
      subojEditor: null,
    },
  }
  const bigImported = await call('importBackup', ['1234', bigSnapshot])
  check('importBackup: telo nad 512 KB prejde (vlastný strop)',
    bigImported.status === 200 && bigImported.body.result?.restored?.subojArchive === 1,
    `status=${bigImported.status} ${JSON.stringify(bigImported.body).slice(0, 160)}`)
  const bigOther = await call('getSiteStatus', ['x'.repeat(600_000)])
  check('ostatné akcie: telo nad 512 KB je 413',
    bigOther.status === 413, `status=${bigOther.status}`)
}

console.log(failed === 0 ? '\nVšetky integračné testy prešli.' : `\n${failed} testov zlyhalo.`)
process.exit(failed === 0 ? 0 : 1)
