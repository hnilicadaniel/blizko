// Test sťahovania inštalátora Správy na Cloudflare (29. 12. 2026):
// bez SUPABASE_URL aj service kľúča musí fungovať z verejného
// Supabase bucketu a R2 binding SPRAVA_BUCKET má prednosť.
// Spustenie:
//   node scripts/build-cloudflare-function.mjs
//   node cloudflare/sprava-download.test.mjs
// Sieť je nahradená fake fetchom — žiadne skutočné sťahovanie.

const { onRequest } = await import('../functions/api/game-api/[[path]].js')

let failed = 0
function check(name, cond, extra = '') {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${extra ? ' — ' + extra : ''}`)
  if (!cond) failed++
}

const PARTS = {
  '9.9.9/setup-01.bin': 'AAA',
  '9.9.9/setup-02.bin': 'BBBB',
}
const fetched = []
const realFetch = globalThis.fetch
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url)
  fetched.push(u)
  const part = Object.keys(PARTS).find((p) => u.endsWith('/' + p))
  if (!part) return new Response('not found', { status: 404 })
  const body = PARTS[part]
  if (opts.headers?.Range === 'bytes=0-0') {
    return new Response(body[0], {
      status: 206,
      headers: { 'content-range': `bytes 0-0/${body.length}` },
    })
  }
  return new Response(body, { status: 200 })
}

async function download(env, name = 'Blizko-Sprava-9.9.9-Setup.exe') {
  const res = await onRequest({
    request: new Request('https://blizko.win/api/game-api/sprava/' + name),
    env,
  })
  return { res, text: await res.text() }
}

// 1. Bez SUPABASE_URL aj kľúča: sondovanie + stream z verejného bucketu.
fetched.length = 0
{
  const { res, text } = await download({})
  check('verejný bucket bez env: status 200', res.status === 200, String(res.status))
  check('verejný bucket bez env: poskladané časti', text === 'AAABBBB', text)
  check(
    'verejný bucket bez env: Content-Length',
    res.headers.get('content-length') === '7',
    res.headers.get('content-length') ?? '',
  )
  check(
    'verejný bucket bez env: URL verejného bucketu',
    fetched.length > 0 &&
      fetched.every((u) =>
        u.startsWith(
          'https://bypdqwpazoehwtzpaokq.supabase.co/storage/v1/object/public/sprava/',
        ),
      ),
    fetched.join(' '),
  )
}

// 2. R2 binding má prednosť pred verejným bucketom.
fetched.length = 0
{
  const objects = {
    '9.9.9/setup-01.bin': 'R2-',
    '9.9.9/setup-02.bin': 'CASTI',
  }
  const bucket = {
    async list({ prefix }) {
      return {
        objects: Object.entries(objects)
          .filter(([key]) => key.startsWith(prefix))
          .map(([key, v]) => ({ key, size: v.length })),
      }
    },
    async get(key) {
      if (!(key in objects)) return null
      return { body: new Response(objects[key]).body, size: objects[key].length }
    },
    async head(key) {
      return key in objects ? { size: objects[key].length } : null
    },
  }
  const { res, text } = await download({ SPRAVA_BUCKET: bucket })
  check('R2 prednosť: poskladané časti z R2', text === 'R2-CASTI', text)
  check('R2 prednosť: Content-Length', res.headers.get('content-length') === '8')
  check('R2 prednosť: žiadny fetch na Supabase', fetched.length === 0, fetched.join(' '))
}

// 3. Neexistujúca verzia -> žiadny download (fallback ok:true ping).
{
  const { res, text } = await download({}, 'Blizko-Sprava-1.2.3-Setup.exe')
  check('neexistujúca verzia nevydá inštalátor', !text.includes('AAA'), text.slice(0, 80))
  check('neexistujúca verzia: status 200 ping', res.status === 200)
}

globalThis.fetch = realFetch
console.log(failed === 0 ? '\nVšetky testy sťahovania prešli.' : `\n${failed} testov zlyhalo.`)
process.exit(failed === 0 ? 0 : 1)
