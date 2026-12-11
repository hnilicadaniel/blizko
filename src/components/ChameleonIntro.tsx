import { useEffect, useRef, type CSSProperties } from 'react'

/** Intro Chameleóna v3 — Daniel schválil video 11. 12. 2026 („super toto
 *  je lepšie daj to tam"): chameleón na konári mení farbu, mucha sa vznáša
 *  pri ňufáku, lesklý jazyk ju prilepí a vtiahne do úst. ~5,3 s, ťuknutím
 *  sa preskočí. Muchu a jazyk riadi JS animácia z preview. */
export function ChameleonIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const t = setTimeout(onDone, 5300)
    return () => clearTimeout(t)
  }, [onDone])
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const q = (id: string) => root.querySelector<SVGElement>('#' + id)
    const fly = q('fly'), flyBody = q('flyBody')
    const tg = q('tongueGroup'), bulb = q('tongueBulb')
    const paths = ['tongueShadow', 'tongueOutline', 'tongueCore', 'tongueShine'].map(q)
    const mouth = q('mouthOpen'), spark = q('sparkles')
    if (!fly || !flyBody || !tg || !bulb || !mouth || !spark) return
    const M = { x: 322, y: 200 } // ústa
    const H = { x: 362, y: 176 } // mucha tesne pri ňufáku
    const clamp = (v: number) => Math.max(0, Math.min(1, v))
    const easeOut = (v: number) => 1 - Math.pow(1 - v, 3)
    const easeIn = (v: number) => v * v * v
    const lerp = (a: number, b: number, v: number) => a + (b - a) * v
    function flyPos(t: number) {
      if (t < 0.9) return null
      if (t < 2.35) {
        const v = easeOut(clamp((t - 0.9) / 1.45))
        return {
          x: lerp(452, H.x, v) + Math.sin(v * 9) * 14 * (1 - v),
          y: lerp(64, H.y, v) + Math.sin(v * 13) * 10 * (1 - v) - Math.sin(v * Math.PI) * 26,
          rot: lerp(24, -8, v), s: lerp(0.8, 1, v), op: clamp((t - 0.9) / 0.25),
        }
      }
      if (t < 2.62) {
        const w = t - 2.35
        return { x: H.x + Math.sin(w * 22) * 2.2, y: H.y + Math.sin(w * 17) * 2.6, rot: -8 + Math.sin(w * 20) * 5, s: 1, op: 1 }
      }
      return null
    }
    function tongueTip(t: number) {
      if (t < 2.62 || t > 3.46) return null
      if (t < 2.84) {
        const v = easeOut(clamp((t - 2.62) / 0.22))
        return { x: lerp(M.x, H.x, v), y: lerp(M.y, H.y, v) - Math.sin(v * Math.PI) * 7, ext: v, stick: 0, retract: 0 }
      }
      if (t < 3.02) return { x: H.x, y: H.y, ext: 1, stick: clamp((t - 2.84) / 0.1), retract: 0 }
      const v = easeIn(clamp((t - 3.02) / 0.4))
      return { x: lerp(H.x, M.x, v), y: lerp(H.y, M.y, v) - Math.sin(v * Math.PI) * 5, ext: 1 - v, stick: 1, retract: v }
    }
    let raf = 0
    const t0 = performance.now()
    const frame = (now: number) => {
      const t = (now - t0) / 1000
      const fp = flyPos(t), tip = tongueTip(t)
      if (fp) {
        fly.style.opacity = String(fp.op)
        flyBody.setAttribute('transform', `translate(${fp.x} ${fp.y}) rotate(${fp.rot}) scale(${1.55 * fp.s})`)
      }
      if (tip) {
        tg.style.opacity = '1'
        mouth.style.opacity = String(Math.min(1, tip.ext * 2))
        const cx = (M.x + tip.x) / 2, cy = (M.y + tip.y) / 2 + 6 * tip.ext
        const d = `M${M.x} ${M.y} Q${cx} ${cy} ${tip.x} ${tip.y}`
        paths.forEach((p) => p?.setAttribute('d', d))
        const bs = 0.55 + 0.55 * tip.ext + tip.stick * 0.18
        bulb.setAttribute('transform', `translate(${tip.x} ${tip.y}) scale(${bs})`)
        if (t >= 2.84) {
          fly.classList.add('caught')
          fly.style.opacity = '1'
          const shrink = 1 - tip.retract * 0.75
          flyBody.setAttribute('transform', `translate(${tip.x + 6} ${tip.y - 4}) rotate(${-8 - tip.retract * 24}) scale(${1.55 * shrink})`)
          spark.style.opacity = t < 3.6 ? String(Math.sin(clamp((t - 2.84) / 0.76) * Math.PI) * 0.95) : '0'
        }
      } else {
        tg.style.opacity = '0'; mouth.style.opacity = '0'; spark.style.opacity = '0'
        if (t > 3.46) fly.style.opacity = '0'
      }
      if (t < 5.4) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return (
    <div ref={rootRef} className="cham-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}>
      <div className="c-stage">
<div className="rays"></div>
    <svg className="leaf leaf-a" viewBox="0 0 200 160"><path d="M100 0 C150 40 160 110 100 160 C40 110 50 40 100 0Z"/></svg>
    <svg className="leaf light leaf-b" viewBox="0 0 200 160"><path d="M100 0 C150 40 160 110 100 160 C40 110 50 40 100 0Z"/></svg>
    <svg className="leaf leaf-c" viewBox="0 0 200 160"><path d="M100 0 C150 40 160 110 100 160 C40 110 50 40 100 0Z"/></svg>
    <svg className="leaf light leaf-d" viewBox="0 0 200 160"><path d="M100 0 C150 40 160 110 100 160 C40 110 50 40 100 0Z"/></svg>
    <div className="spores">{Array.from({length:22},(_,i)=>{const z=4+(i*7)%9;return <span key={i} style={{left:`${(i*43+7)%100}%`,bottom:60+(i*37)%180,width:z,height:z,animationDelay:`${(i%8)*0.32}s`,'--d':`${((i*29)%71)-35}px`} as CSSProperties} />})}</div>
    <div className="c-scene">
    <svg id="chamSvg" viewBox="0 0 390 430" aria-hidden="true">
      <defs>
        <linearGradient id="branchG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a16207"/><stop offset=".55" stopColor="#713f12"/><stop offset="1" stopColor="#422006"/>
        </linearGradient>
        <radialGradient id="eyeG" cx=".38" cy=".34" r=".85">
          <stop offset="0" stopColor="#fff"/><stop offset=".75" stopColor="#fef9c3"/><stop offset="1" stopColor="#fde68a"/>
        </radialGradient>
      <linearGradient id="tongueG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f472b6"/><stop offset=".6" stopColor="#ec4899"/><stop offset="1" stopColor="#f9a8d4"/>
        </linearGradient>
        <radialGradient id="bulbG" cx=".35" cy=".3" r=".9">
          <stop offset="0" stopColor="#fbcfe8"/><stop offset=".55" stopColor="#f472b6"/><stop offset="1" stopColor="#db2777"/>
        </radialGradient>
      </defs>
      
      <path d="M-10 356 C 110 330, 260 336, 400 306 L400 336 C 260 368, 110 364, -10 388 Z" fill="url(#branchG)"/>
      <path d="M30 352 C 140 334, 270 336, 380 314" stroke="#ca8a04" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".65"/>
      <path d="M318 330 q34 -30 62 -26 q-14 34 -62 26z" fill="#16a34a"/>
      <path d="M52 350 q-30 -26 -54 -20 q16 30 54 20z" fill="#15803d"/>
      <g id="chamHero"><g id="chamBody">
        
        <path className="stripe-fill" d="M96 300 C 48 306, 22 282, 30 254 C 37 230, 66 224, 80 240 C 92 254, 84 274, 68 274 C 56 274, 50 262, 58 254" fill="none" strokeWidth="21" strokeLinecap="round" stroke="#15803d" style={{stroke:'currentColor',color:'#15803d'}}/>
        <path d="M96 300 C 48 306, 22 282, 30 254 C 37 230, 66 224, 80 240 C 92 254, 84 274, 68 274 C 56 274, 50 262, 58 254" fill="none" stroke="#22c55e" strokeWidth="15" strokeLinecap="round" className="tail-stroke"/>
        
        <path className="stripe-fill" d="M128 292 C 116 318, 118 338, 132 352 L150 344 C 140 330, 142 312, 152 300 Z"/>
        <path d="M126 352 q16 12 34 4 M132 358 q14 8 28 0" stroke="#14532d" strokeWidth="7" fill="none" strokeLinecap="round"/>
        
        <path className="body-fill" d="M84 302 C 74 226, 118 158, 188 146 C 246 136, 292 158, 306 196 C 316 224, 306 252, 284 268 C 236 302, 150 320, 108 314 C 92 312, 86 310, 84 302 Z"/>
        <path className="belly-fill" d="M112 300 C 150 268, 232 262, 282 268 C 240 300, 156 316, 118 310 C 108 308, 106 306, 112 300 Z" opacity=".9"/>
        
        <path className="stripe-fill" d="M140 162 C 132 204, 132 252, 144 296 L168 292 C 158 248, 158 202, 166 158 Z" opacity=".75"/>
        <path className="stripe-fill" d="M198 148 C 192 196, 194 250, 206 292 L230 284 C 220 240, 220 194, 226 150 Z" opacity=".75"/>
        <circle className="belly-fill" cx="182" cy="210" r="13" opacity=".8"/>
        <circle className="belly-fill" cx="248" cy="196" r="10" opacity=".8"/>
        <circle className="belly-fill" cx="120" cy="238" r="9" opacity=".8"/>
        
        <path className="stripe-fill" d="M112 196 l-16 -22 26 8 M140 166 l-10 -27 24 14 M176 150 l-4 -29 20 18 M214 144 l2 -29 16 22 M248 150 l9 -27 12 25"/>
        
        <path className="body-fill" d="M238 208 C 232 158, 254 112, 288 104 C 316 98, 336 122, 334 152 C 333 172, 326 190, 314 202 L300 216 C 286 228, 262 230, 250 222 C 242 217, 239 214, 238 208 Z"/>
        <path className="stripe-fill" d="M252 140 C 262 112, 288 98, 308 108 C 292 112, 276 126, 268 148 Z" opacity=".85"/>
        <path className="belly-fill" d="M262 222 C 282 214, 302 206, 314 198 C 308 220, 288 232, 268 230 Z"/>
        <ellipse id="throat" className="belly-fill" cx="272" cy="226" rx="20" ry="13"/>
        
        <path d="M272 204 C 292 200, 308 198, 322 200" stroke="#14532d" strokeWidth="5" fill="none" strokeLinecap="round"/>
        <circle cx="322" cy="200" r="4" fill="#14532d"/>
        <circle cx="316" cy="182" r="3.4" fill="#14532d"/>
        
        <circle className="stripe-fill" cx="272" cy="158" r="31"/>
        <circle cx="272" cy="158" r="24" fill="url(#eyeG)"/>
        <g id="pupil"><circle cx="278" cy="152" r="10.5" fill="#1c1917"/><circle cx="282" cy="148" r="3.6" fill="#fff"/></g>
        <path id="eyelid" className="body-fill" d="M241 158 a31 31 0 0 1 62 0 Z"/>
        
        <path className="stripe-fill" d="M238 282 C 232 310, 236 332, 252 346 L270 336 C 258 322, 258 302, 266 288 Z"/>
        <path d="M246 346 q18 12 36 2 M254 354 q14 8 28 -2" stroke="#14532d" strokeWidth="7" fill="none" strokeLinecap="round"/>
        
        <ellipse id="mouthOpen" cx="318" cy="202" rx="10" ry="7" fill="#7f1d3a" transform="rotate(-8 318 202)"/>
        
        <g id="tongueGroup">
          <path id="tongueShadow" d="M322 200 Q340 196 358 184" stroke="rgba(5,46,22,.28)" strokeWidth="22" fill="none" strokeLinecap="round" transform="translate(2,5)"/>
          <path id="tongueOutline" d="M322 200 Q340 196 358 184" stroke="#be185d" strokeWidth="20" fill="none" strokeLinecap="round"/>
          <path id="tongueCore" d="M322 200 Q340 196 358 184" stroke="url(#tongueG)" strokeWidth="15.5" fill="none" strokeLinecap="round"/>
          <path id="tongueShine" d="M322 200 Q340 196 358 184" stroke="rgba(255,255,255,.75)" strokeWidth="5" fill="none" strokeLinecap="round" transform="translate(-2,-4.5)"/>
          <g id="tongueBulb">
            <ellipse cx="0" cy="0" rx="16" ry="13.5" fill="url(#bulbG)"/>
            <ellipse cx="-4" cy="-4" rx="5" ry="3.4" fill="rgba(255,255,255,.85)"/>
          </g>
        </g>
      </g></g>
      
      <g id="fly">
        <g id="flyBody" transform="translate(362,176) scale(1.55)">
          <ellipse className="wing" cx="-9" cy="-13" rx="15" ry="7" fill="rgba(255,255,255,.82)" transform="rotate(-28)"/>
          <ellipse className="wing" cx="10" cy="-13" rx="15" ry="7" fill="rgba(255,255,255,.65)" transform="rotate(28)"/>
          <ellipse cx="0" cy="0" rx="14" ry="10" fill="#44403c"/>
          <path d="M-6 -9 q3 9 0 18 M3 -10 q3 10 0 20" stroke="#a8a29e" strokeWidth="3" fill="none"/>
          <circle cx="13" cy="-3" r="7" fill="#292524"/>
          <circle cx="15" cy="-5" r="3.4" fill="#dc2626"/>
          <path d="M-6 9 l-7 9 M2 10 l-2 11 M9 8 l5 9" stroke="#292524" strokeWidth="2.6" strokeLinecap="round"/>
        </g>
      </g>
      <g id="sparkles" fill="#fef08a">
        <path d="M348 150 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/>
        <path d="M374 196 l2.4 6.4 6.4 2.4 -6.4 2.4 -2.4 6.4 -2.4 -6.4 -6.4 -2.4 6.4 -2.4z"/>
        <circle cx="338" cy="176" r="3.2"/><circle cx="366" cy="158" r="2.6"/>
      </g>
    </svg>
    </div>
    <h2 className="c-title">Chameleón</h2>
    <p className="c-sub">Niekto medzi vami blafuje…</p>
    <div className="c-sweep"></div><div className="c-vignette"></div>
    <p className="c-skip">Ťukni pre preskočenie</p>
      </div>
    </div>
  )
}
