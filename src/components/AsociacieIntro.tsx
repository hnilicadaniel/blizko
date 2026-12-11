// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro v3 (Daniel schválil video 11. 12. 2026) — portované z preview,
 *  CSS zapuzdrené pod .as-intro, názov drží 2+ s, ťuknutím sa preskočí. */
const CSS = `.as-intro .stage{position:relative;width:390px;height:844px;overflow:hidden;
 background:radial-gradient(120% 70% at 50% 30%,#5b3df0 0%,#3a1f9e 45%,#1b0f3d 100%);
 animation:as-zoomout .55s ease-in 6.5s both}@keyframes as-zoomout{to{transform:scale(1.14);opacity:0}}.as-intro .rays{position:absolute;left:50%;top:330px;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.10) 0 7deg,transparent 7deg 16deg);
 -webkit-mask-image:radial-gradient(circle,#000 0 34%,transparent 62%);mask-image:radial-gradient(circle,#000 0 34%,transparent 62%);
 animation:as-spin 26s linear infinite,as-fadein 1s ease both}@keyframes as-spin{to{transform:rotate(360deg)}}@keyframes as-fadein{from{opacity:0}}.as-intro .glow{position:absolute;left:50%;top:330px;width:420px;height:420px;margin:-210px 0 0 -210px;border-radius:50%;
 background:radial-gradient(circle,rgba(255,190,255,.55),rgba(160,110,255,.22) 45%,transparent 70%);
 animation:as-pulse 2.2s ease-in-out infinite}@keyframes as-pulse{0%,100%{transform:scale(.92);opacity:.75}50%{transform:scale(1.06);opacity:1}}.as-intro .star{position:absolute;color:#ffe98a;text-shadow:0 0 10px #ffd94d;animation:as-tw 1.6s ease-in-out infinite}@keyframes as-tw{0%,100%{opacity:.25;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(20deg)}}.as-intro .doodle{position:absolute;border:3px solid rgba(255,255,255,.35);border-radius:50%;animation:as-floaty 3.4s ease-in-out infinite}@keyframes as-floaty{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}/* ---- brain ---- */
.as-intro .brainwrap{position:absolute;left:50%;top:196px;width:272px;margin-left:-136px;z-index:5;
 animation:as-dropin .95s cubic-bezier(.28,1.4,.4,1) .15s both}@keyframes as-dropin{0%{transform:translateY(-420px) scale(.7)}62%{transform:translateY(16px) scale(1.06,.88)}80%{transform:translateY(-12px) scale(.96,1.05)}100%{transform:translateY(0) scale(1)}}.as-intro .brain{animation:as-breathe 2.4s ease-in-out 1.15s infinite;transform-origin:50% 85%}@keyframes as-breathe{0%,100%{transform:scale(1,1)}30%{transform:scale(1.035,.965)}55%{transform:scale(.985,1.03)}}.as-intro .jump{animation:as-hop .7s cubic-bezier(.3,1.5,.4,1) 3.0s both}@keyframes as-hop{0%{transform:translateY(0)}40%{transform:translateY(-34px) rotate(-2deg)}70%{transform:translateY(4px) scale(1.05,.92)}100%{transform:translateY(0)}}.as-intro .shadow{position:absolute;left:50%;top:452px;width:190px;height:30px;margin-left:-95px;border-radius:50%;
 background:radial-gradient(ellipse,rgba(0,0,0,.42),transparent 70%);z-index:4;animation:as-sh 2.4s ease-in-out 1.15s infinite}@keyframes as-sh{0%,100%{transform:scale(1);opacity:.9}30%{transform:scale(1.08);opacity:1}55%{transform:scale(.94);opacity:.8}}.as-intro .eyes{animation:as-look 3.4s ease-in-out 1.2s both}@keyframes as-look{0%,18%{transform:translate(0,0)}28%,44%{transform:translate(-7px,-3px)}54%,70%{transform:translate(7px,-3px)}82%,100%{transform:translate(0,0)}}.as-intro .armL{transform-origin:88% 12%;animation:as-wave 1s ease-in-out 3.0s 3}.as-intro .armR{transform-origin:12% 12%;animation:as-wave2 1s ease-in-out 3.0s 3}@keyframes as-wave{0%,100%{transform:rotate(0)}50%{transform:rotate(-26deg)}}@keyframes as-wave2{0%,100%{transform:rotate(0)}50%{transform:rotate(26deg)}}.as-intro .bulb{position:absolute;left:50%;top:118px;margin-left:-27px;z-index:6;opacity:0;
 animation:as-bulbpop .8s cubic-bezier(.3,1.6,.4,1) 2.95s both}@keyframes as-bulbpop{0%{opacity:0;transform:translateY(26px) scale(.3) rotate(-14deg)}55%{opacity:1;transform:translateY(-8px) scale(1.18) rotate(6deg)}100%{opacity:1;transform:translateY(0) scale(1)}}/* ---- bubbles + links ---- */
.as-intro .links{position:absolute;inset:0;z-index:3}.as-intro .links path{fill:none;stroke:#ffd94d;stroke-width:4;stroke-linecap:round;stroke-dasharray:6 10;
 filter:drop-shadow(0 0 6px #ffb52e);opacity:0}.as-intro .bubble{position:absolute;z-index:6;background:#fff;color:#3a1f9e;font-weight:800;font-size:21px;
 padding:9px 17px;border-radius:999px;box-shadow:0 8px 22px rgba(10,0,60,.45),inset 0 -4px 0 rgba(120,80,255,.18);
 opacity:0;white-space:nowrap}.as-intro .bubble small{display:block;font-size:11px;font-weight:700;color:#9a7bff;letter-spacing:.12em;text-align:center}.as-intro .bubble::after{content:"";position:absolute;width:14px;height:14px;background:#fff;border-radius:50%}.as-intro .bubble::before{content:"";position:absolute;width:8px;height:8px;background:#fff;border-radius:50%}.as-intro .pop{animation:as-pop .62s cubic-bezier(.3,1.7,.4,1) both,as-bob 2.6s ease-in-out infinite}@keyframes as-pop{0%{opacity:0;transform:scale(.2) rotate(-8deg)}70%{opacity:1;transform:scale(1.14) rotate(2deg)}100%{opacity:1;transform:scale(1) rotate(0)}}@keyframes as-bob{0%,100%{margin-top:0}50%{margin-top:-9px}}.as-intro .spark{position:absolute;z-index:7;color:#ffe98a;text-shadow:0 0 12px #ffd94d;opacity:0;font-size:22px}@keyframes as-sparkfly{0%{opacity:0;transform:translate(0,0) scale(.4) rotate(0)}25%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.25) rotate(160deg)}}/* ---- title ---- */
.as-intro .title{position:absolute;left:0;right:0;top:566px;text-align:center;z-index:8}.as-intro .title h1{font-size:63px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1;
 text-shadow:0 4px 0 #7a3df0,0 9px 0 rgba(40,10,110,.55),0 18px 34px rgba(0,0,0,.5)}.as-intro .title h1 span{display:inline-block;opacity:0;animation:as-letter .55s cubic-bezier(.3,1.8,.4,1) both}.as-intro .title h1 .pink{color:#ff7ad9}.as-intro .title h1 .yel{color:#ffd94d}.as-intro .title h1 .cyn{color:#5fe3ff}@keyframes as-letter{0%{opacity:0;transform:translateY(58px) scale(.4) rotate(-12deg)}70%{opacity:1;transform:translateY(-8px) scale(1.12) rotate(3deg)}100%{opacity:1;transform:translateY(0) scale(1) rotate(0)}}.as-intro .sub{margin-top:14px;font-size:21px;font-weight:700;color:#e6dcff;opacity:0;animation:as-subin .6s ease 4.05s both}@keyframes as-subin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}.as-intro .skip{position:absolute;left:0;right:0;bottom:26px;text-align:center;color:rgba(255,255,255,.55);font-size:13px;z-index:8;animation:as-fadein 1s ease .8s both}
`
const HTML = `<div class="stage">
  <div class="rays"></div><div class="glow"></div>
  <span class="star" style="left:34px;top:90px;font-size:20px">✦</span>
  <span class="star" style="left:330px;top:70px;font-size:26px;animation-delay:.4s">✦</span>
  <span class="star" style="left:352px;top:470px;font-size:18px;animation-delay:.8s">✦</span>
  <span class="star" style="left:22px;top:500px;font-size:24px;animation-delay:.2s">✦</span>
  <span class="star" style="left:300px;top:150px;font-size:15px;animation-delay:1s">✦</span>
  <span class="star" style="left:60px;top:210px;font-size:15px;animation-delay:.6s">✦</span>
  <div class="doodle" style="left:26px;top:640px;width:34px;height:34px"></div>
  <div class="doodle" style="left:336px;top:660px;width:24px;height:24px;animation-delay:1s"></div>
  <div class="doodle" style="left:44px;top:150px;width:18px;height:18px;animation-delay:.5s"></div>

  <svg class="links" viewBox="0 0 390 844">
    <path id="as-l1" d="M150 300 Q105 250 82 208"/>
    <path id="as-l2" d="M240 300 Q292 252 312 210"/>
    <path id="as-l3" d="M128 368 Q80 380 58 402"/>
    <path id="as-l4" d="M262 368 Q312 382 334 404"/>
    <path id="as-l5" d="M168 428 Q140 478 118 508"/>
    <path id="as-l6" d="M226 428 Q254 478 276 508"/>
  </svg>

  <div class="shadow"></div>

  <div class="bulb">
    <svg width="54" height="66" viewBox="0 0 54 66">
      <circle cx="27" cy="26" r="24" fill="rgba(255,217,77,.35)"/>
      <path d="M27 6 a18 18 0 1 1 -9 32.6 c2.4 1.4 4 3.4 4 6.4 h10 c0-3 1.6-5 4-6.4 A18 18 0 0 0 27 6z" fill="#ffd94d" stroke="#e89b00" stroke-width="3"/>
      <path d="M20 30 q3.5-9 7 0 q3.5-9 7 0" fill="none" stroke="#fff3c4" stroke-width="3.4" stroke-linecap="round"/>
      <rect x="21" y="47" width="12" height="5" rx="2.4" fill="#8a93a6"/><rect x="22.5" y="53.5" width="9" height="5" rx="2.4" fill="#6b7280"/>
    </svg>
  </div>

  <div class="brainwrap"><div class="jump"><div class="brain">
  <svg width="272" height="252" viewBox="0 0 272 252">
    <defs>
      <radialGradient id="as-bg1" cx="38%" cy="28%" r="85%">
        <stop offset="0%" stop-color="#ffc2e8"/><stop offset="45%" stop-color="#ff8fd4"/>
        <stop offset="80%" stop-color="#e754b8"/><stop offset="100%" stop-color="#c93a9e"/>
      </radialGradient>
      <linearGradient id="as-armg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ff9ed9"/><stop offset="100%" stop-color="#d84aa9"/>
      </linearGradient>
    </defs>
    <!-- arms -->
    <g class="armL"><path d="M56 176 q-38 10 -46 -22 q-3 -13 9 -15 q11 -2 14 10 q6 18 29 15 z" fill="url(#as-armg)" stroke="#a82b80" stroke-width="4" stroke-linejoin="round"/></g>
    <g class="armR"><path d="M216 176 q38 10 46 -22 q3 -13 -9 -15 q-11 -2 -14 10 q-6 18 -29 15 z" fill="url(#as-armg)" stroke="#a82b80" stroke-width="4" stroke-linejoin="round"/></g>
    <!-- legs + feet -->
    <path d="M104 196 q-4 22 -6 34" stroke="#d84aa9" stroke-width="15" stroke-linecap="round" fill="none"/>
    <path d="M168 196 q4 22 6 34" stroke="#d84aa9" stroke-width="15" stroke-linecap="round" fill="none"/>
    <ellipse cx="96" cy="240" rx="29" ry="11" fill="#7a3df0"/>
    <ellipse cx="176" cy="240" rx="29" ry="11" fill="#7a3df0"/>
    <ellipse cx="96" cy="235" rx="29" ry="10" fill="#9a63ff"/>
    <ellipse cx="176" cy="235" rx="29" ry="10" fill="#9a63ff"/>
    <ellipse cx="84" cy="232" rx="10" ry="4" fill="#c4a6ff"/>
    <ellipse cx="164" cy="232" rx="10" ry="4" fill="#c4a6ff"/>
    <!-- brain body -->
    <path d="M136 22
      a44 40 0 0 1 40 20 a40 38 0 0 1 38 34 a38 36 0 0 1 12 46
      a40 38 0 0 1 -20 44 a42 40 0 0 1 -46 16 a44 40 0 0 1 -48 0
      a42 40 0 0 1 -46 -16 a40 38 0 0 1 -20 -44 a38 36 0 0 1 12 -46
      a40 38 0 0 1 38 -34 a44 40 0 0 1 40 -20 z"
      fill="url(#as-bg1)" stroke="#a82b80" stroke-width="5" stroke-linejoin="round"/>
    <!-- centre split -->
    <path d="M136 30 q-6 52 0 96 q5 40 -2 62" fill="none" stroke="#c93a9e" stroke-width="5" stroke-linecap="round" opacity=".65"/>
    <!-- gyri -->
    <g fill="none" stroke="#ffd3ee" stroke-width="6" stroke-linecap="round" opacity=".85">
      <path d="M66 78 q18 -16 34 -4 q-14 12 -6 24"/>
      <path d="M172 66 q20 -10 32 8 q-16 8 -12 22"/>
      <path d="M52 132 q16 -8 26 6 q-14 8 -8 20"/>
      <path d="M196 128 q18 -6 24 10 q-15 6 -10 18"/>
      <path d="M84 46 q12 -12 28 -6"/>
      <path d="M168 42 q14 -8 26 2"/>
    </g>
    <g fill="none" stroke="#d84aa9" stroke-width="4.5" stroke-linecap="round" opacity=".55">
      <path d="M70 104 q14 10 30 4"/><path d="M176 100 q16 8 28 -2"/>
      <path d="M62 166 q14 8 28 2"/><path d="M184 164 q14 8 26 0"/>
    </g>
    <!-- shine -->
    <ellipse cx="92" cy="62" rx="34" ry="18" fill="#fff" opacity=".38" transform="rotate(-24 92 62)"/>
    <!-- face -->
    <g class="eyes">
      <ellipse cx="104" cy="140" rx="15" ry="18" fill="#fff"/>
      <ellipse cx="168" cy="140" rx="15" ry="18" fill="#fff"/>
      <circle cx="106" cy="144" r="8" fill="#2b1454"/><circle cx="170" cy="144" r="8" fill="#2b1454"/>
      <circle cx="109" cy="140" r="3" fill="#fff"/><circle cx="173" cy="140" r="3" fill="#fff"/>
    </g>
    <path d="M116 172 q20 18 40 0 q-4 20 -20 20 q-16 0 -20 -20z" fill="#7c1d5e"/>
    <path d="M126 186 q10 7 20 0 q-3 8 -10 8 q-7 0 -10 -8z" fill="#ff8fb8"/>
    <ellipse cx="76" cy="168" rx="14" ry="9" fill="#ff6fae" opacity=".75"/>
    <ellipse cx="196" cy="168" rx="14" ry="9" fill="#ff6fae" opacity=".75"/>
  </svg>
  </div></div></div>

  <div class="bubble pop" style="left:18px;top:158px;animation-delay:1.05s,1.7s">pivo</div>
  <div class="bubble pop" style="right:14px;top:158px;animation-delay:1.25s,1.9s">more</div>
  <div class="bubble pop" style="left:8px;top:392px;animation-delay:1.5s,2.15s">slnko</div>
  <div class="bubble pop" style="right:6px;top:392px;animation-delay:1.7s,2.35s">hudba</div>
  <div class="bubble pop" style="left:36px;top:506px;animation-delay:1.95s,2.6s">láska</div>
  <div class="bubble pop" style="right:34px;top:506px;animation-delay:2.15s,2.8s">domov</div>

  <span class="spark" style="left:188px;top:300px;--dx:70px;--dy:-90px;animation:as-sparkfly .9s ease-out 2.95s both">✦</span>
  <span class="spark" style="left:188px;top:300px;--dx:-80px;--dy:-70px;animation:as-sparkfly .9s ease-out 3.0s both">✦</span>
  <span class="spark" style="left:188px;top:300px;--dx:90px;--dy:30px;animation:as-sparkfly .9s ease-out 3.05s both">✦</span>
  <span class="spark" style="left:188px;top:300px;--dx:-95px;--dy:40px;animation:as-sparkfly .9s ease-out 3.1s both">✦</span>
  <span class="spark" style="left:188px;top:300px;--dx:10px;--dy:-120px;animation:as-sparkfly .9s ease-out 3.15s both">✦</span>

  <div class="title">
    <h1><span class="pink" style="animation-delay:3.25s">A</span><span style="animation-delay:3.33s">s</span><span class="yel" style="animation-delay:3.41s">o</span><span style="animation-delay:3.49s">c</span><span class="cyn" style="animation-delay:3.57s">i</span><span style="animation-delay:3.65s">á</span><span class="pink" style="animation-delay:3.73s">c</span><span style="animation-delay:3.81s">i</span><span class="yel" style="animation-delay:3.89s">e</span></h1>
    <div class="sub">Čo ti prvé napadne?</div>
  </div>
  <div class="skip">Ťukni pre preskočenie</div>
</div>`

export function AsociacieIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const t = setTimeout(onDone, 7150)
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

// glowing links draw in sequence, then keep flowing
root.querySelectorAll('.links path').forEach((p,i)=>{
  const len=p.getTotalLength();
  p.style.strokeDasharray=len; p.style.strokeDashoffset=len;
  p.animate([{opacity:0,strokeDashoffset:len},{opacity:1,strokeDashoffset:0}],
    {duration:520,delay:1150+i*200,fill:'forwards',easing:'ease-out'})
   .finished.then(()=>{ p.style.strokeDasharray='6 10'; p.style.strokeDashoffset=0;
     p.animate([{strokeDashoffset:0},{strokeDashoffset:-64}],{duration:1400,iterations:Infinity,easing:'linear'}); });
});

    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="as-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#1b0f3d' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
