// Zdieľanie výsledku hry po skončení (dávka 3, 18. 12. 2026):
// obrázok s poradím (canvas) + text. Keď prehliadač nevie zdieľať
// súbory, obrázok sa stiahne a text sa skopíruje do schránky.

export interface ShareResultOpts {
  /** Nadpis obrázka aj zdieľania, napr. „👉 Kto z nás?“. */
  title: string
  /** Podnadpis, napr. „Vyhráva Zz Alfa!“. */
  subtitle: string
  /** Riadky poradia, napr. „🥇 Zz Alfa — 12 b“. */
  lines: string[]
  bg: [string, string]
  fileName: string
}

/** Textová podoba výsledku (do správy / schránky). */
export function buildShareText(opts: ShareResultOpts): string {
  return [
    `${opts.title} — výsledky`,
    opts.subtitle,
    ...opts.lines,
    'Hrajte aj vy: https://blizko.win/',
  ]
    .filter(Boolean)
    .join('\n')
}

async function renderResultImage(opts: ShareResultOpts): Promise<Blob | null> {
  const canvas = document.createElement('canvas')
  canvas.width = 800
  canvas.height = 1000
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const grad = ctx.createLinearGradient(0, 0, 0, 1000)
  grad.addColorStop(0, opts.bg[0])
  grad.addColorStop(1, opts.bg[1])
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 800, 1000)
  // Jemné bodky na pozadí, nech obrázok nie je prázdny.
  ctx.fillStyle = 'rgba(255,255,255,0.14)'
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % 800
    const y = (i * 271) % 1000
    ctx.beginPath()
    ctx.arc(x, y, 5 + (i % 4) * 3, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  const fit = (text: string, weight: number, size: number, maxWidth: number) => {
    let px = size
    ctx.font = `${weight} ${px}px system-ui, sans-serif`
    while (ctx.measureText(text).width > maxWidth && px > 18) {
      px -= 2
      ctx.font = `${weight} ${px}px system-ui, sans-serif`
    }
  }
  fit(opts.title, 900, 62, 720)
  ctx.fillText(opts.title, 400, 140)
  fit(opts.subtitle, 700, 38, 720)
  ctx.fillText(opts.subtitle, 400, 215)
  opts.lines.slice(0, 12).forEach((line, i) => {
    fit(line, 600, 34, 720)
    ctx.fillText(line, 400, 325 + i * 54)
  })
  ctx.font = '700 32px system-ui, sans-serif'
  ctx.fillText('?BLIZKO! · blizko.win', 400, 930)
  return new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
}

/**
 * Zdieľa výsledok: obrázok + text cez systémové zdieľanie; bez neho
 * stiahne obrázok a skopíruje text. Vráti, čo sa podarilo, aby UI
 * vedelo ukázať potvrdenie.
 */
export async function shareGameResult(
  opts: ShareResultOpts,
): Promise<'shared' | 'downloaded' | 'copied' | 'failed'> {
  const text = buildShareText(opts)
  try {
    const blob = await renderResultImage(opts)
    if (blob) {
      const file = new File([blob], opts.fileName, { type: 'image/png' })
      if (
        typeof navigator.share === 'function' &&
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({ files: [file], title: `${opts.title} — výsledky`, text })
        return 'shared'
      }
      if (typeof navigator.share === 'function') {
        // Zdieľanie bez súborov — aspoň text s poradím a odkazom.
        await navigator.share({ title: `${opts.title} — výsledky`, text })
        return 'shared'
      }
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = opts.fileName
      a.click()
      URL.revokeObjectURL(url)
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        /* obrázok je stiahnutý, text je len doplnok */
      }
      return 'downloaded'
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') return 'failed'
    /* pokračuje textová cesta */
  }
  try {
    if (typeof navigator.share === 'function') {
      await navigator.share({ title: `${opts.title} — výsledky`, text })
      return 'shared'
    }
    await navigator.clipboard.writeText(text)
    return 'copied'
  } catch {
    return 'failed'
  }
}
