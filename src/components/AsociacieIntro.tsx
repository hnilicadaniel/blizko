// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro Na jednej vlne v4 (Daniel schválil video 11. 12. 2026) — portované
 *  z preview intro-animacie-v4, CSS zapuzdrené pod .as4-intro, názov
 *  drží 2+ s, ťuknutím sa preskočí, animujú sa len transform a opacity. */
const CSS = `.as4-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#1b0f3d}.as4-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#ede9fe,#c4b5fd);padding:70px 24px;color:#2e1065}.as4-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(46,16,101,.18);margin-bottom:16px;font-weight:800}.as4-intro .intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(125% 74% at 50% 30%,#7c5cff 0%,#4c2bd9 38%,#2a1470 72%,#12082e 112%)}.as4-intro .rays{position:absolute;left:50%;top:330px;width:980px;height:980px;margin:-490px 0 0 -490px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.12) 0 6deg,transparent 6deg 14deg);
 -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 66%);
 mask-image:radial-gradient(circle,#000 0%,transparent 66%)}.as4-intro .glow{position:absolute;left:50%;top:330px;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(255,190,255,.5),rgba(140,100,255,.22) 48%,transparent 70%)}.as4-intro .doodle{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity;backface-visibility:hidden}.as4-intro .doodle svg{display:block}.as4-intro #as4-world{position:absolute;inset:0;will-change:transform,opacity;backface-visibility:hidden}.as4-intro .scene{position:absolute;left:0;right:0;top:78px;height:500px;will-change:transform;backface-visibility:hidden}.as4-intro .shadow{position:absolute;left:50%;top:468px;width:200px;height:32px;margin-left:-100px;border-radius:50%;
 background:radial-gradient(ellipse,rgba(0,0,0,.45),transparent 70%);will-change:transform,opacity}.as4-intro .brainwrap{position:absolute;left:50%;top:150px;width:272px;margin-left:-136px;z-index:5;will-change:transform,opacity}.as4-intro .brainwrap svg{display:block;overflow:visible}.as4-intro .bulb{position:absolute;left:50%;top:34px;width:96px;margin-left:-48px;z-index:6;opacity:0;will-change:transform,opacity}.as4-intro .bulb svg{display:block;overflow:visible}.as4-intro .links{position:absolute;inset:0;z-index:3;pointer-events:none}.as4-intro .links path{fill:none;stroke:#ffd94d;stroke-width:4;stroke-linecap:round;stroke-dasharray:2 11;opacity:0}.as4-intro .bubble{position:absolute;z-index:6;background:#fff;color:#3a1f9e;font-weight:800;font-size:21px;
 padding:9px 17px;border-radius:999px;box-shadow:0 8px 22px rgba(10,0,60,.45),inset 0 -4px 0 rgba(120,80,255,.18);
 opacity:0;white-space:nowrap;will-change:transform,opacity}.as4-intro .bubble::after{content:"";position:absolute;width:14px;height:14px;background:#fff;border-radius:50%}.as4-intro .bubble::before{content:"";position:absolute;width:8px;height:8px;background:#fff;border-radius:50%}.as4-intro .bL::after{right:-4px;bottom:-7px}.as4-intro .bL::before{right:-13px;bottom:-15px}.as4-intro .bR::after{left:-4px;bottom:-7px}.as4-intro .bR::before{left:-13px;bottom:-15px}.as4-intro .bLb::after{right:-4px;top:-7px}.as4-intro .bLb::before{right:-13px;top:-15px}.as4-intro .bRb::after{left:-4px;top:-7px}.as4-intro .bRb::before{left:-13px;top:-15px}.as4-intro .ring{position:absolute;left:50%;top:330px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 border:4px solid rgba(255,217,77,.95);pointer-events:none;will-change:transform,opacity;opacity:0;z-index:7}.as4-intro #as4-confetti{position:absolute;inset:0;pointer-events:none;z-index:7}.as4-intro #as4-confetti span{position:absolute;left:0;top:0;backface-visibility:hidden}.as4-intro .title{position:absolute;left:0;right:0;top:592px;text-align:center;z-index:8;will-change:transform,opacity}.as4-intro .title h1{font-size:44px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.05;
 text-shadow:0 4px 0 rgba(58,31,158,.55),0 10px 26px rgba(10,0,60,.5)}.as4-intro .title h1 span{display:inline-block;opacity:0;will-change:transform,opacity}.as4-intro .title .pk{color:#ff7ad9}.as4-intro .title .yl{color:#ffd94d}.as4-intro .title .cy{color:#5fe3ff}.as4-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#e6dcff;opacity:0;will-change:transform,opacity;
 text-shadow:0 2px 0 rgba(58,31,158,.5)}.as4-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;z-index:9;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.32),transparent)}.as4-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(18,8,46,.55) 100%);pointer-events:none}.as4-intro .fadeblack{position:absolute;inset:0;background:#12082e;pointer-events:none;will-change:opacity;z-index:10}.as4-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#e6dcff;opacity:0;z-index:8}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
 <div class="fake-game"><div class="card">💭 Na jednej vlne</div><div class="card">Lobby…</div></div>
 <div class="intro" id="as4-intro">
  <div class="rays" id="as4-rays"></div>
  <div class="glow" id="as4-glow"></div>
  <div id="as4-doodles"></div>
  <div id="as4-world">
   <div class="scene" id="as4-scene">
    <svg class="links" viewBox="0 0 390 500" aria-hidden="true">
      <path class="link" d="M150 218 Q105 168 84 128"/>
      <path class="link" d="M240 218 Q288 170 308 130"/>
      <path class="link" d="M122 288 Q78 300 56 322"/>
      <path class="link" d="M268 288 Q314 302 336 324"/>
      <path class="link" d="M162 348 Q136 398 116 428"/>
      <path class="link" d="M230 348 Q256 398 276 428"/>
    </svg>
    <div class="shadow" id="as4-shadow"></div>
    <div class="bulb" id="as4-bulb">
      <svg width="96" height="116" viewBox="0 0 76 92">
        <circle id="as4-bulbHalo" cx="38" cy="36" r="34" fill="rgba(255,217,77,.4)"/>
        <g stroke="#ffd94d" stroke-width="4.5" stroke-linecap="round">
          <path d="M38 2 V12"/><path d="M10 12 L17 20"/><path d="M66 12 L59 20"/>
          <path d="M3 36 H13"/><path d="M63 36 H73"/>
        </g>
        <circle cx="38" cy="36" r="23" fill="#ffe066" stroke="#e89b00" stroke-width="3.5"/>
        <path d="M27 54 h22 l-3 10 h-16 z" fill="#ffe066" stroke="#e89b00" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M29 42 q4.5-11 9 0 q4.5-11 9 0" fill="none" stroke="#fff3c4" stroke-width="4" stroke-linecap="round"/>
        <rect x="30" y="64" width="16" height="6" rx="3" fill="#8a93a6"/>
        <rect x="32" y="72" width="12" height="6" rx="3" fill="#6b7280"/>
      </svg>
    </div>
    <div class="brainwrap" id="as4-brainwrap"><svg width="272" height="252" viewBox="0 0 272 252">
    <defs>
      <radialGradient id="as4-bg1" cx="38%" cy="28%" r="85%">
        <stop offset="0%" stop-color="#ffc2e8"/><stop offset="45%" stop-color="#ff8fd4"/>
        <stop offset="80%" stop-color="#e754b8"/><stop offset="100%" stop-color="#c93a9e"/>
      </radialGradient>
      <linearGradient id="as4-armg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ff9ed9"/><stop offset="100%" stop-color="#d84aa9"/>
      </linearGradient>
    </defs>
    <!-- arms -->
    <g class="armL"><path d="M56 176 q-38 10 -46 -22 q-3 -13 9 -15 q11 -2 14 10 q6 18 29 15 z" fill="url(#as4-armg)" stroke="#a82b80" stroke-width="4" stroke-linejoin="round"/></g>
    <g class="armR"><path d="M216 176 q38 10 46 -22 q3 -13 -9 -15 q-11 -2 -14 10 q-6 18 -29 15 z" fill="url(#as4-armg)" stroke="#a82b80" stroke-width="4" stroke-linejoin="round"/></g>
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
      fill="url(#as4-bg1)" stroke="#a82b80" stroke-width="5" stroke-linejoin="round"/>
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
  </svg></div>
    <div class="bubble bL"  style="left:20px;top:74px">pivo</div>
    <div class="bubble bR"  style="right:16px;top:74px">more</div>
    <div class="bubble bL"  style="left:14px;top:308px">slnko</div>
    <div class="bubble bR"  style="right:12px;top:308px">hudba</div>
    <div class="bubble bLb" style="left:34px;top:424px">láska</div>
    <div class="bubble bRb" style="right:32px;top:424px">domov</div>
   </div>
   <div class="ring" id="as4-ring"></div>
   <div id="as4-confetti"></div>
   <div class="title" id="as4-title"><h1 id="as4-h1"></h1><p class="sub" id="as4-sub">Čo ti prvé napadne?</p></div>
  </div>
  <div class="sweep" id="as4-sweep"></div>
  <div class="vignette"></div>
  <div class="fadeblack" id="as4-fadeblack"></div>
  <p class="skip" id="as4-skip">Ťukni pre preskočenie</p>
 </div>
</div>`

export function AsociacieIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const t = setTimeout(onDone, 6950)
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
const $=id=>root.querySelector('#as4-'+id);
const clamp=v=>Math.max(0,Math.min(1,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,v)=>a+(b-a)*v;
const eOut=v=>1-Math.pow(1-v,3), eIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const eBack=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
// hviezdičky a krúžky po okrajoch
const dCols=['#ffe98a','#ff7ad9','#5fe3ff','#ffd94d','#c4a6ff','#fff'];
const dShapes=[
 c=>`<svg width="26" height="26" viewBox="0 0 26 26"><path d="M13 1 l3 8.4 8.9.7 -6.8 5.8 2.1 8.7 -7.2 -4.7 -7.2 4.7 2.1 -8.7 -6.8 -5.8 8.9 -.7z" fill="${c}"/></svg>`,
 c=>`<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="3.6"/></svg>`,
 c=>`<svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 0 l2.2 7.8 L20 10 l-7.8 2.2 L10 20 l-2.2 -7.8 L0 10 l7.8 -2.2z" fill="${c}"/></svg>`,
 c=>`<svg width="24" height="24" viewBox="0 0 24 24"><path d="M12 2 V22 M2 12 H22" stroke="${c}" stroke-width="4.6" stroke-linecap="round"/></svg>`];
const doodles=[];
for(let i=0;i<26;i++){
 const el=document.createElement('div');el.className='doodle';
 el.innerHTML=dShapes[i%4](dCols[i%6]);
 $('doodles').appendChild(el);
 const side=i%2?1:-1;
 doodles.push({el,x:side<0?6+(i*29)%66:318+(i*31)%60,y:50+(i*67)%680,
  s:0.65+((i*13)%10)/15,ph:i*1.37,delay:0.12+(i%8)*0.08,rot:((i*47)%50)-25});
}
// konfety pri žiarovke
const confCols=['#ffd94d','#ff7ad9','#5fe3ff','#fff','#c4a6ff','#fda4af'];
const confs=[];
for(let i=0;i<44;i++){
 const el=document.createElement('span');const w=6+(i*13)%8;
 el.style.width=w+'px';el.style.height=(w*0.55)+'px';el.style.background=confCols[i%6];el.style.borderRadius='2px';
 $('confetti').appendChild(el);
 const ang=(i/44)*Math.PI*2+((i*37)%10)/22, dist=100+((i*53)%160);
 confs.push({el,dx:Math.cos(ang)*dist,dy:Math.sin(ang)*dist*0.7,rot:((i*97)%540)-270,delay:(i%6)*0.02});
}
// názov po písmenkách
const word='Na jednej vlne';const cls=['pk','','yl','','cy','','pk','','yl','','cy','','pk',''];
const h1=$('h1');const letters=[];
[...word].forEach((ch,i)=>{
 const s=document.createElement('span');s.textContent=ch===' '?'\u00A0':ch;
 if(cls[i])s.className=cls[i];
 h1.appendChild(s);letters.push(s);
});
const bubbles=[...root.querySelectorAll('.bubble')];
const links=[...root.querySelectorAll('.link')];
const bubAt=[1.05,1.28,1.55,1.78,2.05,2.28];
function renderAt(t){
 $('fadeblack').style.opacity=String(1-seg(t,0,0.55));
 const out=eIO(seg(t,6.3,6.9));
 $('intro').style.opacity=String(1-out);
 $('world').style.transform=`scale(${1+out*0.13}) translateY(${-out*16}px)`;
 const rin=seg(t,0.1,1.1);
 $('rays').style.opacity=String(rin*0.95);
 $('rays').style.transform=`rotate(${-4+t*1.5}deg) scale(${0.92+rin*0.08+t*0.008})`;
 $('glow').style.opacity=String(rin*(0.85+Math.sin(t*2.2)*0.12));
 $('glow').style.transform=`scale(${0.9+rin*0.1+Math.sin(t*2.2)*0.02})`;
 doodles.forEach(d=>{const v=eBack(seg(t,d.delay,d.delay+0.55));
  const tw=0.55+0.45*Math.sin(t*2.4+d.ph*3);
  d.el.style.opacity=String(clamp(v*1.6)*0.9*tw);
  d.el.style.transform=`translate(${d.x}px,${d.y+Math.sin(t*1.3+d.ph)*7}px) rotate(${d.rot+Math.sin(t+d.ph)*10}deg) scale(${d.s*Math.max(0.01,v)})`;});
 const camIn=eOut(seg(t,0,1.6)), camOut=seg(t,4.6,6.3);
 $('scene').style.transform=`scale(${lerp(0.9,1.0,camIn)-camOut*0.05}) translateY(${lerp(22,-2,camIn)-camOut*10}px)`;
 /* mozog: pád so squash, dýchanie, poskok pri žiarovke */
 const drop=eOut(seg(t,0.2,1.05));
 const land=t>0.8&&t<1.35?Math.sin(seg(t,0.8,1.35)*Math.PI):0;
 const hop=t>3.0&&t<3.75?Math.sin(seg(t,3.0,3.75)*Math.PI):0;
 const breathe=t>1.15?Math.sin((t-1.15)*2.6)*0.018:0;
 const by=lerp(-460,0,drop)-hop*36+Math.sin(Math.max(0,t-3.75)*5)*((t>3.75)?3:0);
 $('brainwrap').style.opacity=String(clamp(drop*2.4));
 $('brainwrap').style.transform=
  `translateY(${by}px) rotate(${lerp(-7,0,drop)-hop*2}deg) `+
  `scale(${lerp(0.72,1,drop)*(1+land*0.09+breathe)} ${lerp(0.72,1,drop)*(1-land*0.11-breathe)})`;
 $('shadow').style.opacity=String(drop*(0.9-hop*0.45));
 $('shadow').style.transform=`scale(${lerp(0.4,1,drop)*(1-hop*0.25+land*0.1)})`;
 /* oči sledujú bubliny, potom žiarovku */
 const eyes=root.querySelector('.eyes');
 if(eyes){
  let ex=0,ey=0;
  if(t>1.0&&t<2.6){const k=Math.floor((t-1.0)/0.27)%6;
   ex=[-7,7,-8,8,-6,6][k];ey=[-4,-4,1,1,4,4][k];}
  else if(t>=2.6&&t<3.6){ex=0;ey=-6;}
  else if(t>=3.6){ex=Math.sin(t*1.6)*2.4;ey=-0.5;}
  eyes.setAttribute('transform',`translate(${ex} ${ey})`);
 }
 const armL=root.querySelector('.armL'),armR=root.querySelector('.armR');
 const wave=t>3.05?Math.sin(t*11)*20*seg(t,3.05,3.45):0;
 if(armL)armL.setAttribute('transform',`rotate(${wave} 56 176)`);
 if(armR)armR.setAttribute('transform',`rotate(${-wave} 216 176)`);
 /* bubliny + linky */
 bubbles.forEach((b,i)=>{
  const v=eBack(seg(t,bubAt[i],bubAt[i]+0.55));
  const bob=Math.sin(t*2.2+i*1.7)*5*clamp(v);
  const pulse=t>3.0?Math.sin((t-3.0)*9-i*0.7)*0.045*Math.exp(-(t-3.0)*1.6):0;
  b.style.opacity=String(clamp(v*2));
  b.style.transform=`translateY(${bob+lerp(26,0,v)}px) scale(${Math.max(0.05,v)+pulse}) rotate(${lerp(i%2?7:-7,i%2?2.5:-2.5,v)}deg)`;
 });
 links.forEach((l,i)=>{
  const v=seg(t,bubAt[i]-0.12,bubAt[i]+0.35);
  const flow=t>3.0?0.75+0.25*Math.sin(t*7-i*1.3):1;
  l.style.opacity=String(v*0.95*flow);
 });
 /* žiarovka nápadu */
 const bv=eBack(seg(t,2.92,3.55));
 $('bulb').style.opacity=String(clamp(bv*2));
 $('bulb').style.transform=
  `translateY(${lerp(34,0,bv)+Math.sin(Math.max(0,t-3.55)*3.2)*4*(t>3.55?1:0)}px) `+
  `scale(${Math.max(0.05,bv)*(1+(t>3.55?Math.sin(t*6)*0.03:0))}) rotate(${lerp(-16,0,bv)+Math.sin(t*3.2)*3*(t>3.55?1:0)}deg)`;
 const halo=$('bulbHalo');
 if(halo)halo.setAttribute('opacity',String(0.65+0.35*Math.sin(t*6)));
 /* rázová vlna + konfety */
 const rv=seg(t,3.05,3.95);
 $('ring').style.opacity=String(t<3.05?0:(1-rv)*0.85);
 $('ring').style.transform=`scale(${0.35+rv*2.7})`;
 confs.forEach(c=>{const v=seg(t,3.05+c.delay,4.4+c.delay);
  const x=195+c.dx*eOut(v), y=300+c.dy*eOut(v)+v*v*240;
  c.el.style.transform=`translate(${x}px,${y}px) rotate(${c.rot*v}deg)`;
  c.el.style.opacity=String(t<3.05?0:clamp(Math.min(v*6,(1-v)*3)));});
 /* názov od 3,45 s, celý do ~4,05 s, drží do outra 6,3 s */
 letters.forEach((s,i)=>{const v=seg(t,3.45+i*0.045,3.95+i*0.045);const e=eBack(v);
  s.style.opacity=String(clamp(v*2.2));
  s.style.transform=`translateY(${lerp(58,0,e)}px) scale(${lerp(0.4,1,e)}) rotate(${lerp(-9,0,e)}deg)`;});
 const sv=eOut(seg(t,4.2,4.8));
 $('sub').style.opacity=String(sv);
 $('sub').style.transform=`translateY(${lerp(20,0,sv)}px)`;
 const sw=seg(t,4.85,5.85);
 $('sweep').style.opacity=String(Math.sin(sw*Math.PI)*0.9);
 $('sweep').style.transform=`translateX(${lerp(-160,560,sw)}px) skewX(-14deg)`;
 $('skip').style.opacity=String(seg(t,4.6,5.2)*0.85*(1-out));
}
let manual=false;const t0=performance.now();
function frame(){if(manual)return;const t=(performance.now()-t0)/1000;renderAt(t);
 if(t<7.0)raf=requestAnimationFrame(frame);}
raf=requestAnimationFrame(frame);
$('intro').addEventListener('pointerdown',()=>{manual=true;renderAt(6.9);});
    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="as4-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#12082e' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
