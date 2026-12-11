import { useEffect } from 'react'

/** Intro Krčmového kvízu v2 — Daniel schválil video 11. 12. 2026:
 *  prázdny krígeľ sa načapuje, priblíži sa k divákovi, penový prechod
 *  a múdra sova s krígľom + nadpis. ~7 s, názov drží ~2,8 s,
 *  ťuknutím sa preskočí. */
export function KvizIntro({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 7200)
    return () => clearTimeout(t)
  }, [onDone])
  return (
    <div className="kviz-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}>
      <div className="k-stage">
<div className="lamp" style={{left: '16%', height: 74}}><i></i></div>
    <div className="lamp" style={{left: '82%', height: 104}}><i></i></div>
    <div className="bottles" style={{left: 18, top: 196}}><i></i><i style={{height: 58}}></i><i></i></div>
    <div className="bottles" style={{right: 18, top: 226}}><i style={{height: 58}}></i><i></i></div>
    <div className="shelf" style={{top: 272}}></div>
    <div className="shelf" style={{top: 302}}></div>
    <div className="k-bokeh">{Array.from({length:18},(_,i)=>{const z=26+(i*23)%74;return <span key={i} style={{left:`${(i*53+3)%96}%`,top:`${(i*67)%88}%`,width:z,height:z,animationDelay:`${(i%6)*0.3}s`}} />})}</div>
    <div className="scene">
      
      <div id="mugWrap">
      <svg viewBox="0 0 250 330" width="250" height="330" aria-hidden="true">
        <defs>
          <linearGradient id="beerG" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbbf24"/><stop offset=".55" stopColor="#f59e0b"/><stop offset="1" stopColor="#b45309"/>
          </linearGradient>
          <clipPath id="mugClip"><path d="M42 58 L58 292 Q60 312 82 312 L168 312 Q190 312 192 292 L208 58 Z"/></clipPath>
        </defs>
        <path id="stream" d="M116 -240 L134 -240 L130 74 Q125 84 120 74 Z" fill="#fbbf24" opacity=".95"/>
        <path d="M196 108 C 246 104, 252 176, 204 196" fill="none" stroke="rgba(255,255,255,.75)" strokeWidth="17"/>
        <path d="M196 108 C 246 104, 252 176, 204 196" fill="none" stroke="rgba(180,83,9,.35)" strokeWidth="7"/>
        <g clipPath="url(#mugClip)">
          <rect x="30" y="40" width="190" height="286" fill="rgba(255,255,255,.14)"/>
          <g id="beerLevel">
            <rect x="30" y="66" width="190" height="260" fill="url(#beerG)"/>
            <g fill="rgba(255,255,255,.8)">
              <circle className="bubble" cx="76" cy="300" r="5"/>
              <circle className="bubble" cx="104" cy="308" r="3.6" style={{animationDelay: '.35s'}}/>
              <circle className="bubble" cx="132" cy="296" r="6" style={{animationDelay: '.7s'}}/>
              <circle className="bubble" cx="158" cy="306" r="4" style={{animationDelay: '.18s'}}/>
              <circle className="bubble" cx="182" cy="298" r="5.4" style={{animationDelay: '.95s'}}/>
              <circle className="bubble" cx="90" cy="288" r="3" style={{animationDelay: '1.25s'}}/>
              <circle className="bubble" cx="146" cy="286" r="3.2" style={{animationDelay: '1.5s'}}/>
              <circle className="bubble" cx="170" cy="282" r="2.8" style={{animationDelay: '.55s'}}/>
            </g>
          </g>
          <rect x="58" y="70" width="17" height="228" rx="8" fill="rgba(255,255,255,.34)"/>
          <rect x="84" y="70" width="7" height="228" rx="3.5" fill="rgba(255,255,255,.22)"/>
        </g>
        <g id="foamTop" fill="#fff">
          <circle cx="58" cy="62" r="27"/><circle cx="92" cy="48" r="34"/><circle cx="128" cy="42" r="38"/>
          <circle cx="164" cy="48" r="33"/><circle cx="194" cy="62" r="25"/>
          <rect x="40" y="52" width="170" height="26" rx="13"/>
        </g>
        <g id="drips" fill="#fff">
          <path d="M66 76 q7 44 0 66 q-9 -22 0 -66z"/>
          <path d="M118 80 q8 58 0 88 q-10 -30 0 -88z"/>
          <path d="M176 76 q7 38 0 56 q-9 -18 0 -56z"/>
        </g>
        <path d="M42 58 L58 292 Q60 312 82 312 L168 312 Q190 312 192 292 L208 58" fill="none" stroke="rgba(255,255,255,.85)" strokeWidth="6"/>
        <ellipse cx="125" cy="58" rx="83" ry="11" fill="none" stroke="rgba(255,255,255,.9)" strokeWidth="5"/>
      </svg>
      </div>
      
      <div id="owlWrap"><div id="owlBody">
      <svg viewBox="0 0 330 400" width="330" height="400" aria-hidden="true">
        <defs>
          <radialGradient id="owlG" cx=".5" cy=".34" r=".85">
            <stop offset="0" stopColor="#b45309"/><stop offset=".6" stopColor="#92400e"/><stop offset="1" stopColor="#5b2a06"/>
          </radialGradient>
          <linearGradient id="beerG2" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fbbf24"/><stop offset="1" stopColor="#b45309"/>
          </linearGradient>
        </defs>
        <ellipse cx="165" cy="378" rx="104" ry="15" fill="rgba(0,0,0,.4)"/>
        
        <path d="M128 340 l14 34 16 -26 14 28 14 -30 16 24 12 -32" fill="#5b2a06"/>
        <path d="M128 362 q-8 12 -20 12 M140 364 q-2 12 -12 16 M196 362 q8 12 20 12 M184 364 q2 12 12 16" stroke="#f59e0b" strokeWidth="7" fill="none" strokeLinecap="round"/>
        
        <path d="M165 58 C 96 58, 58 122, 62 206 C 66 292, 108 356, 165 356 C 222 356, 264 292, 268 206 C 272 122, 234 58, 165 58 Z" fill="url(#owlG)"/>
        <ellipse cx="165" cy="262" rx="66" ry="82" fill="#fde68a"/>
        <path d="M126 226 q13 12 26 0 M152 226 q13 12 26 0 M178 226 q13 12 26 0 M139 258 q13 12 26 0 M165 258 q13 12 26 0 M152 290 q13 12 26 0" stroke="#d97706" strokeWidth="5" fill="none" strokeLinecap="round" opacity=".75"/>
        
        <path d="M92 84 L76 26 L126 58 Z" fill="#92400e"/>
        <path d="M238 84 L254 26 L204 58 Z" fill="#92400e"/>
        <path d="M96 72 L88 42 L114 58 Z" fill="#f59e0b"/>
        <path d="M234 72 L242 42 L216 58 Z" fill="#f59e0b"/>
        
        <circle cx="124" cy="140" r="47" fill="#fef3c7"/>
        <circle cx="206" cy="140" r="47" fill="#fef3c7"/>
        <circle cx="124" cy="142" r="21" fill="#fff"/>
        <circle cx="206" cy="142" r="21" fill="#fff"/>
        <circle cx="128" cy="144" r="10.5" fill="#1c1917"/>
        <circle cx="202" cy="144" r="10.5" fill="#1c1917"/>
        <circle cx="132" cy="140" r="3.6" fill="#fff"/>
        <circle cx="206" cy="140" r="3.6" fill="#fff"/>
        <g id="owlLids" fill="#92400e"><circle cx="124" cy="140" r="47"/><circle cx="206" cy="140" r="47"/></g>
        
        <circle cx="124" cy="140" r="52" fill="none" stroke="#292524" strokeWidth="7"/>
        <circle cx="206" cy="140" r="52" fill="none" stroke="#292524" strokeWidth="7"/>
        <path d="M176 132 q-11 -8 -22 0" stroke="#292524" strokeWidth="7" fill="none" strokeLinecap="round"/>
        
        <path d="M165 168 L148 188 Q165 204 182 188 Z" fill="#f59e0b"/>
        <circle cx="96" cy="196" r="13" fill="#fda4af" opacity=".75"/>
        <circle cx="234" cy="196" r="13" fill="#fda4af" opacity=".75"/>
        
        <path d="M70 196 C 34 224, 30 282, 58 318 C 76 288, 82 240, 84 208 Z" fill="#78350f"/>
        
        <g id="owlWingR">
          <path d="M258 196 C 298 216, 310 262, 292 300 C 272 272, 256 236, 250 208 Z" fill="#78350f"/>
          <g transform="translate(238,238)">
            <path d="M52 22 C 84 20, 88 62, 56 74" fill="none" stroke="rgba(255,255,255,.85)" strokeWidth="10"/>
            <path d="M4 8 L12 104 Q13 116 26 116 L44 116 Q57 116 58 104 L66 8 Z" fill="url(#beerG2)"/>
            <rect x="14" y="20" width="8" height="84" rx="4" fill="rgba(255,255,255,.4)"/>
            <g fill="#fff"><circle cx="12" cy="10" r="13"/><circle cx="32" cy="2" r="16"/><circle cx="52" cy="10" r="12"/><rect x="2" y="4" width="66" height="14" rx="7"/></g>
            <path d="M22 18 q5 26 0 40 q-7 -14 0 -40z" fill="#fff"/>
            <path d="M4 8 L12 104 Q13 116 26 116 L44 116 Q57 116 58 104 L66 8" fill="none" stroke="rgba(255,255,255,.9)" strokeWidth="4"/>
          </g>
        </g>
      </svg>
      </div></div>
      <div id="foamWipe"></div>
    </div>
    <h2 className="k-title">Krčmový kvíz</h2>
    <p className="k-sub">Na zdravie a veľa šťastia!</p>
    <div className="k-sweep"></div><div className="k-vignette"></div>
    <p className="k-skip">Ťukni pre preskočenie</p>
      </div>
    </div>
  )
}
