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
import { envGet } from './env.ts'

// Inštalátory zatiaľ ostávajú v Supabase Storage aj po presune
// herného servera na Cloudflare (presun do R2 je ďalší krok).
const BUCKET = 'sprava'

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

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (const part of download.parts) {
          const r = await fetch(
            envGet('SUPABASE_URL') + '/storage/v1/object/public/' + BUCKET + '/' + part,
          )
          if (!r.ok || !r.body) throw new Error('cast instalatora nedostupna: ' + r.status)
          const reader = r.body.getReader()
          for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            if (value) controller.enqueue(value)
          }
        }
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
      'Content-Length': String(download.size),
      'Content-Disposition': 'attachment; filename="' + name + '"',
      'Cache-Control': 'no-store',
    },
  })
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

/* Sťahovanie ľubovoľnej verzie: časti nájde v buckete pod <verzia>/. */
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
  const key = resolveServiceKey()
  const list = await fetch(envGet('SUPABASE_URL') + '/storage/v1/object/list/' + BUCKET, {
    method: 'POST',
    headers: { apikey: key, Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prefix: verzia + '/', limit: 100 }),
  })
  if (!list.ok) return null
  const objekty = await list.json().catch(() => [])
  const casti = (Array.isArray(objekty) ? objekty : [])
    .filter((o: any) => /^setup-\d{2}\.bin$/.test(String(o?.name ?? '')))
    .sort((a: any, b: any) => String(a.name).localeCompare(String(b.name)))
  if (!casti.length) return null
  const size = casti.reduce((s: number, o: any) => s + Number(o?.metadata?.size ?? 0), 0)
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        for (const cast of casti) {
          const r = await fetch(
            envGet('SUPABASE_URL') + '/storage/v1/object/public/' + BUCKET + '/' + verzia + '/' + cast.name,
          )
          if (!r.ok || !r.body) throw new Error('cast instalatora nedostupna: ' + r.status)
          const reader = r.body.getReader()
          for (;;) {
            const { done, value } = await reader.read()
            if (done) break
            if (value) controller.enqueue(value)
          }
        }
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
