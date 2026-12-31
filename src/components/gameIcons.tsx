// Malé ikony/maskoti hier (dávka 4: vyčlenené z NewGames, aby domovská
// obrazovka nemusela ťahať celé panely hier pri štarte).
import { useEffect, useState } from 'react'

/** Zámok s očami (ND1 C). */
export function LockEyesSvg({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M38 52 V38 a22 22 0 0 1 44 0 v14" fill="none" stroke="#1f2937" strokeWidth="10" />
      <rect x="24" y="50" width="72" height="56" rx="12" fill="#dc2626" stroke="#7f1d1d" strokeWidth="4" />
      <path d="M24 66 h72 M24 90 h72" stroke="#111827" strokeWidth="7" opacity="0.55" />
      <circle cx="46" cy="76" r="8" fill="#fff" />
      <circle cx="74" cy="76" r="8" fill="#fff" />
      <circle cx="49" cy="76" r="3.6" fill="#111827" />
      <circle cx="77" cy="76" r="3.6" fill="#111827" />
      <circle cx="60" cy="95" r="5" fill="#111827" />
      <rect x="57.5" y="95" width="5" height="9" rx="2" fill="#111827" />
    </svg>
  )
}

/** Sova s okuliarmi a krígľom (KD1 A). */
export function OwlBeerSvg({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <ellipse cx="56" cy="64" rx="34" ry="40" fill="#92400e" />
      <ellipse cx="56" cy="76" rx="22" ry="26" fill="#fde68a" />
      <path d="M28 36 l10 10 M84 36 l-10 10" stroke="#92400e" strokeWidth="8" strokeLinecap="round" />
      <circle cx="42" cy="52" r="13" fill="#fff" />
      <circle cx="70" cy="52" r="13" fill="#fff" />
      <circle cx="42" cy="52" r="5" fill="#111827" />
      <circle cx="70" cy="52" r="5" fill="#111827" />
      <circle cx="42" cy="52" r="15" fill="none" stroke="#facc15" strokeWidth="3.5" />
      <circle cx="70" cy="52" r="15" fill="none" stroke="#facc15" strokeWidth="3.5" />
      <path d="M57 52 h-2 M27 50 l-8-4 M85 50 l8-4" stroke="#facc15" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M50 66 h12 l-6 8z" fill="#f59e0b" />
      <g>
        <rect x="88" y="70" width="20" height="28" rx="3" fill="#f59e0b" stroke="#92400e" strokeWidth="3" />
        <path d="M108 76 h6 a6 6 0 0 1 0 14 h-6" fill="none" stroke="#92400e" strokeWidth="4" />
        <circle cx="93" cy="68" r="6" fill="#fff7ed" />
        <circle cx="102" cy="66" r="7" fill="#fff7ed" />
        <circle cx="97" cy="71" r="5" fill="#fff7ed" />
      </g>
      <path d="M24 78 q-12 8 -6 20 M88 78 q6 4 8 10" stroke="#92400e" strokeWidth="8" fill="none" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Maskot Šarad (Daniel vybral variant A 31. 12. 2026: masky duo) —
 * poriadna 3D postavička ako ostatní maskoti, nie emotikonové SVG.
 * Obrázok je v public/maskoti/sarady-masky.b64.txt (base64 webp,
 * čisto vystrihnutý bez pozadia), statický.
 */
export function SaradyMascotImg({ size = 120 }: { size?: number }) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let alive = true
    fetch('/maskoti/sarady-masky.b64.txt')
      .then((r) => {
        if (!r.ok) throw new Error('sarady-masky')
        return r.text()
      })
      .then((t) => {
        if (alive) setUrl(`data:image/webp;base64,${t.replace(/\s/g, '')}`)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [])
  if (!url) return null
  return (
    <img
      className="mascot-img"
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{ height: size, width: 'auto' }}
    />
  )
}
