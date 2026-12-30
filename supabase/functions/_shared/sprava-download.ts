// Sťahovanie inštalátora programu Správa ?BLIZKO! pre automatickú
// aktualizáciu (28. 12. 2026).
//
// Prečo takto: inštalátor má 84 MB. Cloudflare Pages berie súbor max
// 25 MiB, nahrávanie assetov do GitHub Release cez prehliadač zlyhalo
// a GitHub konektor odmietol aj base64 časti (HTTP 413). Inštalátor je
// preto v Supabase Storage (verejný bucket „sprava“) rozdelený na
// binárne časti po 11,25 MB a táto funkcia ich pri sťahovaní poskladá
// späť do jedného .exe. Program si stiahnutý súbor pred spustením
// overí SHA-256 odtlačkom z manifestu
// https://blizko.win/sprava-version.json, takže poškodený alebo
// vymenený súbor sa nikdy nespustí.
//
// Nová verzia programu = nahrať časti do bucketu pod <verzia>/, upraviť
// zoznam nižšie a prepísať manifest.
// deno-lint-ignore-file no-explicit-any
import { resolveServiceKey } from './db.ts'
import { envBinding, envGet } from './env.ts'

// Inštalátory zatiaľ ostávajú v Supabase Storage aj po presune
// herného servera na Cloudflare (presun do R2 je ďalší krok).
const BUCKET = 'sprava'

// Verejný bucket je čitateľný bez kľúča, takže sťahovanie na
// Cloudflare nesmie závisieť od SUPABASE_URL (tam sa nenastavuje).
// Adresa projektu nie je secret — je v každej verejnej URL bucketu
// aj v manifestoch programu. Ak SUPABASE_URL v prostredí je
// (Supabase režim), použije sa ona.
const PUBLIC_BUCKET_BASE =
  'https://bypdqwpazoehwtzpaokq.supabase.co/storage/v1/object/public/' + BUCKET

function publicPartUrl(part: string): string {
  const supabaseUrl = envGet('SUPABASE_URL').replace(/\/+$/, '')
  const base = supabaseUrl
    ? supabaseUrl + '/storage/v1/object/public/' + BUCKET
    : PUBLIC_BUCKET_BASE
  return base + '/' + part
}

/** Minimálny tvar R2 bindingu SPRAVA_BUCKET (Cloudflare). Objekty
 *  sa volajú rovnako ako cesty častí v Supabase buckete
 *  (<verzia>/setup-NN.bin), takže presun častí je len kopírovanie. */
interface SpravaR2Bucket {
  get(key: string): Promise<{
    body: ReadableStream<Uint8Array> | null
    size?: number
    arrayBuffer?: () => Promise<ArrayBuffer>
  } | null>
  head?(key: string): Promise<{ size?: number } | null>
  list?(opts: { prefix: string; limit?: number }): Promise<{
    objects: { key: string; size?: number }[]
  }>
}

function spravaR2(): SpravaR2Bucket | undefined {
  const bucket = envBinding<SpravaR2Bucket>('SPRAVA_BUCKET')
  return bucket && typeof bucket.get === 'function' ? bucket : undefined
}

/** Pošle jednu časť inštalátora do streamu: najprv R2 binding
 *  (ak je a časť v ňom je), inak verejná URL Supabase bucketu
 *  bez kľúča. Fallback na verejný bucket kryje obdobie, keď R2
 *  binding už existuje, ale časti ešte nie sú prenesené všetky;
 *  výsledok aj tak overí SHA-256 z manifestu v programe. */
async function streamPart(
  controller: ReadableStreamDefaultController<Uint8Array>,
  part: string,
): Promise<void> {
  const bucket = spravaR2()
  if (bucket) {
    const obj = await bucket.get(part).catch(() => null)
    if (obj?.body) {
      const reader = obj.body.getReader()
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) controller.enqueue(value)
      }
      return
    }
    if (obj?.arrayBuffer) {
      controller.enqueue(new Uint8Array(await obj.arrayBuffer()))
      return
    }
  }
  const r = await fetch(publicPartUrl(part))
  if (!r.ok || !r.body) throw new Error('cast instalatora nedostupna: ' + r.status)
  const reader = r.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) controller.enqueue(value)
  }
}

function downloadResponse(
  name: string,
  parts: string[],
  size: number,
  cors: Record<string, string>,
): Response {
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (const part of parts) await streamPart(controller, part)
        controller.close()
      } catch (e) {
        controller.error(e)
      }
    },
  })
  return new Response(stream, {
    headers: {
      ...cors,
      'Content-Type': 'application/octet-stream',
      ...(size ? { 'Content-Length': String(size) } : {}),
      'Content-Disposition': 'attachment; filename="' + name + '"',
      'Cache-Control': 'no-store',
    },
  })
}

const SPRAVA_DOWNLOADS: Record<string, { parts: string[]; size: number }> = {
  'Blizko-Sprava-2.1.0-Setup.exe': {
    size: 84202332,
    parts: [
      '2.1.0/setup-01.bin',
      '2.1.0/setup-02.bin',
      '2.1.0/setup-03.bin',
      '2.1.0/setup-04.bin',
      '2.1.0/setup-05.bin',
      '2.1.0/setup-06.bin',
      '2.1.0/setup-07.bin',
      '2.1.0/setup-08.bin',
    ],
  },
}

export function handleSpravaDownload(req: Request, cors: Record<string, string>): Response | null {
  const path = new URL(req.url).pathname
  const marker = '/sprava/'
  const at = path.lastIndexOf(marker)
  if (at < 0) return null
  const name = decodeURIComponent(path.slice(at + marker.length))
  const download = SPRAVA_DOWNLOADS[name]
  if (!download) return null
  return downloadResponse(name, download.parts, download.size, cors)
}

/* ===== Všeobecná verzia + nahrávanie častí (28. 12. 2026) =====
   Nová verzia programu už nepotrebuje úpravu servera: časti sa nahrajú
   cez POST .../game-api/sprava-upload/<verzia>/setup-NN.bin s hlavičkou
   x-sprava-token (v kóde je len SHA-256 hash tokenu) a sťahovanie
   Blizko-Sprava-<verzia>-Setup.exe ich poskladá zo zoznamu v buckete.
   Program si výsledok vždy overí SHA-256 z manifestu, takže ani
   vymenené časti sa nikdy nenainštalujú. */

const UPLOAD_TOKEN_SHA256 = '7505abe4e27a96312b0c0cd2c049efe30c65beb68c8f1ece1311adbe79418faa'

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

export async function handleSpravaUpload(req: Request, cors: Record<string, string>): Promise<Response | null> {
  const path = new URL(req.url).pathname
  const marker = '/sprava-upload/'
  const at = path.lastIndexOf(marker)
  if (at < 0) return null
  const ciel = decodeURIComponent(path.slice(at + marker.length))
  if (!/^\d+\.\d+\.\d+\/setup-\d{2}\.bin$/.test(ciel)) {
    return Response.json({ error: 'neplatna cesta' }, { status: 400, headers: cors })
  }
  const token = req.headers.get('x-sprava-token') ?? ''
  if ((await sha256Hex(token)) !== UPLOAD_TOKEN_SHA256) {
    return Response.json({ error: 'nespravny token' }, { status: 401, headers: cors })
  }
  const body = await req.arrayBuffer()
  if (!body.byteLength || body.byteLength > 20 * 1024 * 1024) {
    return Response.json({ error: 'neplatna velkost casti' }, { status: 400, headers: cors })
  }
  const key = resolveServiceKey()
  const r = await fetch(envGet('SUPABASE_URL') + '/storage/v1/object/' + BUCKET + '/' + ciel, {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: 'Bearer ' + key,
      'Content-Type': 'application/octet-stream',
      'x-upsert': 'true',
    },
    body,
  })
  if (!r.ok) {
    return Response.json({ error: 'nahratie zlyhalo: ' + r.status }, { status: 502, headers: cors })
  }
  return Response.json({ ok: true, path: ciel, size: body.byteLength }, { headers: cors })
}

/** Časti verzie z R2 bindingu (ak je a časti v ňom sú). */
async function listPartsR2(
  verzia: string,
): Promise<{ parts: string[]; size: number } | null> {
  const bucket = spravaR2()
  if (!bucket?.list) return null
  const listed = await bucket.list({ prefix: verzia + '/', limit: 100 }).catch(() => null)
  const objects = (listed?.objects ?? [])
    .filter((o) => new RegExp('^' + verzia.replace(/\./g, '\\.') + '/setup-\\d{2}\\.bin$').test(o.key))
    .sort((a, b) => a.key.localeCompare(b.key))
  if (!objects.length) return null
  return {
    parts: objects.map((o) => o.key),
    size: objects.reduce((s, o) => s + Number(o.size ?? 0), 0),
  }
}

/** Časti verzie cez Supabase Storage list API — pôvodná cesta,
 *  potrebuje SUPABASE_URL + service kľúč (na Cloudflare nie sú). */
async function listPartsSupabase(
  verzia: string,
): Promise<{ parts: string[]; size: number } | null> {
  const supabaseUrl = envGet('SUPABASE_URL').replace(/\/+$/, '')
  const key = resolveServiceKey()
  if (!supabaseUrl || !key) return null
  const list = await fetch(supabaseUrl + '/storage/v1/object/list/' + BUCKET, {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: verzia + '/', limit: 100 }),
  }).catch(() => null)
  if (!list?.ok) return null
  const objekty = await list.json().catch(() => [])
  const casti = (Array.isArray(objekty) ? objekty : [])
    .filter((o: any) => /^setup-\d{2}\.bin$/.test(String(o?.name ?? '')))
    .sort((a: any, b: any) => String(a.name).localeCompare(String(b.name)))
  if (!casti.length) return null
  return {
    parts: casti.map((o: any) => verzia + '/' + String(o.name)),
    size: casti.reduce((s: number, o: any) => s + Number(o?.metadata?.size ?? 0), 0),
  }
}

/** Časti verzie bez kľúča: názvy sú predvídateľné
 *  (<verzia>/setup-01.bin, 02, …), takže sa verejný bucket
 *  (resp. R2 head) opýta po poradí a skončí pri prvej chýbajúcej
 *  časti. Toto je cesta pre Cloudflare bez SUPABASE_URL aj bez
 *  service kľúča. Strop 99 častí drží tvar názvu setup-NN. */
async function probePartsPublic(
  verzia: string,
): Promise<{ parts: string[]; size: number } | null> {
  const bucket = spravaR2()
  const parts: string[] = []
  let size = 0
  let sizeKnown = true
  for (let i = 1; i <= 99; i++) {
    const part = verzia + '/setup-' + String(i).padStart(2, '0') + '.bin'
    let partSize: number | null = null
    if (bucket?.head) {
      const head = await bucket.head(part).catch(() => null)
      if (head) partSize = Number(head.size ?? 0)
    }
    if (partSize === null) {
      // Range na 1 bajt namiesto HEAD: verejné Storage URL ho
      // podporujú a z Content-Range je aj celková veľkosť časti.
      const r = await fetch(publicPartUrl(part), {
        headers: { Range: 'bytes=0-0' },
      }).catch(() => null)
      if (!r?.ok) break
      const range = r.headers.get('content-range') ?? ''
      const total = Number(range.split('/')[1] ?? 0)
      partSize = total || Number(r.headers.get('content-length') ?? 0)
      await r.body?.cancel().catch(() => {})
    }
    parts.push(part)
    if (partSize > 0) size += partSize
    else sizeKnown = false
  }
  // Neúplná veľkosť by poslala zlý Content-Length a program by
  // súbor orezal — radšej bez hlavičky (SHA-256 aj tak rozhoduje).
  return parts.length ? { parts, size: sizeKnown ? size : 0 } : null
}

/* Sťahovanie ľubovoľnej verzie: časti nájde pod <verzia>/ —
   najprv R2 binding, potom Supabase list (ak je prostredie),
   nakoniec bezkľúčové sondovanie verejného bucketu. Samotné
   časti vždy streamuje streamPart (R2 prednostne). */
export async function handleSpravaDownloadVseobecne(
  req: Request,
  cors: Record<string, string>,
): Promise<Response | null> {
  const path = new URL(req.url).pathname
  const marker = '/sprava/'
  const at = path.lastIndexOf(marker)
  if (at < 0) return null
  const name = decodeURIComponent(path.slice(at + marker.length))
  const m = name.match(/^Blizko-Sprava-(\d+\.\d+\.\d+)-Setup\.exe$/)
  if (!m) return null
  const verzia = m[1]
  const found =
    (await listPartsR2(verzia)) ??
    (await listPartsSupabase(verzia)) ??
    (await probePartsPublic(verzia))
  if (!found) return null
  return downloadResponse(name, found.parts, found.size, cors)
}
