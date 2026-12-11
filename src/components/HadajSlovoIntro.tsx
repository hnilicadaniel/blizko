// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro Hádaj slovo v4 (Daniel schválil video 11. 12. 2026) — portované z preview
 *  intro-animacie-v4, CSS zapuzdrené pod .hs-intro, názov drží 2+ s,
 *  ťuknutím sa preskočí, animujú sa len transform a opacity. */
const CSS = `.hs-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#0b2a5e}.hs-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#e0f2fe,#bfdbfe);padding:70px 24px;color:#0b2a5e}.hs-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(11,42,94,.18);margin-bottom:16px;font-weight:800}.hs-intro /* ===== Intro Hádaj slovo v4 =====
   Rovnaké zásady ako ?BLIZKO! v4: animujú sa LEN transform a opacity,.hs-intro žiadne blur filtre na pohyblivých prvkoch,.hs-intro hĺbku robí veľkosť+priehľadnosť. */
.intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(120% 72% at 50% 30%,#3d9bf0 0%,#1663c7 48%,#0b2a5e 100%)}.hs-intro .rays{position:absolute;left:50%;top:330px;width:980px;height:980px;margin:-490px 0 0 -490px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.11) 0 5deg,transparent 5deg 14deg);
 -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 66%);
 mask-image:radial-gradient(circle,#000 0%,transparent 66%)}.hs-intro .glow{position:absolute;left:50%;top:330px;width:500px;height:500px;margin:-250px 0 0 -250px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(190,230,255,.55),rgba(90,170,255,.22) 48%,transparent 70%)}.hs-intro #hs-world{position:absolute;inset:0;will-change:transform;backface-visibility:hidden}.hs-intro .bub{position:absolute;left:0;top:0;pointer-events:none;backface-visibility:hidden}.hs-intro .bub svg{display:block;overflow:visible}.hs-intro .ring{position:absolute;left:50%;top:330px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 border:4px solid rgba(255,217,77,.9);pointer-events:none;will-change:transform,opacity;opacity:0}.hs-intro #hs-confetti{position:absolute;inset:0;pointer-events:none}.hs-intro #hs-confetti span{position:absolute;left:0;top:0;backface-visibility:hidden}.hs-intro .shadow{position:absolute;left:50%;top:478px;width:200px;height:30px;margin-left:-100px;border-radius:50%;
 background:radial-gradient(ellipse,rgba(0,20,70,.45),transparent 70%);will-change:transform,opacity}.hs-intro .mascotwrap{position:absolute;left:50%;top:204px;width:280px;margin-left:-140px;z-index:5;
 will-change:transform,opacity;backface-visibility:hidden}.hs-intro .armL,.hs-intro .armR,.hs-intro .eyes,.hs-intro .browL{transform-box:fill-box}.hs-intro .armL{transform-origin:92% 14%}.hs-intro .armR{transform-origin:8% 14%}.hs-intro .answer{position:absolute;z-index:6;font-weight:900;font-size:29px;padding:11px 24px;border-radius:999px;
 color:#fff;opacity:0;white-space:nowrap;will-change:transform,opacity;backface-visibility:hidden;
 box-shadow:0 10px 24px rgba(0,30,90,.45),inset 0 -5px 0 rgba(0,0,0,.18)}.hs-intro .answer::after{content:"";position:absolute;bottom:-11px;width:21px;height:21px;transform:rotate(45deg);border-radius:5px}.hs-intro .yes{left:20px;top:132px;background:linear-gradient(180deg,#4ade80,#16a34a)}.hs-intro .yes::after{left:36px;background:#16a34a}.hs-intro .no{right:20px;top:132px;background:linear-gradient(180deg,#f87171,#dc2626)}.hs-intro .no::after{right:36px;background:#dc2626}.hs-intro .guess{position:absolute;left:50%;top:88px;z-index:7;background:#ffd94d;color:#7c4a00;
 font-weight:900;font-size:34px;padding:11px 30px;border-radius:999px;white-space:nowrap;opacity:0;
 will-change:transform,opacity;backface-visibility:hidden;
 box-shadow:0 12px 28px rgba(90,50,0,.45),inset 0 -5px 0 rgba(160,100,0,.35)}.hs-intro .title{position:absolute;left:0;right:0;top:560px;text-align:center;z-index:8;will-change:transform,opacity}.hs-intro .title h1{font-size:58px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.05;
 text-shadow:0 4px 0 #1663c7,0 8px 0 rgba(8,40,110,.5)}.hs-intro .title h1 span{display:inline-block;opacity:0;will-change:transform,opacity}.hs-intro .title .grn{color:#4ade80}.hs-intro .title .yel{color:#ffd94d}.hs-intro .title .pnk{color:#ff7ad9}.hs-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#d6ecff;opacity:0;will-change:transform,opacity}.hs-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.32),transparent)}.hs-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(3,14,40,.5) 100%);pointer-events:none}.hs-intro .fadeblack{position:absolute;inset:0;background:#04122e;pointer-events:none;will-change:opacity}.hs-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#fff;opacity:0}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
  <div class="fake-game"><div class="card">Opisuje…</div><div class="card">Kategória: jedlo</div><div class="card">Viem slovo!</div></div>
  <div class="intro" id="hs-intro">
    <div class="rays" id="hs-rays"></div>
    <div class="glow" id="hs-glow"></div>
    <div id="hs-world"></div>
    <div class="ring" id="hs-ring"></div>
    <div id="hs-confetti"></div>
    <div class="shadow" id="hs-shadow"></div>
    <div class="answer yes" id="hs-yes">ÁNO?</div>
    <div class="answer no" id="hs-no">NIE!</div>
    <div class="guess" id="hs-guess">PIVO!</div>
    <div class="mascotwrap" id="hs-mascotWrap">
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
      <g class="armL" id="hs-armL"><path d="M52 168 q-40 8 -48 -26 q-3 -14 10 -16 q12 -2 15 11 q6 20 31 17 z" fill="url(#armg)" stroke="#1663c7" stroke-width="4" stroke-linejoin="round"/></g>
      <g class="armR" id="hs-armR"><path d="M228 168 q40 8 48 -26 q3 -14 -10 -16 q-12 -2 -15 11 q-6 20 -31 17 z" fill="url(#armg)" stroke="#1663c7" stroke-width="4" stroke-linejoin="round"/></g>
      <path d="M108 206 q-4 20 -6 32" stroke="#2f8fe8" stroke-width="15" stroke-linecap="round" fill="none"/>
      <path d="M172 206 q4 20 6 32" stroke="#2f8fe8" stroke-width="15" stroke-linecap="round" fill="none"/>
      <ellipse cx="100" cy="250" rx="30" ry="11" fill="#1663c7"/>
      <ellipse cx="180" cy="250" rx="30" ry="11" fill="#1663c7"/>
      <ellipse cx="100" cy="245" rx="30" ry="10" fill="#2f8fe8"/>
      <ellipse cx="180" cy="245" rx="30" ry="10" fill="#2f8fe8"/>
      <ellipse cx="88" cy="242" rx="10" ry="4" fill="#a8d8ff"/>
      <ellipse cx="168" cy="242" rx="10" ry="4" fill="#a8d8ff"/>
      <path d="M86 176 l-20 42 54 -24z" fill="url(#bb)" stroke="#1663c7" stroke-width="5" stroke-linejoin="round"/>
      <ellipse cx="140" cy="104" rx="98" ry="86" fill="url(#bb)" stroke="#1663c7" stroke-width="5"/>
      <ellipse cx="96" cy="58" rx="38" ry="19" fill="#fff" opacity=".8" transform="rotate(-22 96 58)"/>
      <circle id="hs-dot1" cx="102" cy="66" r="9" fill="#bcd9f7"/>
      <circle id="hs-dot2" cx="140" cy="58" r="11" fill="#8fc6f5"/>
      <circle id="hs-dot3" cx="178" cy="66" r="9" fill="#bcd9f7"/>
      <g class="browL" id="hs-browL"><path d="M88 104 q16 -10 32 -3" fill="none" stroke="#1663c7" stroke-width="7" stroke-linecap="round"/></g>
      <path d="M160 101 q16 -7 32 3" fill="none" stroke="#1663c7" stroke-width="7" stroke-linecap="round"/>
      <g class="eyes" id="hs-eyes">
        <ellipse cx="106" cy="128" rx="16" ry="19" fill="#fff" stroke="#d7e9fa" stroke-width="2"/>
        <ellipse cx="174" cy="128" rx="16" ry="19" fill="#fff" stroke="#d7e9fa" stroke-width="2"/>
        <circle cx="108" cy="133" r="8.5" fill="#123a6e"/><circle cx="176" cy="133" r="8.5" fill="#123a6e"/>
        <circle cx="111" cy="129" r="3.2" fill="#fff"/><circle cx="179" cy="129" r="3.2" fill="#fff"/>
      </g>
      <ellipse id="hs-mouth" cx="140" cy="168" rx="17" ry="20" fill="#7c2d4e"/>
      <ellipse cx="140" cy="180" rx="11" ry="7" fill="#ff8fb8"/>
      <ellipse cx="80" cy="160" rx="15" ry="9" fill="#ffb3d1" opacity=".85"/>
      <ellipse cx="200" cy="160" rx="15" ry="9" fill="#ffb3d1" opacity=".85"/>
    </svg>
    </div>
    <div class="title" id="hs-title">
      <h1 id="hs-h1"></h1>
      <div class="sub" id="hs-sub">Pýtaj sa — áno, či nie?</div>
    </div>
    <div class="sweep" id="hs-sweep"></div>
    <div class="vignette"></div>
    <div class="fadeblack" id="hs-fadeblack"></div>
    <p class="skip" id="hs-skip">Ťukni pre preskočenie</p>
  </div>
</div>`

export function HadajSlovoIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const t = setTimeout(onDone, 6750)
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
// ===== Pozadie: plávajúce rečové bubliny a otázniky v 3 vrstvách =====
const COLORS=['#facc15','#ec4899','#22d3ee','#4ade80','#fb923c','#f472b6','#a78bfa','#ffffff'];
const SHAPES=[
 c=>`<path d="M14 8 h32 a8 8 0 0 1 8 8 v18 a8 8 0 0 1 -8 8 h-20 l-10 12 v-12 h-2 a8 8 0 0 1 -8 -8 v-18 a8 8 0 0 1 8 -8z" fill="none" stroke="${c}" stroke-width="5" stroke-linejoin="round"/><circle cx="21" cy="25" r="3.4" fill="${c}"/><circle cx="30" cy="25" r="3.4" fill="${c}"/><circle cx="39" cy="25" r="3.4" fill="${c}"/>`,
 c=>`<text x="30" y="50" font-size="56" font-weight="900" text-anchor="middle" fill="${c}" font-family="system-ui">?</text>`,
 c=>`<path d="M30 2 L37 22 L58 23 L41 36 L47 57 L30 44 L13 57 L19 36 L2 23 L23 22 Z" fill="${c}"/>`,
 c=>`<circle cx="30" cy="30" r="17" fill="none" stroke="${c}" stroke-width="8"/>`,
 c=>`<text x="30" y="50" font-size="56" font-weight="900" text-anchor="middle" fill="${c}" font-family="system-ui">!</text>`,
];
const CX=195, CY=335;
const world=root.querySelector('#hs-world');
const bubs=[];
let seed=11; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
for(let i=0;i<22;i++){
  const layer=i%3;
  const el=document.createElement('div');el.className='bub';
  const size=[30,52,84][layer]*(0.8+rnd()*0.5);
  el.innerHTML=`<svg width="${size}" height="${size}" viewBox="0 0 60 60">${SHAPES[i%SHAPES.length](COLORS[i%COLORS.length])}</svg>`;
  world.appendChild(el);
  let x,y,tries=0;
  do{ x=16+rnd()*358; y=50+rnd()*730; tries++; }
  while(tries<24 && ((Math.abs(x-CX)<130 && Math.abs(y-CY)<150) || (Math.abs(x-CX)<155 && y>520 && y<720)));
  bubs.push({el,x,y,size,layer,phase:rnd()*6.28,spin:(rnd()-0.5)*40,baseRot:(rnd()-0.5)*26,
    rise:7+rnd()*11,drift:0.5+rnd()*0.7,popDelay:0.12+layer*0.13+rnd()*0.35});
}
// konfety pri výkriku PIVO!
const conf=root.querySelector('#hs-confetti');const pieces=[];
for(let i=0;i<42;i++){
  const s=document.createElement('span');
  const w=6+rnd()*7,h=9+rnd()*9;
  s.style.cssText=`left:${CX}px;top:300px;width:${w}px;height:${h}px;background:${COLORS[i%COLORS.length]};border-radius:${i%3?'2px':'50%'};opacity:0`;
  conf.appendChild(s);
  const ang=rnd()*6.28,vel=140+rnd()*280;
  pieces.push({el:s,vx:Math.cos(ang)*vel,vy:Math.sin(ang)*vel-210,rot:rnd()*540,delay:rnd()*0.1});
}
// názov po písmenkách
const LETTERS=[['H','grn'],['á',''],['d','yel'],['a',''],['j','pnk'],[' ',''],['s','yel'],['l',''],['o','grn'],['v',''],['o','pnk']];
const h1=root.querySelector('#hs-h1');const letterEls=[];
for(const [ch,cls] of LETTERS){
  const s=document.createElement('span');s.textContent=ch;if(cls)s.className=cls;
  h1.appendChild(s);letterEls.push(s);
}
const $=id=>root.querySelector('#hs-'+id);
const rays=$('rays'),glow=$('glow'),ring=$('ring'),shadow=$('shadow'),mascot=$('mascotWrap'),
      yes=$('yes'),no=$('no'),guess=$('guess'),title=$('title'),sub=$('sub'),
      sweep=$('sweep'),fadeblack=$('fadeblack'),skip=$('skip'),intro=$('intro'),
      eyes=$('eyes'),armL=$('armL'),armR=$('armR'),browL=$('browL');
const dots=[$('dot1'),$('dot2'),$('dot3')];
const clamp=v=>Math.max(0,Math.min(1,v));
const easeOut=v=>1-Math.pow(1-v,3),easeIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const backOut=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
const lerp=(a,b,v)=>a+(b-a)*v;

// ===== Časová os (6,7 s) =====
// 0,00–0,45  fade z čiernej, lúče a glow
// 0,15–1,15  maskot spadne zhora so squash-and-stretch, bubliny naskakujú
// 1,00       ÁNO? zelená bublina, 1,55 NIE! červená (oči sledujú)
// 2,20       PIVO! žltý výkrik, maskot vyskočí, konfety + rázová vlna
// 2,90–3,75  názov Hádaj slovo po písmenkách, podtitulok 3,85
// 3,75–5,90  názov drží čitateľný (2,15 s), sweep 4,25
// 5,90–6,70  outro: priblíženie + fade do hry
function renderAt(t){
  fadeblack.style.opacity=1-easeOut(clamp(t/0.45));
  const burstGlow=easeOut(clamp((t-2.2)/0.5));
  rays.style.opacity=clamp(t/0.9)*(0.8+0.2*burstGlow);
  rays.style.transform=`rotate(${-5+t*2.0}deg) scale(${lerp(0.92,1.04,easeIO(clamp(t/2.4)))})`;
  const pulse=t>2.2?Math.exp(-(t-2.2)*2.2)*0.3:0;
  glow.style.opacity=clamp(t/0.8)*0.9;
  glow.style.transform=`scale(${lerp(0.55,1,easeIO(clamp(t/2.0)))+pulse})`;
  const outro=easeIO(clamp((t-5.9)/0.8));
  const camScale=lerp(0.95,1.1,easeIO(clamp(t/2.4)))+(t>2.4&&t<5.9?Math.sin((t-2.4)*0.6)*0.008:0)+outro*0.2;
  world.style.transform=`scale3d(${camScale},${camScale},1)`;
  const burst=easeOut(clamp((t-2.2)/0.9));
  for(const d of bubs){
    const par=[0.5,0.9,1.4][d.layer];
    const fx=Math.sin(t*d.drift+d.phase)*8*par;
    const fy=Math.cos(t*d.drift*0.85+d.phase)*11*par - ((t*d.rise*par)%46);
    const dx=d.x-CX,dy=d.y-CY,len=Math.hypot(dx,dy)||1;
    const settle=1-0.55*easeIO(clamp((t-3.0)/1.1));
    const push=burst*settle*(42+d.layer*58);
    const px=d.x+fx+(dx/len)*push, py=d.y+fy+(dy/len)*push;
    const rot=d.baseRot+Math.sin(t*0.7+d.phase)*8+burst*d.spin;
    const appear=backOut(clamp((t-d.popDelay)/0.55));
    const sc=Math.max(0.001,appear)*(1+burst*0.18*d.layer);
    d.el.style.opacity=clamp((t-d.popDelay)/0.3)*[0.5,0.85,0.95][d.layer];
    d.el.style.transform=`translate3d(${px-d.size/2}px,${py-d.size/2}px,0) rotate(${rot}deg) scale(${sc})`;
  }
  // maskot: pád so squash, dýchanie, výskok pri PIVO!
  const drop=clamp((t-0.15)/1.0);
  let my,sx=1,sy=1;
  if(drop<1){
    const e=easeOut(drop);
    my=lerp(-460,0,e);
    const squash=Math.sin(clamp((t-0.95)/0.35)*Math.PI);
    sx=1+squash*0.1; sy=1-squash*0.13;
  }else{
    const breathe=Math.sin((t-1.15)*2.6);
    sx=1+breathe*0.015; sy=1-breathe*0.012;
    my=Math.sin((t-1.15)*1.3)*3;
  }
  const hopV=clamp((t-2.2)/0.7);
  if(hopV>0&&hopV<1){
    my-=Math.sin(hopV*Math.PI)*42;
    const sq=Math.sin(clamp((hopV-0.72)/0.28)*Math.PI);
    sx+=sq*0.07; sy-=sq*0.09;
  }
  const mRot=(t>2.2&&t<2.9)?Math.sin(hopV*Math.PI)*-3:Math.sin(t*0.9)*1.2;
  mascot.style.opacity=clamp(t/0.2);
  mascot.style.transform=`translate3d(0,${my-outro*22}px,0) rotate(${mRot}deg) scale(${sx*(1+outro*0.1)},${sy*(1+outro*0.1)})`;
  const air=clamp(-my/160);
  shadow.style.opacity=clamp(t/0.6)*(0.9-air*0.55);
  shadow.style.transform=`scale(${1-air*0.35},1)`;
  // oči sledujú ÁNO? (vľavo) a NIE! (vpravo), potom hore na PIVO!
  let ex=0,ey=0;
  const lookL=Math.sin(clamp((t-1.0)/0.55)*Math.PI), lookR=Math.sin(clamp((t-1.55)/0.55)*Math.PI);
  ex=-8*lookL+8*lookR; ey=-3*Math.max(lookL,lookR)-6*Math.sin(clamp((t-2.2)/0.6)*Math.PI);
  eyes.style.transform=`translate(${ex}px,${ey}px)`;
  browL.style.transform=`translateY(${-5*Math.sin(clamp((t-1.2)/0.8)*Math.PI)}px) rotate(${-4*Math.sin(clamp((t-1.2)/0.8)*Math.PI)}deg)`;
  // ruky mávajú pri výkriku
  const wave=t>2.2?Math.sin((t-2.2)*9)*Math.exp(-(t-2.2)*1.1)*26:0;
  armL.style.transform=`rotate(${-wave}deg)`;
  armR.style.transform=`rotate(${wave}deg)`;
  // bodky premýšľania pulzujú do výkriku
  dots.forEach((d,i)=>{
    const s=t<2.2?1+Math.max(0,Math.sin(t*5.2-i*1.05))*0.45:1;
    d.setAttribute('r',(i===1?11:9)*s);
  });
  // ÁNO? / NIE! bubliny
  for(const [el,at,rot] of [[yes,1.0,-4],[no,1.55,4]]){
    const v=clamp((t-at)/0.55);
    const bob=t>at+0.55?Math.sin((t-at)*2.4)*4:0;
    el.style.opacity=clamp(v*2.5)*(1-outro*0.6);
    el.style.transform=`translate3d(0,${lerp(26,0,easeOut(v))+bob-outro*16}px,0) rotate(${lerp(rot*2.2,rot,easeOut(v))}deg) scale(${Math.max(0.001,backOut(v))})`;
  }
  // PIVO! výkrik
  const gv=clamp((t-2.2)/0.6);
  const gBob=t>2.8?Math.sin((t-2.8)*2.6)*3.5:0;
  guess.style.opacity=clamp(gv*2.5)*(1-outro*0.6);
  guess.style.transform=`translate3d(-50%,${lerp(34,0,easeOut(gv))+gBob-outro*18}px,0) rotate(${lerp(-7,-2,easeOut(gv))}deg) scale(${Math.max(0.001,backOut(gv))})`;
  // rázová vlna
  const rv=clamp((t-2.25)/0.85);
  ring.style.opacity=rv>0?(1-rv)*0.55:0;
  ring.style.transform=`scale(${lerp(0.4,3.2,easeOut(rv))})`;
  // konfety
  for(const p of pieces){
    const ct=t-2.2-p.delay;
    if(ct<0||ct>2.6){if(p.el.style.opacity!=='0')p.el.style.opacity=0;continue;}
    const x=p.vx*ct, y=p.vy*ct+340*ct*ct;
    p.el.style.opacity=clamp(1.7-ct*0.8);
    p.el.style.transform=`translate3d(${x}px,${y}px,0) rotate(${p.rot*ct}deg) scaleY(${Math.cos(ct*7+p.rot)})`;
  }
  // názov po písmenkách
  letterEls.forEach((s,i)=>{
    const v=clamp((t-2.9-i*0.075)/0.5);
    s.style.opacity=clamp(v*2.5);
    s.style.transform=`translate3d(0,${lerp(52,0,backOut(v))}px,0) rotate(${lerp(-11,0,easeOut(v))}deg) scale(${lerp(0.4,1,backOut(v))})`;
  });
  const sv=easeOut(clamp((t-3.85)/0.55));
  sub.style.opacity=sv*(1-outro);
  sub.style.transform=`translate3d(0,${lerp(20,0,sv)}px,0)`;
  title.style.transform=`translate3d(0,${-outro*24}px,0) scale(${1+outro*0.1})`;
  title.style.opacity=1-outro*0.85;
  const sw=clamp((t-4.25)/1.5);
  sweep.style.opacity=sw>0&&sw<1?Math.sin(sw*Math.PI)*0.5:0;
  sweep.style.transform=`translate3d(${lerp(-160,560,easeIO(sw))}px,0,0) skewX(-14deg)`;
  skip.style.opacity=easeOut(clamp((t-4.6)/0.6))*0.75*(1-outro);
  intro.style.opacity=1-outro;
}
const t0=performance.now();
let manual=false;
function frame(now){
  if(manual)return;
  const t=(now-t0)/1000;
  renderAt(t);
  if(t<6.9)raf=requestAnimationFrame(frame);
}
raf=requestAnimationFrame(frame);
intro.addEventListener('pointerdown',e=>e.currentTarget.style.display='none');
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
