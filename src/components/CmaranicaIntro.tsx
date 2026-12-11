import { useEffect, useRef } from 'react'

/** Intro Čmáranice v3 — Daniel schválil video 11. 12. 2026 („čmáranica
 *  je teraz super"): veľká ceruzka s očami kreslí dúhovú čiaru a hviezdu,
 *  názov drží 2+ s. ~7,1 s, ťuknutím sa preskočí. Pohyb riadi JS z preview. */
const SVG = `<svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="cm-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#042f2e"/><stop offset=".35" stop-color="#115e59"/>
          <stop offset=".65" stop-color="#0d9488"/><stop offset="1" stop-color="#2dd4bf"/>
        </linearGradient>
        <radialGradient id="cm-glow" cx=".5" cy=".42" r=".55">
          <stop offset="0" stop-color="#99f6e4" stop-opacity=".85"/>
          <stop offset=".5" stop-color="#5eead4" stop-opacity=".3"/>
          <stop offset="1" stop-color="#5eead4" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="cm-pencilBody" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#f59e0b"/><stop offset=".28" stop-color="#fbbf24"/>
          <stop offset=".55" stop-color="#fde68a"/><stop offset=".8" stop-color="#f59e0b"/>
          <stop offset="1" stop-color="#d97706"/>
        </linearGradient>
        <linearGradient id="cm-wood" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fcd9b8"/><stop offset=".5" stop-color="#fde8d7"/>
          <stop offset="1" stop-color="#eab68c"/>
        </linearGradient>
        <linearGradient id="cm-eraser" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#f472b6"/><stop offset=".5" stop-color="#fbcfe8"/>
          <stop offset="1" stop-color="#ec4899"/>
        </linearGradient>
        <filter id="cm-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="7"/>
        </filter>
      </defs>

      <rect width="390" height="844" fill="url(#cm-bg)"/>
      <rect width="390" height="844" fill="url(#cm-glow)"/>
      <g id="cm-doodles" opacity=".5"></g>
      <ellipse id="cm-shadow" cx="195" cy="560" rx="110" ry="20" fill="#042f2e" opacity=".35" filter="url(#cm-soft)"/>

      <!-- rainbow strokes drawn by the pencil -->
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path id="cm-stroke3" d="M38,512 C90,420 150,560 196,462 C232,386 176,340 150,392 C128,436 196,470 244,420 C292,370 320,440 352,398"
              stroke="#38bdf8" stroke-width="17" opacity=".85" transform="translate(0,13)"/>
        <path id="cm-stroke2" d="M38,512 C90,420 150,560 196,462 C232,386 176,340 150,392 C128,436 196,470 244,420 C292,370 320,440 352,398"
              stroke="#f472b6" stroke-width="17" opacity=".9" transform="translate(0,6.5)"/>
        <path id="cm-stroke1" d="M38,512 C90,420 150,560 196,462 C232,386 176,340 150,392 C128,436 196,470 244,420 C292,370 320,440 352,398"
              stroke="#facc15" stroke-width="17"/>
        <path id="cm-star" d="M195,196 L214,252 L273,254 L226,290 L242,347 L195,314 L148,347 L164,290 L117,254 L176,252 Z"
              stroke="#ffffff" stroke-width="13" opacity=".95"/>
      </g>
      <g id="cm-splashes"></g>

      <!-- THE PENCIL: tip at local (0,0), body extends up -->
      <g id="cm-pencil">
        <g id="cm-pencilInner">
          <!-- little arm behind -->
          <path d="M-34,-150 Q-72,-128 -66,-92" fill="none" stroke="#d97706" stroke-width="15" stroke-linecap="round"/>
          <circle cx="-66" cy="-90" r="12" fill="#fbbf24"/>
          <!-- eraser + ferrule -->
          <path d="M-36,-318 Q-36,-348 0,-348 Q36,-348 36,-318 L36,-292 L-36,-292 Z" fill="url(#cm-eraser)"/>
          <rect x="-38" y="-296" width="76" height="34" rx="8" fill="#94a3b8"/>
          <rect x="-38" y="-288" width="76" height="6" fill="#cbd5e1"/>
          <rect x="-38" y="-274" width="76" height="6" fill="#64748b" opacity=".6"/>
          <!-- body -->
          <path d="M-38,-262 L38,-262 L38,-104 Q20,-88 0,-88 Q-20,-88 -38,-104 Z" fill="url(#cm-pencilBody)"/>
          <rect x="-38" y="-262" width="14" height="160" fill="#b45309" opacity=".35"/>
          <rect x="24" y="-262" width="14" height="160" fill="#b45309" opacity=".35"/>
          <rect x="-9" y="-262" width="18" height="162" fill="#fff7ed" opacity=".45"/>
          <!-- wood cone + graphite tip -->
          <path d="M-38,-104 Q-20,-88 0,-88 Q20,-88 38,-104 L10,-16 Q0,-6 -10,-16 Z" fill="url(#cm-wood)"/>
          <path d="M-11,-34 L11,-34 L3.5,-4 Q0,2 -3.5,-4 Z" fill="#334155"/>
          <path d="M-4,-30 L1,-30 L0,-8 Z" fill="#94a3b8" opacity=".8"/>
          <!-- front arm waving -->
          <g id="cm-armFront">
            <path d="M36,-168 Q74,-186 76,-224" fill="none" stroke="#d97706" stroke-width="15" stroke-linecap="round"/>
            <circle cx="76" cy="-228" r="13" fill="#fbbf24"/>
          </g>
          <!-- face -->
          <g id="cm-eyes">
            <ellipse cx="-17" cy="-206" rx="13.5" ry="17" fill="#fff"/>
            <ellipse cx="17" cy="-206" rx="13.5" ry="17" fill="#fff"/>
            <g id="cm-pupils">
              <circle cx="-17" cy="-200" r="7" fill="#1e293b"/>
              <circle cx="17" cy="-200" r="7" fill="#1e293b"/>
              <circle cx="-19.5" cy="-203" r="2.6" fill="#fff"/>
              <circle cx="14.5" cy="-203" r="2.6" fill="#fff"/>
            </g>
            <path id="cm-lidL" d="M-31,-206 Q-17,-196 -3,-206" fill="none" stroke="#92400e" stroke-width="4.5" stroke-linecap="round" opacity="0"/>
            <path id="cm-lidR" d="M3,-206 Q17,-196 31,-206" fill="none" stroke="#92400e" stroke-width="4.5" stroke-linecap="round" opacity="0"/>
          </g>
          <path d="M-30,-232 Q-17,-240 -4,-233" fill="none" stroke="#92400e" stroke-width="5" stroke-linecap="round"/>
          <path d="M4,-233 Q17,-240 30,-232" fill="none" stroke="#92400e" stroke-width="5" stroke-linecap="round"/>
          <ellipse cx="-27" cy="-172" rx="10" ry="6.5" fill="#fb7185" opacity=".75"/>
          <ellipse cx="27" cy="-172" rx="10" ry="6.5" fill="#fb7185" opacity=".75"/>
          <path id="cm-mouth" d="M-13,-176 Q0,-162 13,-176 Q0,-170 -13,-176 Z" fill="#7c2d12"/>
          <path d="M-13,-176 Q0,-161 13,-176" fill="none" stroke="#7c2d12" stroke-width="5" stroke-linecap="round"/>
        </g>
      </g>
      <g id="cm-burst"></g>
    </svg>`

export function CmaranicaIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const t = setTimeout(onDone, 7100)
    return () => clearTimeout(t)
  }, [onDone])
  useEffect(() => {
    const rootEl = rootRef.current
    if (!rootEl) return
    const root: HTMLDivElement = rootEl
    const $ = (id: string) => root.querySelector('#cm-' + id) as unknown as SVGElement & {
      getTotalLength(): number
      getPointAtLength(n: number): { x: number; y: number }
    }
    const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
    const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a), 0, 1)
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
    const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
    const back = (t: number) => { const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2) }
    // background doodles
    ;(() => {
      const g = $('doodles'); const cols = ['#5eead4', '#f9a8d4', '#fde68a', '#7dd3fc', '#ffffff']
      let s = ''; let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
      for (let i = 0; i < 34; i++) {
        const x = 14 + rnd() * 362, y = 20 + rnd() * 800, r = 3 + rnd() * 7, c = cols[i % 5], o = 0.25 + rnd() * 0.5
        if (i % 3 === 0) s += `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" opacity="${o}"/>`
        else if (i % 3 === 1) s += `<path d="M${x - r},${y} L${x + r},${y} M${x},${y - r} L${x},${y + r}" stroke="${c}" stroke-width="3.4" stroke-linecap="round" opacity="${o}"/>`
        else s += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="3" opacity="${o}"/>`
      }
      g.innerHTML = s
    })()
    const letters = Array.from(root.querySelectorAll<HTMLElement>('.cm-title .ch'))
    const strokes = [$('stroke1'), $('stroke2'), $('stroke3')]
    const lens = strokes.map((p) => p.getTotalLength())
    strokes.forEach((p, i) => { p.style.strokeDasharray = String(lens[i]); p.style.strokeDashoffset = String(lens[i]) })
    const star = $('star'), starLen = star.getTotalLength()
    star.style.strokeDasharray = String(starLen); star.style.strokeDashoffset = String(starLen)
    const splashCols = ['#facc15', '#f472b6', '#38bdf8', '#a3e635', '#fb923c', '#e879f9']
    const splashes: { el: SVGCircleElement; at: number; r: number }[] = []
    ;(() => {
      const g = $('splashes'); let seed = 13; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
      for (let i = 0; i < 26; i++) {
        const at = 0.04 + rnd() * 0.92, pt = strokes[0].getPointAtLength(lens[0] * at)
        const x = pt.x + (rnd() - 0.5) * 74, y = pt.y + (rnd() - 0.5) * 74, r = 3 + rnd() * 8
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
        c.setAttribute('cx', String(x)); c.setAttribute('cy', String(y)); c.setAttribute('r', String(r))
        c.setAttribute('fill', splashCols[i % 6]); c.setAttribute('opacity', '0.9')
        g.appendChild(c); splashes.push({ el: c, at, r })
      }
    })()
    const burst: { el: SVGCircleElement; dx: number; dy: number; delay: number }[] = []
    ;(() => {
      const g = $('burst'); let seed = 29; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
      for (let i = 0; i < 30; i++) {
        const a = rnd() * Math.PI * 2, d = 70 + rnd() * 150
        const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
        c.setAttribute('r', String(3.5 + rnd() * 7)); c.setAttribute('fill', splashCols[i % 6])
        g.appendChild(c); burst.push({ el: c, dx: Math.cos(a) * d, dy: Math.sin(a) * d * 0.8, delay: rnd() * 0.12 })
      }
    })()
    const pencil = $('pencil'), inner = $('pencilInner'), arm = $('armFront'), pupils = $('pupils')
    const DUR = 7.1; let start: number | null = null; let raf = 0
    function frame(ts: number) {
      if (start === null) start = ts
      const t = (ts - start) / 1000
      let x = 0, y = 0, rot = 24, scale = 0.92, squash = 1
      const drop = seg(t, 0, 0.55), draw = seg(t, 0.62, 3.4), starDraw = seg(t, 3.5, 4.3), settle = seg(t, 4.3, 4.85)
      if (t < 0.62) {
        const p = strokes[0].getPointAtLength(0), e = easeOut(drop)
        x = p.x + 170 * (1 - e); y = p.y - 330 * (1 - e) + Math.sin(e * Math.PI) * -24
        rot = 44 - 20 * e; squash = 1 + Math.sin(e * Math.PI) * 0.1
        if (drop >= 1) squash = 1 - Math.sin(seg(t, 0.55, 0.62) * Math.PI) * 0.14
      } else if (t < 3.5) {
        const e = easeInOut(draw), pt = strokes[0].getPointAtLength(lens[0] * e)
        const pt2 = strokes[0].getPointAtLength(Math.min(lens[0], lens[0] * e + 2))
        x = pt.x; y = pt.y
        rot = 24 + clamp((pt2.x - pt.x) * 1.6, -16, 16) + Math.sin(t * 9) * 3
        squash = 1 + Math.sin(t * 11) * 0.035
      } else if (t < 4.3) {
        const e = easeInOut(starDraw), pt = star.getPointAtLength(starLen * e)
        const from = strokes[0].getPointAtLength(lens[0])
        const hop = seg(t, 3.5, 3.68)
        if (hop < 1) { const he = easeOut(hop); x = from.x + (pt.x - from.x) * he; y = from.y + (pt.y - from.y) * he - Math.sin(he * Math.PI) * 90; rot = 24 - 30 * he }
        else { x = pt.x; y = pt.y; rot = -6 + Math.sin(t * 10) * 5 }
        scale = 0.8
      } else {
        const e = back(settle), pt = star.getPointAtLength(starLen)
        x = pt.x + (238 - pt.x) * e; y = pt.y + (560 - pt.y) * e - Math.sin(clamp(settle, 0, 1) * Math.PI) * 60
        rot = -6 + 24 * e; scale = 0.8 + 0.12 * e
        squash = 1 + Math.sin(clamp(settle, 0, 1) * Math.PI) * 0.08
        if (t > 4.85) { y += Math.sin((t - 4.85) * 5) * 5; rot += Math.sin((t - 4.85) * 5) * 2.5 }
      }
      pencil.setAttribute('transform', `translate(${x},${y}) rotate(${rot}) scale(${scale})`)
      inner.setAttribute('transform', `scale(${2 - squash > 1.14 ? 1.14 : 2 - squash},${squash})`)
      const sh = $('shadow'); sh.setAttribute('cx', String(x)); sh.setAttribute('opacity', String(0.16 + 0.2 * clamp((y - 180) / 420, 0, 1)))
      sh.setAttribute('rx', String(70 + 60 * clamp((y - 180) / 420, 0, 1)))
      const wave = seg(t, 4.7, 5.0)
      arm.setAttribute('transform', `rotate(${wave * Math.sin((t - 4.7) * 10) * 22} 36 -168)`)
      const look = t < 4.3 ? 1 : 1 - seg(t, 4.3, 4.65)
      pupils.setAttribute('transform', `translate(${-3 * look},${4.5 * look})`)
      const blink = (t > 1.55 && t < 1.68) || (t > 2.75 && t < 2.88)
      const wink = t > 5.7 && t < 6.2
      $('lidL').setAttribute('opacity', blink ? '1' : '0')
      $('lidR').setAttribute('opacity', blink || wink ? '1' : '0')
      root.querySelectorAll('#cm-eyes ellipse').forEach((e, i) => {
        e.setAttribute('opacity', blink || (wink && i === 1) ? '0' : '1')
      })
      pupils.setAttribute('opacity', blink ? '0' : '1')
      const de = easeInOut(draw)
      strokes.forEach((p, i) => { p.style.strokeDashoffset = String(lens[i] * (1 - de)) })
      star.style.strokeDashoffset = String(starLen * (1 - easeInOut(starDraw)))
      splashes.forEach((s) => {
        const p = seg(de, s.at, s.at + 0.05)
        s.el.setAttribute('r', String(s.r * back(p))); s.el.setAttribute('opacity', String(0.9 * p))
      })
      burst.forEach((b) => {
        const p = seg(t, 4.45 + b.delay, 5.2 + b.delay), e = easeOut(p)
        b.el.setAttribute('cx', String(195 + b.dx * e)); b.el.setAttribute('cy', String(400 + b.dy * e + 40 * e * e))
        b.el.setAttribute('opacity', p > 0 ? String((1 - p) * 0.95) : '0')
      })
      letters.forEach((el, i) => {
        const p = seg(t, 3.65 + i * 0.07, 4.15 + i * 0.07), e = back(p)
        el.style.opacity = p > 0 ? '1' : '0'
        el.style.transform = `translateY(${(1 - e) * 64}px) scale(${0.4 + 0.6 * e}) rotate(${(1 - e) * (i % 2 ? 14 : -14)}deg)`
      })
      const subP = seg(t, 4.8, 5.15)
      const sub = root.querySelector<HTMLElement>('.cm-sub')!
      sub.style.opacity = String(subP)
      sub.style.transform = `translateY(${(1 - easeOut(subP)) * 16}px)`
      root.querySelector<HTMLElement>('.cm-skip')!.style.opacity = String(seg(t, 0.8, 1.3) * 0.85)
      const out = seg(t, 6.75, 7.1)
      root.style.opacity = String(1 - out)
      root.style.transform = `scale(${1 + out * 0.12})`
      if (t < DUR) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div ref={rootRef} className="cm-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}>
      <div className="cm-stage">
        <div className="cm-svg" dangerouslySetInnerHTML={{ __html: SVG }} />
        <div className="cm-title-wrap">
          <div className="cm-title">
            {'Čmáranica'.split('').map((ch, i) => (
              <span key={i} className="ch">{ch}</span>
            ))}
          </div>
          <div className="cm-sub">Ceruzku pripraviť, kreslí sa!</div>
        </div>
        <div className="cm-skip">Ťukni pre preskočenie</div>
      </div>
    </div>
  )
}
