// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro v3 (Daniel schválil video 11. 12. 2026) — portované z preview,
 *  CSS zapuzdrené pod .np-intro, názov drží 2+ s, ťuknutím sa preskočí. */
const CSS = `.np-intro .stage{position:relative;width:390px;height:844px;overflow:hidden;
 background:radial-gradient(120% 70% at 50% 28%,#f0564a 0%,#c2261c 48%,#3d0605 100%);
 animation:np-zoomout .55s ease-in 6.25s both}@keyframes np-zoomout{to{transform:scale(1.14);opacity:0}}.np-intro .rays{position:absolute;left:50%;top:320px;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.09) 0 7deg,transparent 7deg 16deg);
 -webkit-mask-image:radial-gradient(circle,#000 0 34%,transparent 62%);mask-image:radial-gradient(circle,#000 0 34%,transparent 62%);
 animation:np-spin 26s linear infinite,np-fadein 1s ease both}@keyframes np-spin{to{transform:rotate(360deg)}}@keyframes np-fadein{from{opacity:0}}.np-intro .glow{position:absolute;left:50%;top:320px;width:430px;height:430px;margin:-215px 0 0 -215px;border-radius:50%;
 background:radial-gradient(circle,rgba(255,220,170,.5),rgba(255,140,90,.2) 45%,transparent 70%);
 animation:np-pulse 2.2s ease-in-out infinite}@keyframes np-pulse{0%,100%{transform:scale(.92);opacity:.75}50%{transform:scale(1.06);opacity:1}}.np-intro .star{position:absolute;color:#ffe98a;text-shadow:0 0 10px #ffd94d;animation:np-tw 1.6s ease-in-out infinite;z-index:2}@keyframes np-tw{0%,100%{opacity:.25;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(20deg)}}/* ---- warning tapes ---- */
.np-intro .tape{position:absolute;left:-60px;width:510px;height:44px;z-index:3;overflow:hidden;
 background:repeating-linear-gradient(-45deg,#ffd94d 0 34px,#1c1c22 34px 68px);
 box-shadow:0 8px 22px rgba(50,0,0,.5);opacity:0}.np-intro .tape.top{top:52px;transform:rotate(-4deg);animation:np-tapein .7s cubic-bezier(.3,1.5,.4,1) .35s both}.np-intro .tape.bottom{top:724px;transform:rotate(3deg);animation:np-tapein2 .7s cubic-bezier(.3,1.5,.4,1) .5s both}@keyframes np-tapein{0%{opacity:0;transform:translateX(-340px) rotate(-4deg)}100%{opacity:1;transform:translateX(0) rotate(-4deg)}}@keyframes np-tapein2{0%{opacity:0;transform:translateX(340px) rotate(3deg)}100%{opacity:1;transform:translateX(0) rotate(3deg)}}.np-intro .tape span{position:absolute;left:0;right:0;top:7px;text-align:center;font-weight:900;font-size:21px;letter-spacing:.34em;
 color:#fff;text-shadow:0 2px 0 #000,0 0 12px rgba(0,0,0,.8)}/* ---- lock mascot ---- */
.np-intro .lockwrap{position:absolute;left:50%;top:186px;width:268px;margin-left:-134px;z-index:5;
 animation:np-dropin .95s cubic-bezier(.28,1.4,.4,1) .15s both}@keyframes np-dropin{0%{transform:translateY(-440px) scale(.7)}62%{transform:translateY(16px) scale(1.06,.88)}80%{transform:translateY(-12px) scale(.96,1.05)}100%{transform:translateY(0) scale(1)}}.np-intro .lock{animation:np-breathe 2.4s ease-in-out 1.15s infinite;transform-origin:50% 90%}@keyframes np-breathe{0%,100%{transform:scale(1,1)}30%{transform:scale(1.03,.97)}55%{transform:scale(.99,1.025)}}.np-intro .shake{animation:np-shake .55s ease-in-out 2.55s both}@keyframes np-shake{0%,100%{transform:rotate(0)}18%{transform:rotate(-4deg)}38%{transform:rotate(4deg)}58%{transform:rotate(-3deg)}78%{transform:rotate(2deg)}}.np-intro .shadow{position:absolute;left:50%;top:478px;width:204px;height:30px;margin-left:-102px;border-radius:50%;
 background:radial-gradient(ellipse,rgba(40,0,0,.5),transparent 70%);z-index:4;animation:np-sh 2.4s ease-in-out 1.15s infinite}@keyframes np-sh{0%,100%{transform:scale(1);opacity:.9}30%{transform:scale(1.08);opacity:1}55%{transform:scale(.94);opacity:.8}}.np-intro .eyes{animation:np-look 3.6s ease-in-out 1.2s both}@keyframes np-look{0%,16%{transform:translate(0,0)}26%,42%{transform:translate(-8px,-2px)}52%,68%{transform:translate(8px,-2px)}80%,100%{transform:translate(0,0)}}.np-intro .shackle{transform-origin:24% 88%;animation:np-click 3.4s ease-in-out 1.3s both}@keyframes np-click{0%,70%{transform:rotate(0)}80%{transform:rotate(-7deg)}90%,100%{transform:rotate(0)}}.np-intro .armL{transform-origin:92% 14%;animation:np-shush 1.1s ease-in-out 2.5s 2}@keyframes np-shush{0%,100%{transform:rotate(0)}50%{transform:rotate(-24deg)}}/* ---- forbidden word cards ---- */
.np-intro .word{position:absolute;z-index:6;background:#fff;color:#3d0605;font-weight:900;font-size:24px;
 padding:11px 24px;border-radius:16px;box-shadow:0 10px 26px rgba(50,0,0,.5),inset 0 -4px 0 rgba(200,60,40,.2);
 opacity:0;white-space:nowrap}.np-intro .word::before,.np-intro .word::after{content:"";position:absolute;left:6px;right:6px;top:50%;height:6px;border-radius:3px;background:#e0261c;
 box-shadow:0 2px 6px rgba(120,0,0,.45);transform:scaleX(0)}.np-intro .word::before{transform-origin:left center;animation:np-cross .38s ease-out both;animation-delay:var(--d)}.np-intro .word::after{transform-origin:right center;animation:np-cross2 .38s ease-out both;animation-delay:calc(var(--d) + .15s)}@keyframes np-cross{from{transform:scaleX(0) rotate(-7deg)}to{transform:scaleX(1) rotate(-7deg)}}@keyframes np-cross2{from{transform:scaleX(0) rotate(7deg)}to{transform:scaleX(1) rotate(7deg)}}.np-intro .pop{animation:np-pop .62s cubic-bezier(.3,1.7,.4,1) both,np-bob 2.6s ease-in-out infinite}@keyframes np-pop{0%{opacity:0;transform:scale(.2) rotate(-9deg)}70%{opacity:1;transform:scale(1.16) rotate(2deg)}100%{opacity:1;transform:scale(1) rotate(0)}}@keyframes np-bob{0%,100%{margin-top:0}50%{margin-top:-9px}}.np-intro .shushbubble{position:absolute;left:50%;top:104px;transform:translateX(-50%);z-index:7;background:#1c1c22;color:#ffd94d;
 font-weight:900;font-size:30px;padding:11px 30px;border-radius:999px;white-space:nowrap;opacity:0;
 box-shadow:0 12px 30px rgba(0,0,0,.55),inset 0 -5px 0 rgba(255,217,77,.3);
 animation:np-guesspop .7s cubic-bezier(.3,1.8,.4,1) 3.15s both}@keyframes np-guesspop{0%{opacity:0;transform:translateX(-50%) translateY(30px) scale(.3) rotate(-6deg)}
 65%{opacity:1;transform:translateX(-50%) translateY(-8px) scale(1.15) rotate(2deg)}
 100%{opacity:1;transform:translateX(-50%) translateY(0) scale(1) rotate(0)}}.np-intro .spark{position:absolute;z-index:7;color:#ffe98a;text-shadow:0 0 12px #ffd94d;opacity:0;font-size:24px}@keyframes np-sparkfly{0%{opacity:0;transform:translate(0,0) scale(.4) rotate(0)}25%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.25) rotate(160deg)}}/* ---- title ---- */
.np-intro .title{position:absolute;left:0;right:0;top:566px;text-align:center;z-index:8}.np-intro .title h1{font-size:61px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.05;
 text-shadow:0 4px 0 #c2261c,0 9px 0 rgba(90,8,4,.55),0 18px 34px rgba(0,0,0,.5)}.np-intro .title h1 span{display:inline-block;opacity:0;animation:np-letter .55s cubic-bezier(.3,1.8,.4,1) both}.np-intro .title h1 .yel{color:#ffd94d}.np-intro .title h1 .pnk{color:#ff7ad9}@keyframes np-letter{0%{opacity:0;transform:translateY(58px) scale(.4) rotate(-12deg)}70%{opacity:1;transform:translateY(-8px) scale(1.12) rotate(3deg)}100%{opacity:1;transform:translateY(0) scale(1) rotate(0)}}.np-intro .sub{margin-top:14px;font-size:20px;font-weight:700;color:#ffd9d2;opacity:0;animation:np-subin .6s ease 4.95s both}@keyframes np-subin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}.np-intro .skip{position:absolute;left:0;right:0;bottom:22px;text-align:center;color:rgba(255,255,255,.6);font-size:13px;z-index:8;animation:np-fadein 1s ease .8s both}
`
const HTML = `<div class="stage">
  <div class="rays"></div><div class="glow"></div>
  <span class="star" style="left:30px;top:120px;font-size:20px">✦</span>
  <span class="star" style="left:336px;top:118px;font-size:26px;animation-delay:.4s">✦</span>
  <span class="star" style="left:352px;top:500px;font-size:18px;animation-delay:.8s">✦</span>
  <span class="star" style="left:18px;top:520px;font-size:24px;animation-delay:.2s">✦</span>
  <div class="tape top"><span>ZAKÁZANÉ · ZAKÁZANÉ</span></div>
  <div class="tape bottom"><span>ZAKÁZANÉ · ZAKÁZANÉ</span></div>

  <div class="shadow"></div>
  <div class="shushbubble">Pssst!</div>

  <div class="lockwrap"><div class="shake"><div class="lock">
  <svg width="268" height="288" viewBox="0 0 268 288">
    <defs>
      <linearGradient id="np-body" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ff8a7a"/><stop offset="45%" stop-color="#e83a2e"/><stop offset="100%" stop-color="#b01a12"/>
      </linearGradient>
      <linearGradient id="np-steel" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#e8edf5"/><stop offset="50%" stop-color="#9aa7ba"/><stop offset="100%" stop-color="#d5dce8"/>
      </linearGradient>
      <linearGradient id="np-armg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffb3a3"/><stop offset="100%" stop-color="#e85a4a"/>
      </linearGradient>
    </defs>
    <!-- arms -->
    <g class="armL"><path d="M44 206 q-40 8 -48 -26 q-3 -14 10 -16 q12 -2 15 11 q6 20 31 17 z" fill="url(#np-armg)" stroke="#8f130c" stroke-width="4" stroke-linejoin="round" transform="translate(14,0)"/></g>
    <path d="M224 206 q40 8 48 -26 q3 -14 -10 -16 q-12 -2 -15 11 q-6 20 -31 17 z" fill="url(#np-armg)" stroke="#8f130c" stroke-width="4" stroke-linejoin="round" transform="translate(-14,0)"/>
    <!-- legs + feet -->
    <path d="M104 250 q-4 18 -6 28" stroke="#c2261c" stroke-width="15" stroke-linecap="round" fill="none"/>
    <path d="M164 250 q4 18 6 28" stroke="#c2261c" stroke-width="15" stroke-linecap="round" fill="none"/>
    <ellipse cx="96" cy="284" rx="30" ry="10" fill="#1c1c22"/>
    <ellipse cx="172" cy="284" rx="30" ry="10" fill="#1c1c22"/>
    <ellipse cx="96" cy="280" rx="30" ry="9" fill="#33333d"/>
    <ellipse cx="172" cy="280" rx="30" ry="9" fill="#33333d"/>
    <ellipse cx="84" cy="277" rx="10" ry="3.6" fill="#ffd94d"/>
    <ellipse cx="160" cy="277" rx="10" ry="3.6" fill="#ffd94d"/>
    <!-- shackle -->
    <g class="shackle">
      <path d="M76 118 v-34 a58 52 0 0 1 116 0 v34" fill="none" stroke="url(#np-steel)" stroke-width="30" stroke-linecap="round"/>
      <path d="M76 118 v-34 a58 52 0 0 1 116 0 v34" fill="none" stroke="#5d6a7d" stroke-width="30" stroke-linecap="round" opacity=".25" transform="translate(0,4)"/>
      <ellipse cx="98" cy="46" rx="20" ry="9" fill="#fff" opacity=".75" transform="rotate(-28 98 46)"/>
    </g>
    <!-- body -->
    <rect x="44" y="110" width="180" height="148" rx="34" fill="url(#np-body)" stroke="#8f130c" stroke-width="5"/>
    <rect x="44" y="110" width="180" height="148" rx="34" fill="none" stroke="#ffb3a3" stroke-width="3" opacity=".55"/>
    <ellipse cx="96" cy="140" rx="42" ry="17" fill="#fff" opacity=".4" transform="rotate(-18 96 140)"/>
    <!-- rivets -->
    <circle cx="66" cy="132" r="6" fill="#ffd94d" stroke="#b8860b" stroke-width="2.4"/>
    <circle cx="202" cy="132" r="6" fill="#ffd94d" stroke="#b8860b" stroke-width="2.4"/>
    <circle cx="66" cy="236" r="6" fill="#ffd94d" stroke="#b8860b" stroke-width="2.4"/>
    <circle cx="202" cy="236" r="6" fill="#ffd94d" stroke="#b8860b" stroke-width="2.4"/>
    <!-- brows (stern) -->
    <path d="M82 158 l34 10" stroke="#5d0a06" stroke-width="8" stroke-linecap="round"/>
    <path d="M186 158 l-34 10" stroke="#5d0a06" stroke-width="8" stroke-linecap="round"/>
    <!-- eyes -->
    <g class="eyes">
      <ellipse cx="102" cy="186" rx="16" ry="19" fill="#fff"/>
      <ellipse cx="166" cy="186" rx="16" ry="19" fill="#fff"/>
      <circle cx="104" cy="191" r="8.5" fill="#2b0a08"/><circle cx="168" cy="191" r="8.5" fill="#2b0a08"/>
      <circle cx="107" cy="187" r="3.2" fill="#fff"/><circle cx="171" cy="187" r="3.2" fill="#fff"/>
    </g>
    <!-- keyhole mouth -->
    <circle cx="134" cy="224" r="11" fill="#5d0a06"/>
    <path d="M127 230 h14 l4 20 h-22z" fill="#5d0a06"/>
    <ellipse cx="74" cy="214" rx="14" ry="8" fill="#ff9d8a" opacity=".8"/>
    <ellipse cx="194" cy="214" rx="14" ry="8" fill="#ff9d8a" opacity=".8"/>
  </svg>
  </div></div></div>

  <div class="word pop" style="left:16px;top:216px;--d:1.75s;animation-delay:1.15s,1.8s">PIVO</div>
  <div class="word pop" style="right:12px;top:250px;--d:2.3s;animation-delay:1.7s,2.35s">KRČMA</div>
  <div class="word pop" style="left:26px;top:428px;--d:2.85s;animation-delay:2.25s,2.9s">PENIAZE</div>

  <span class="spark" style="left:194px;top:340px;--dx:82px;--dy:-100px;animation:np-sparkfly .9s ease-out 3.15s both">✦</span>
  <span class="spark" style="left:194px;top:340px;--dx:-92px;--dy:-80px;animation:np-sparkfly .9s ease-out 3.2s both">✦</span>
  <span class="spark" style="left:194px;top:340px;--dx:102px;--dy:22px;animation:np-sparkfly .9s ease-out 3.25s both">✦</span>
  <span class="spark" style="left:194px;top:340px;--dx:-106px;--dy:32px;animation:np-sparkfly .9s ease-out 3.3s both">✦</span>

  <div class="title">
    <h1><span class="yel" style="animation-delay:3.95s">N</span><span style="animation-delay:4.03s">e</span><span class="pnk" style="animation-delay:4.11s">p</span><span style="animation-delay:4.19s">r</span><span class="yel" style="animation-delay:4.27s">e</span><span style="animation-delay:4.35s">z</span><span class="pnk" style="animation-delay:4.43s">r</span><span style="animation-delay:4.51s">a</span><span class="yel" style="animation-delay:4.59s">ď</span><span class="pnk" style="animation-delay:4.67s">!</span></h1>
    <div class="sub">Ani muk o zakázaných slovách!</div>
  </div>
  <div class="skip">Ťukni pre preskočenie</div>
</div>`

export function NeprezradIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const t = setTimeout(onDone, 6900)
    return () => clearTimeout(t)
  }, [onDone])
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const scaleEl = root.querySelector('.intro-scale') as HTMLElement
    const fit = () => {
      const s = Math.max(window.innerWidth / 390, window.innerHeight / 844)
      scaleEl.style.transform = `translate(-50%,-50%) scale(${s})`
    }
    fit()
    window.addEventListener('resize', fit)
    let raf = 0

    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="np-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#3d0605' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
