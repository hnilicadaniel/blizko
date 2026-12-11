// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro v3 (Daniel schválil video 11. 12. 2026) — portované z preview,
 *  CSS zapuzdrené pod .hs-intro, názov drží 2+ s, ťuknutím sa preskočí. */
const CSS = `.hs-intro .stage{position:relative;width:390px;height:844px;overflow:hidden;
 background:radial-gradient(120% 70% at 50% 28%,#3d9bf0 0%,#1663c7 48%,#0b2a5e 100%);
 animation:hs-zoomout .55s ease-in 6.25s both}@keyframes hs-zoomout{to{transform:scale(1.14);opacity:0}}.hs-intro .rays{position:absolute;left:50%;top:320px;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.10) 0 7deg,transparent 7deg 16deg);
 -webkit-mask-image:radial-gradient(circle,#000 0 34%,transparent 62%);mask-image:radial-gradient(circle,#000 0 34%,transparent 62%);
 animation:hs-spin 26s linear infinite,hs-fadein 1s ease both}@keyframes hs-spin{to{transform:rotate(360deg)}}@keyframes hs-fadein{from{opacity:0}}.hs-intro .glow{position:absolute;left:50%;top:320px;width:430px;height:430px;margin:-215px 0 0 -215px;border-radius:50%;
 background:radial-gradient(circle,rgba(190,230,255,.55),rgba(90,170,255,.22) 45%,transparent 70%);
 animation:hs-pulse 2.2s ease-in-out infinite}@keyframes hs-pulse{0%,100%{transform:scale(.92);opacity:.75}50%{transform:scale(1.06);opacity:1}}.hs-intro .star{position:absolute;color:#ffe98a;text-shadow:0 0 10px #ffd94d;animation:hs-tw 1.6s ease-in-out infinite}@keyframes hs-tw{0%,100%{opacity:.25;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(20deg)}}.hs-intro .qmark{position:absolute;font-weight:900;color:rgba(255,255,255,.85);text-shadow:0 4px 14px rgba(0,40,110,.5);opacity:0;animation:hs-qfloat 3.2s ease-in-out infinite}@keyframes hs-qfloat{0%{opacity:0;transform:translateY(26px) rotate(-10deg) scale(.7)}25%{opacity:1}70%{opacity:1}100%{opacity:0;transform:translateY(-46px) rotate(12deg) scale(1.1)}}/* ---- mascot: speech bubble character ---- */
.hs-intro .mascotwrap{position:absolute;left:50%;top:196px;width:280px;margin-left:-140px;z-index:5;
 animation:hs-dropin .95s cubic-bezier(.28,1.4,.4,1) .15s both}@keyframes hs-dropin{0%{transform:translateY(-430px) scale(.7)}62%{transform:translateY(16px) scale(1.06,.88)}80%{transform:translateY(-12px) scale(.96,1.05)}100%{transform:translateY(0) scale(1)}}.hs-intro .mascot{animation:hs-breathe 2.4s ease-in-out 1.15s infinite;transform-origin:50% 88%}@keyframes hs-breathe{0%,100%{transform:scale(1,1)}30%{transform:scale(1.03,.97)}55%{transform:scale(.99,1.025)}}.hs-intro .jump{animation:hs-hop .7s cubic-bezier(.3,1.5,.4,1) 3.05s both}@keyframes hs-hop{0%{transform:translateY(0)}40%{transform:translateY(-36px) rotate(-2deg)}70%{transform:translateY(4px) scale(1.05,.92)}100%{transform:translateY(0)}}.hs-intro .shadow{position:absolute;left:50%;top:466px;width:200px;height:30px;margin-left:-100px;border-radius:50%;
 background:radial-gradient(ellipse,rgba(0,20,70,.45),transparent 70%);z-index:4;animation:hs-sh 2.4s ease-in-out 1.15s infinite}@keyframes hs-sh{0%,100%{transform:scale(1);opacity:.9}30%{transform:scale(1.08);opacity:1}55%{transform:scale(.94);opacity:.8}}.hs-intro .eyes{animation:hs-look 3.6s ease-in-out 1.2s both}@keyframes hs-look{0%,16%{transform:translate(0,0)}26%,42%{transform:translate(-8px,-3px)}52%,68%{transform:translate(8px,-3px)}80%,100%{transform:translate(0,0)}}.hs-intro .armL{transform-origin:92% 14%;animation:hs-wave 1s ease-in-out 3.05s 3}.hs-intro .armR{transform-origin:8% 14%;animation:hs-wave2 1s ease-in-out 3.05s 3}@keyframes hs-wave{0%,100%{transform:rotate(0)}50%{transform:rotate(-28deg)}}@keyframes hs-wave2{0%,100%{transform:rotate(0)}50%{transform:rotate(28deg)}}.hs-intro .browL{animation:hs-brow 3.6s ease-in-out 1.2s both}@keyframes hs-brow{0%,20%{transform:translateY(0)}30%,70%{transform:translateY(-5px) rotate(-4deg)}85%,100%{transform:translateY(0)}}/* ---- answer bubbles ---- */
.hs-intro .answer{position:absolute;z-index:6;font-weight:900;font-size:30px;padding:12px 26px;border-radius:999px;
 color:#fff;opacity:0;white-space:nowrap;box-shadow:0 10px 26px rgba(0,30,90,.5),inset 0 -5px 0 rgba(0,0,0,.18)}.hs-intro .answer::after{content:"";position:absolute;bottom:-12px;width:22px;height:22px;transform:rotate(45deg);border-radius:5px}.hs-intro .yes{left:22px;top:128px;background:linear-gradient(180deg,#4ade80,#16a34a)}.hs-intro .yes::after{left:38px;background:#16a34a}.hs-intro .no{right:22px;top:128px;background:linear-gradient(180deg,#f87171,#dc2626)}.hs-intro .no::after{right:38px;background:#dc2626}.hs-intro .pop{animation:hs-pop .62s cubic-bezier(.3,1.7,.4,1) both,hs-bob 2.6s ease-in-out infinite}@keyframes hs-pop{0%{opacity:0;transform:scale(.2) rotate(-9deg)}70%{opacity:1;transform:scale(1.16) rotate(2deg)}100%{opacity:1;transform:scale(1) rotate(0)}}@keyframes hs-bob{0%,100%{margin-top:0}50%{margin-top:-9px}}.hs-intro .guess{position:absolute;left:50%;top:96px;transform:translateX(-50%);z-index:7;background:#ffd94d;color:#7c4a00;
 font-weight:900;font-size:34px;padding:12px 32px;border-radius:999px;white-space:nowrap;opacity:0;
 box-shadow:0 12px 30px rgba(90,50,0,.5),inset 0 -5px 0 rgba(160,100,0,.35);
 animation:hs-guesspop .7s cubic-bezier(.3,1.8,.4,1) 3.05s both}@keyframes hs-guesspop{0%{opacity:0;transform:translateX(-50%) translateY(30px) scale(.3) rotate(-6deg)}
 65%{opacity:1;transform:translateX(-50%) translateY(-8px) scale(1.15) rotate(2deg)}
 100%{opacity:1;transform:translateX(-50%) translateY(0) scale(1) rotate(0)}}.hs-intro .spark{position:absolute;z-index:7;color:#ffe98a;text-shadow:0 0 12px #ffd94d;opacity:0;font-size:24px}@keyframes hs-sparkfly{0%{opacity:0;transform:translate(0,0) scale(.4) rotate(0)}25%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.25) rotate(160deg)}}/* ---- title ---- */
.hs-intro .title{position:absolute;left:0;right:0;top:566px;text-align:center;z-index:8}.hs-intro .title h1{font-size:60px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.05;
 text-shadow:0 4px 0 #1663c7,0 9px 0 rgba(8,40,110,.55),0 18px 34px rgba(0,0,0,.5)}.hs-intro .title h1 span{display:inline-block;opacity:0;animation:hs-letter .55s cubic-bezier(.3,1.8,.4,1) both}.hs-intro .title h1 .grn{color:#4ade80}.hs-intro .title h1 .yel{color:#ffd94d}.hs-intro .title h1 .pnk{color:#ff7ad9}@keyframes hs-letter{0%{opacity:0;transform:translateY(58px) scale(.4) rotate(-12deg)}70%{opacity:1;transform:translateY(-8px) scale(1.12) rotate(3deg)}100%{opacity:1;transform:translateY(0) scale(1) rotate(0)}}.hs-intro .sub{margin-top:14px;font-size:21px;font-weight:700;color:#d6ecff;opacity:0;animation:hs-subin .6s ease 4.95s both}@keyframes hs-subin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}.hs-intro .skip{position:absolute;left:0;right:0;bottom:26px;text-align:center;color:rgba(255,255,255,.55);font-size:13px;z-index:8;animation:hs-fadein 1s ease .8s both}
`
const HTML = `<div class="stage">
  <div class="rays"></div><div class="glow"></div>
  <span class="star" style="left:34px;top:80px;font-size:20px">✦</span>
  <span class="star" style="left:332px;top:64px;font-size:26px;animation-delay:.4s">✦</span>
  <span class="star" style="left:352px;top:486px;font-size:18px;animation-delay:.8s">✦</span>
  <span class="star" style="left:20px;top:510px;font-size:24px;animation-delay:.2s">✦</span>
  <span class="qmark" style="left:44px;top:250px;font-size:44px;animation-delay:.9s">?</span>
  <span class="qmark" style="right:40px;top:280px;font-size:56px;animation-delay:1.7s">?</span>
  <span class="qmark" style="left:66px;top:420px;font-size:34px;animation-delay:2.4s">?</span>
  <span class="qmark" style="right:62px;top:430px;font-size:38px;animation-delay:.3s">?</span>

  <div class="shadow"></div>

  <div class="answer yes pop" style="animation-delay:1.0s,1.65s">ÁNO?</div>
  <div class="answer no pop" style="animation-delay:1.75s,2.4s">NIE!</div>
  <div class="guess">PIVO!</div>

  <div class="mascotwrap"><div class="jump"><div class="mascot">
  <svg width="280" height="262" viewBox="0 0 280 262">
    <defs>
      <radialGradient id="hs-bb" cx="38%" cy="26%" r="90%">
        <stop offset="0%" stop-color="#ffffff"/><stop offset="55%" stop-color="#eaf6ff"/>
        <stop offset="100%" stop-color="#bcd9f7"/>
      </radialGradient>
      <linearGradient id="hs-armg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#7cc4ff"/><stop offset="100%" stop-color="#2f8fe8"/>
      </linearGradient>
    </defs>
    <!-- arms -->
    <g class="armL"><path d="M52 168 q-40 8 -48 -26 q-3 -14 10 -16 q12 -2 15 11 q6 20 31 17 z" fill="url(#hs-armg)" stroke="#1663c7" stroke-width="4" stroke-linejoin="round"/></g>
    <g class="armR"><path d="M228 168 q40 8 48 -26 q3 -14 -10 -16 q-12 -2 -15 11 q-6 20 -31 17 z" fill="url(#hs-armg)" stroke="#1663c7" stroke-width="4" stroke-linejoin="round"/></g>
    <!-- legs + feet -->
    <path d="M108 206 q-4 20 -6 32" stroke="#2f8fe8" stroke-width="15" stroke-linecap="round" fill="none"/>
    <path d="M172 206 q4 20 6 32" stroke="#2f8fe8" stroke-width="15" stroke-linecap="round" fill="none"/>
    <ellipse cx="100" cy="250" rx="30" ry="11" fill="#1663c7"/>
    <ellipse cx="180" cy="250" rx="30" ry="11" fill="#1663c7"/>
    <ellipse cx="100" cy="245" rx="30" ry="10" fill="#2f8fe8"/>
    <ellipse cx="180" cy="245" rx="30" ry="10" fill="#2f8fe8"/>
    <ellipse cx="88" cy="242" rx="10" ry="4" fill="#a8d8ff"/>
    <ellipse cx="168" cy="242" rx="10" ry="4" fill="#a8d8ff"/>
    <!-- bubble body -->
    <path d="M86 176 l-20 42 54 -24z" fill="url(#hs-bb)" stroke="#1663c7" stroke-width="5" stroke-linejoin="round"/>
    <ellipse cx="140" cy="104" rx="98" ry="86" fill="url(#hs-bb)" stroke="#1663c7" stroke-width="5"/>
    <ellipse cx="96" cy="58" rx="38" ry="19" fill="#fff" opacity=".8" transform="rotate(-22 96 58)"/>
    <!-- thinking dots -->
    <circle cx="102" cy="66" r="9" fill="#bcd9f7"/>
    <circle cx="140" cy="58" r="11" fill="#8fc6f5"/>
    <circle cx="178" cy="66" r="9" fill="#bcd9f7"/>
    <!-- brows -->
    <g class="browL"><path d="M88 104 q16 -10 32 -3" fill="none" stroke="#1663c7" stroke-width="7" stroke-linecap="round"/></g>
    <path d="M160 101 q16 -7 32 3" fill="none" stroke="#1663c7" stroke-width="7" stroke-linecap="round"/>
    <!-- eyes -->
    <g class="eyes">
      <ellipse cx="106" cy="128" rx="16" ry="19" fill="#fff" stroke="#d7e9fa" stroke-width="2"/>
      <ellipse cx="174" cy="128" rx="16" ry="19" fill="#fff" stroke="#d7e9fa" stroke-width="2"/>
      <circle cx="108" cy="133" r="8.5" fill="#123a6e"/><circle cx="176" cy="133" r="8.5" fill="#123a6e"/>
      <circle cx="111" cy="129" r="3.2" fill="#fff"/><circle cx="179" cy="129" r="3.2" fill="#fff"/>
    </g>
    <!-- open guessing mouth -->
    <ellipse cx="140" cy="168" rx="17" ry="20" fill="#7c2d4e"/>
    <ellipse cx="140" cy="180" rx="11" ry="7" fill="#ff8fb8"/>
    <ellipse cx="80" cy="160" rx="15" ry="9" fill="#ffb3d1" opacity=".85"/>
    <ellipse cx="200" cy="160" rx="15" ry="9" fill="#ffb3d1" opacity=".85"/>
  </svg>
  </div></div></div>

  <span class="spark" style="left:192px;top:330px;--dx:80px;--dy:-100px;animation:hs-sparkfly .9s ease-out 3.05s both">✦</span>
  <span class="spark" style="left:192px;top:330px;--dx:-90px;--dy:-80px;animation:hs-sparkfly .9s ease-out 3.1s both">✦</span>
  <span class="spark" style="left:192px;top:330px;--dx:100px;--dy:20px;animation:hs-sparkfly .9s ease-out 3.15s both">✦</span>
  <span class="spark" style="left:192px;top:330px;--dx:-105px;--dy:30px;animation:hs-sparkfly .9s ease-out 3.2s both">✦</span>
  <span class="spark" style="left:192px;top:330px;--dx:6px;--dy:-130px;animation:hs-sparkfly .9s ease-out 3.25s both">✦</span>

  <div class="title">
    <h1><span class="grn" style="animation-delay:3.95s">H</span><span style="animation-delay:4.03s">á</span><span class="yel" style="animation-delay:4.11s">d</span><span style="animation-delay:4.19s">a</span><span class="pnk" style="animation-delay:4.27s">j</span><span style="animation-delay:4.35s">&nbsp;</span><span class="yel" style="animation-delay:4.43s">s</span><span style="animation-delay:4.51s">l</span><span class="grn" style="animation-delay:4.59s">o</span><span style="animation-delay:4.67s">v</span><span class="pnk" style="animation-delay:4.75s">o</span></h1>
    <div class="sub">Pýtaj sa — áno, či nie?</div>
  </div>
  <div class="skip">Ťukni pre preskočenie</div>
</div>`

export function HadajSlovoIntro({ onDone }: { onDone: () => void }) {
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
    <div ref={rootRef} className="hs-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#0b2a5e' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
