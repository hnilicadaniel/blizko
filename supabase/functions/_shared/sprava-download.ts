// Sťahovanie inštalátora programu Správa ?BLIZKO! pre automatickú
// aktualizáciu (28. 12. 2026).
//
// Prečo takto: inštalátor má 84 MB. Cloudflare Pages berie súbor max
// 25 MiB a nahrávanie assetov do GitHub Release cez prehliadač zlyhalo,
// takže inštalátor je na blizko.win uložený rozdelený na base64 časti
// (public/sprava-2.1.0/setup-*.b64.txt, rovnaký vzor ako intrá hier)
// a táto funkcia ich pri sťahovaní poskladá späť do jedného .exe.
// Program si stiahnutý súbor pred spustením overí SHA-256 odtlačkom
// z manifestu https://blizko.win/sprava-version.json, takže poškodený
// alebo vymenený súbor sa nikdy nespustí.
//
// Nová verzia programu = nové časti do public/sprava-<verzia>/, úprava
// zoznamu nižšie a prepísanie manifestu.

const SPRAVA_DOWNLOADS: Record<string, { chunks: string[]; size: number }> = {
  'Blizko-Sprava-2.1.0-Setup.exe': {
    size: 84202332,
    chunks: [
      'https://blizko.win/sprava-2.1.0/setup-01.b64.txt',
      'https://blizko.win/sprava-2.1.0/setup-02.b64.txt',
      'https://blizko.win/sprava-2.1.0/setup-03.b64.txt',
      'https://blizko.win/sprava-2.1.0/setup-04.b64.txt',
      'https://blizko.win/sprava-2.1.0/setup-05.b64.txt',
      'https://blizko.win/sprava-2.1.0/setup-06.b64.txt',
      'https://blizko.win/sprava-2.1.0/setup-07.b64.txt',
    ],
  },
}

async function decodeBase64(text: string): Promise<Uint8Array> {
  // Data URL dekóduje runtime natívne a rýchlo; atob + slučka je záloha.
  try {
    const r = await fetch('data:application/octet-stream;base64,' + text)
    return new Uint8Array(await r.arrayBuffer())
  } catch {
    const bin = atob(text)
    const bytes = new Uint8Array(bin.length)
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
    return bytes
  }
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
        for (const chunkUrl of download.chunks) {
          const r = await fetch(chunkUrl)
          if (!r.ok) throw new Error('cast instalatora nedostupna: ' + r.status)
          controller.enqueue(await decodeBase64(await r.text()))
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
