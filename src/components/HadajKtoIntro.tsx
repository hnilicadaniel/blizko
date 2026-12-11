// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro v3 (Daniel schválil video 11. 12. 2026) — portované z preview,
 *  CSS zapuzdrené pod .hk-intro, názov drží 2+ s, ťuknutím sa preskočí. */
const CSS = `.hk-intro .stage{position:relative;width:390px;height:844px;overflow:hidden;
 background:radial-gradient(120% 70% at 50% 28%,#e843a8 0%,#b01e7e 48%,#4a0e3a 100%);
 animation:hk-zoomout .55s ease-in 6.25s both}@keyframes hk-zoomout{to{transform:scale(1.14);opacity:0}}.hk-intro .rays{position:absolute;left:50%;top:315px;width:900px;height:900px;margin:-450px 0 0 -450px;border-radius:50%;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.10) 0 7deg,transparent 7deg 16deg);
 -webkit-mask-image:radial-gradient(circle,#000 0 34%,transparent 62%);mask-image:radial-gradient(circle,#000 0 34%,transparent 62%);
 animation:hk-spin 26s linear infinite,hk-fadein 1s ease both}@keyframes hk-spin{to{transform:rotate(360deg)}}@keyframes hk-fadein{from{opacity:0}}.hk-intro .glow{position:absolute;left:50%;top:315px;width:440px;height:440px;margin:-220px 0 0 -220px;border-radius:50%;
 background:radial-gradient(circle,rgba(255,200,240,.5),rgba(255,110,200,.2) 45%,transparent 70%);
 animation:hk-pulse 2.2s ease-in-out infinite}@keyframes hk-pulse{0%,100%{transform:scale(.92);opacity:.75}50%{transform:scale(1.06);opacity:1}}.hk-intro .star{position:absolute;color:#ffe98a;text-shadow:0 0 10px #ffd94d;animation:hk-tw 1.6s ease-in-out infinite;z-index:2}@keyframes hk-tw{0%,100%{opacity:.25;transform:scale(.7) rotate(0)}50%{opacity:1;transform:scale(1.15) rotate(20deg)}}/* ---- face grid ---- */
.hk-intro .grid{position:absolute;left:50%;top:118px;width:336px;margin-left:-168px;z-index:4;
 display:grid;grid-template-columns:repeat(4,78px);gap:8px}.hk-intro .card{width:78px;height:96px;border-radius:16px;background:linear-gradient(180deg,#ffffff,#ffe4f4);
 box-shadow:0 8px 20px rgba(70,0,50,.45),inset 0 -4px 0 rgba(220,80,170,.25);
 display:flex;align-items:center;justify-content:center;opacity:0;position:relative;
 animation:hk-cardpop .55s cubic-bezier(.3,1.7,.4,1) both}@keyframes hk-cardpop{0%{opacity:0;transform:translateY(46px) scale(.5) rotate(-7deg)}70%{opacity:1;transform:translateY(-6px) scale(1.07) rotate(2deg)}100%{opacity:1;transform:none}}.hk-intro .card.elim{animation:hk-cardpop .55s cubic-bezier(.3,1.7,.4,1) both,hk-elim .5s ease both}@keyframes hk-elim{to{filter:grayscale(1) brightness(.62);transform:rotateX(38deg) scale(.94)}}.hk-intro .card.winner{animation:hk-cardpop .55s cubic-bezier(.3,1.7,.4,1) both,hk-winner .8s cubic-bezier(.3,1.6,.4,1) 3.35s forwards;z-index:6}@keyframes hk-winner{0%{transform:scale(1)}45%{transform:scale(1.34) rotate(-3deg);box-shadow:0 0 0 6px #ffd94d,0 0 44px 12px rgba(255,217,77,.85)}
 100%{transform:scale(1.22) rotate(-2deg);box-shadow:0 0 0 6px #ffd94d,0 0 44px 12px rgba(255,217,77,.85)}}.hk-intro .check{position:absolute;right:-12px;top:-14px;width:38px;height:38px;border-radius:50%;background:#22c55e;color:#fff;
 font-size:24px;font-weight:900;display:flex;align-items:center;justify-content:center;z-index:7;
 box-shadow:0 6px 16px rgba(0,80,30,.5),inset 0 -3px 0 rgba(0,0,0,.2);opacity:0;
 animation:hk-checkpop .6s cubic-bezier(.3,1.9,.4,1) 3.6s both}@keyframes hk-checkpop{0%{opacity:0;transform:scale(.2) rotate(-30deg)}70%{opacity:1;transform:scale(1.25) rotate(8deg)}100%{opacity:1;transform:scale(1) rotate(0)}}/* ---- magnifier ---- */
.hk-intro .magwrap{position:absolute;left:0;top:0;z-index:8;opacity:0;pointer-events:none;
 animation:hk-magin .6s cubic-bezier(.3,1.6,.4,1) 1.15s both,hk-magsweep 2.5s ease-in-out 1.5s both}@keyframes hk-magin{0%{opacity:0;transform:translate(6px,64px) scale(.5) rotate(-24deg)}100%{opacity:1;transform:translate(6px,64px) scale(1) rotate(0)}}@keyframes hk-magsweep{
 0%{transform:translate(6px,64px) rotate(-6deg)}
 24%{transform:translate(150px,52px) rotate(5deg)}
 48%{transform:translate(196px,168px) rotate(-5deg)}
 72%{transform:translate(48px,196px) rotate(6deg)}
 88%{transform:translate(120px,138px) rotate(-8deg) scale(1.06)}
 100%{transform:translate(216px,44px) rotate(14deg) scale(.92)}}.hk-intro .mag{filter:drop-shadow(0 16px 22px rgba(60,0,45,.55))}.hk-intro .spark{position:absolute;z-index:9;color:#ffe98a;text-shadow:0 0 12px #ffd94d;opacity:0;font-size:24px}@keyframes hk-sparkfly{0%{opacity:0;transform:translate(0,0) scale(.4) rotate(0)}25%{opacity:1}100%{opacity:0;transform:translate(var(--dx),var(--dy)) scale(1.25) rotate(160deg)}}/* ---- title ---- */
.hk-intro .title{position:absolute;left:0;right:0;top:566px;text-align:center;z-index:10}.hk-intro .title h1{font-size:63px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.05;
 text-shadow:0 4px 0 #b01e7e,0 9px 0 rgba(90,8,64,.55),0 18px 34px rgba(0,0,0,.5)}.hk-intro .title h1 span{display:inline-block;opacity:0;animation:hk-letter .55s cubic-bezier(.3,1.8,.4,1) both}.hk-intro .title h1 .yel{color:#ffd94d}.hk-intro .title h1 .cyn{color:#5fe3ff}.hk-intro .title h1 .grn{color:#4ade80}@keyframes hk-letter{0%{opacity:0;transform:translateY(58px) scale(.4) rotate(-12deg)}70%{opacity:1;transform:translateY(-8px) scale(1.12) rotate(3deg)}100%{opacity:1;transform:translateY(0) scale(1) rotate(0)}}.hk-intro .sub{margin-top:14px;font-size:21px;font-weight:700;color:#ffd9f0;opacity:0;animation:hk-subin .6s ease 4.95s both}@keyframes hk-subin{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}.hk-intro .skip{position:absolute;left:0;right:0;bottom:26px;text-align:center;color:rgba(255,255,255,.55);font-size:13px;z-index:10;animation:hk-fadein 1s ease .8s both}
`
const HTML = `<div class="stage">
  <div class="rays"></div><div class="glow"></div>
  <span class="star" style="left:30px;top:66px;font-size:20px">✦</span>
  <span class="star" style="left:334px;top:54px;font-size:26px;animation-delay:.4s">✦</span>
  <span class="star" style="left:354px;top:486px;font-size:18px;animation-delay:.8s">✦</span>
  <span class="star" style="left:18px;top:510px;font-size:24px;animation-delay:.2s">✦</span>

  <div class="grid" id="hk-grid"></div>

  <div class="magwrap">
    <svg class="mag" width="196" height="196" viewBox="0 0 196 196">
      <defs>
        <radialGradient id="hk-glass" cx="36%" cy="30%" r="80%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity=".55"/>
          <stop offset="45%" stop-color="#cfefff" stop-opacity=".18"/>
          <stop offset="100%" stop-color="#8fd8ff" stop-opacity=".30"/>
        </radialGradient>
        <linearGradient id="hk-rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffe98a"/><stop offset="55%" stop-color="#f5b301"/><stop offset="100%" stop-color="#c47f00"/>
        </linearGradient>
        <linearGradient id="hk-handle" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#a05a2c"/><stop offset="100%" stop-color="#6e3a14"/>
        </linearGradient>
      </defs>
      <rect x="122" y="122" width="30" height="66" rx="14" transform="rotate(-45 137 155)" fill="url(#hk-handle)" stroke="#4e2708" stroke-width="4"/>
      <circle cx="84" cy="84" r="72" fill="url(#hk-glass)"/>
      <circle cx="84" cy="84" r="72" fill="none" stroke="url(#hk-rim)" stroke-width="15"/>
      <circle cx="84" cy="84" r="79" fill="none" stroke="#8a5a00" stroke-width="3" opacity=".6"/>
      <ellipse cx="56" cy="50" rx="30" ry="14" fill="#fff" opacity=".65" transform="rotate(-32 56 50)"/>
    </svg>
  </div>

  <span class="spark" style="left:196px;top:330px;--dx:86px;--dy:-96px;animation:hk-sparkfly .9s ease-out 3.45s both">✦</span>
  <span class="spark" style="left:196px;top:330px;--dx:-94px;--dy:-76px;animation:hk-sparkfly .9s ease-out 3.5s both">✦</span>
  <span class="spark" style="left:196px;top:330px;--dx:104px;--dy:26px;animation:hk-sparkfly .9s ease-out 3.55s both">✦</span>
  <span class="spark" style="left:196px;top:330px;--dx:-108px;--dy:36px;animation:hk-sparkfly .9s ease-out 3.6s both">✦</span>
  <span class="spark" style="left:196px;top:330px;--dx:8px;--dy:-128px;animation:hk-sparkfly .9s ease-out 3.65s both">✦</span>

  <div class="title">
    <h1><span class="yel" style="animation-delay:4.0s">H</span><span style="animation-delay:4.08s">á</span><span class="cyn" style="animation-delay:4.16s">d</span><span style="animation-delay:4.24s">a</span><span class="grn" style="animation-delay:4.32s">j</span><span style="animation-delay:4.40s">&nbsp;</span><span class="cyn" style="animation-delay:4.48s">k</span><span style="animation-delay:4.56s">t</span><span class="yel" style="animation-delay:4.64s">o</span></h1>
    <div class="sub">Kto je tvoj tajný človek?</div>
  </div>
  <div class="skip">Ťukni pre preskočenie</div>
</div>`

export function HadajKtoIntro({ onDone }: { onDone: () => void }) {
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

const skins=['#ffd9b3','#f2b98a','#c68642','#8d5524','#ffe3c2','#e8a97e'];
const hairs=['#3a2410','#6e3a14','#d9a441','#222','#b03a2e','#7a7a7a','#e843a8','#2f8fe8'];
const shirts=['#2f8fe8','#22c55e','#f5b301','#e843a8','#7a3df0','#ef4444','#14b8a6','#f97316'];
function face(i){
  const skin=skins[i%skins.length], hair=hairs[(i*3)%hairs.length], shirt=shirts[(i*5)%shirts.length];
  const kind=i%4; let extra='';
  if(kind===0) extra=`<path d="M18 34 a22 20 0 0 1 44 0 l0 -6 a22 16 0 0 0 -44 0z" fill="${hair}"/>`;
  if(kind===1) extra=`<circle cx="24" cy="22" r="10" fill="${hair}"/><circle cx="40" cy="16" r="11" fill="${hair}"/><circle cx="56" cy="22" r="10" fill="${hair}"/>`;
  if(kind===2) extra=`<path d="M16 36 a24 22 0 0 1 48 0 l4 0 a4 4 0 0 1 -4 6 l-48 0 a4 4 0 0 1 -4 -6z" fill="${shirt}"/>`;
  if(kind===3) extra=`<path d="M18 40 a22 20 0 0 1 44 0 l-6 0 a16 14 0 0 0 -32 0z" fill="${hair}"/><circle cx="40" cy="14" r="8" fill="${hair}"/>`;
  const glasses = i%3===1 ? `<g fill="none" stroke="#333" stroke-width="2.6"><circle cx="29" cy="46" r="8"/><circle cx="51" cy="46" r="8"/><path d="M37 46 h6"/></g>`:'';
  const mustache = i%5===3 ? `<path d="M28 62 q12 -7 24 0 q-12 8 -24 0z" fill="${hair}"/>`:'';
  return `<svg width="72" height="88" viewBox="0 0 80 96">
    <path d="M12 96 a28 20 0 0 1 56 0z" fill="${shirt}"/>
    <circle cx="40" cy="46" r="27" fill="${skin}"/>
    <circle cx="14" cy="48" r="6" fill="${skin}"/><circle cx="66" cy="48" r="6" fill="${skin}"/>
    ${extra}
    <circle cx="29" cy="46" r="3.4" fill="#26221f"/><circle cx="51" cy="46" r="3.4" fill="#26221f"/>
    <circle cx="30.2" cy="44.8" r="1.2" fill="#fff"/><circle cx="52.2" cy="44.8" r="1.2" fill="#fff"/>
    ${glasses}
    <path d="M31 60 q9 8 18 0" fill="none" stroke="#a3542e" stroke-width="3.4" stroke-linecap="round"/>
    ${mustache}
    <ellipse cx="20" cy="57" rx="6" ry="3.6" fill="#ff9db8" opacity=".8"/>
    <ellipse cx="60" cy="57" rx="6" ry="3.6" fill="#ff9db8" opacity=".8"/>
  </svg>`;
}
const grid=root.querySelector('#' + 'hk-grid');
const WINNER=6; // row 2, col 3 — under final magnifier position
const elimTimes={0:1.9,3:2.05,5:2.2,9:2.35,2:2.5,8:2.65,11:2.8,4:2.95,10:3.05,1:3.15,7:3.25};
for(let i=0;i<12;i++){
  const d=document.createElement('div');
  d.className='card'+(i===WINNER?' winner':(i in elimTimes?' elim':''));
  d.style.animationDelay=(0.18+i*0.07)+'s'+(i in elimTimes?','+elimTimes[i]+'s':(i===WINNER?',3.35s':''));
  d.innerHTML=face(i)+(i===WINNER?'<div class="check">✓</div>':'');
  grid.appendChild(d);
}

    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="hk-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#4a0e3a' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
