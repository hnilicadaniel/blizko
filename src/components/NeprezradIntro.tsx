// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro Neprezraď! v4 (Daniel schválil video 11. 12. 2026) — portované
 *  z preview intro-animacie-v4, CSS zapuzdrené pod .np4-intro, názov
 *  drží 2+ s, ťuknutím sa preskočí, animujú sa len transform a opacity. */
const CSS = `.np4-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#7f1d1d}.np4-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#fee2e2,#fecaca);padding:70px 24px;color:#450a0a}.np4-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(69,10,10,.18);margin-bottom:16px;font-weight:800}.np4-intro .intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(125% 74% at 50% 30%,#f87171 0%,#dc2626 38%,#991b1b 72%,#2b0403 112%)}.np4-intro .rays{position:absolute;left:50%;top:330px;width:980px;height:980px;margin:-490px 0 0 -490px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.12) 0 6deg,transparent 6deg 14deg);
 -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 66%);
 mask-image:radial-gradient(circle,#000 0%,transparent 66%)}.np4-intro .glow{position:absolute;left:50%;top:330px;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(254,249,195,.5),rgba(248,113,113,.22) 48%,transparent 70%)}.np4-intro .doodle{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity;backface-visibility:hidden}.np4-intro .doodle svg{display:block}.np4-intro #np4-world{position:absolute;inset:0;will-change:transform,opacity;backface-visibility:hidden}.np4-intro .scene{position:absolute;left:0;right:0;top:96px;height:440px;will-change:transform;backface-visibility:hidden}.np4-intro .scene svg{width:100%;height:auto;overflow:visible;display:block}.np4-intro .tape{position:absolute;left:-70px;width:530px;height:42px;overflow:hidden;z-index:6;opacity:0;
 background:repeating-linear-gradient(-45deg,#facc15 0 32px,#1c1c22 32px 64px);
 box-shadow:0 8px 22px rgba(50,0,0,.45);will-change:transform,opacity;backface-visibility:hidden}.np4-intro .tape span{position:absolute;left:0;right:0;top:6px;text-align:center;font-weight:900;font-size:20px;letter-spacing:.3em;
 color:#fff;text-shadow:0 2px 0 #000,0 0 10px rgba(0,0,0,.85)}.np4-intro #np4-tapeTop{top:44px}.np4-intro #np4-tapeBot{top:726px}.np4-intro .word{position:absolute;z-index:7;background:#fff;color:#450a0a;font-weight:900;font-size:23px;
 padding:10px 22px;border-radius:15px;box-shadow:0 10px 24px rgba(50,0,0,.45),inset 0 -4px 0 rgba(220,38,38,.18);
 opacity:0;white-space:nowrap;will-change:transform,opacity;backface-visibility:hidden}.np4-intro .word i{position:absolute;left:6px;right:6px;top:50%;height:6px;margin-top:-3px;border-radius:3px;background:#dc2626;
 box-shadow:0 2px 6px rgba(120,0,0,.4);will-change:transform,opacity}.np4-intro .pssst{position:absolute;left:50%;top:104px;z-index:8;background:#1c1c22;color:#facc15;
 font-weight:900;font-size:30px;padding:10px 30px;border-radius:999px;white-space:nowrap;opacity:0;
 box-shadow:0 12px 30px rgba(0,0,0,.5),inset 0 -5px 0 rgba(250,204,21,.3);
 will-change:transform,opacity;backface-visibility:hidden}.np4-intro .ring{position:absolute;left:50%;top:334px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 border:4px solid rgba(254,240,138,.95);pointer-events:none;will-change:transform,opacity;opacity:0}.np4-intro #np4-confetti{position:absolute;inset:0;pointer-events:none}.np4-intro #np4-confetti span{position:absolute;left:0;top:0;backface-visibility:hidden}.np4-intro .title{position:absolute;left:0;right:0;top:566px;text-align:center;z-index:8;will-change:transform,opacity}.np4-intro .title h1{font-size:57px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.18;padding-top:8px;
 text-shadow:0 4px 0 rgba(69,10,10,.4),0 10px 26px rgba(69,10,10,.5)}.np4-intro .title h1 span{display:inline-block;opacity:0;will-change:transform,opacity}.np4-intro .title .lt{color:#fde047}.np4-intro .title .pk{color:#f9a8d4}.np4-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#fee2e2;opacity:0;will-change:transform,opacity;
 text-shadow:0 2px 0 rgba(69,10,10,.4)}.np4-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.34),transparent)}.np4-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(43,4,3,.52) 100%);pointer-events:none}.np4-intro .fadeblack{position:absolute;inset:0;background:#2b0403;pointer-events:none;will-change:opacity}.np4-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#fee2e2;opacity:0}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
 <div class="fake-game"><div class="card">🤐 Neprezraď!</div><div class="card">Lobby…</div></div>
 <div class="intro" id="np4-intro">
  <div class="rays" id="np4-rays"></div>
  <div class="glow" id="np4-glow"></div>
  <div id="np4-doodles"></div>
  <div id="np4-world">
   <div class="scene" id="np4-scene">
    <svg id="np4-svg" viewBox="0 0 390 440" aria-hidden="true">
      <defs>
        <linearGradient id="np4-bodyG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ff8a7a"/><stop offset=".45" stop-color="#e83a2e"/><stop offset="1" stop-color="#b01a12"/>
        </linearGradient>
        <linearGradient id="np4-steelG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#e8edf5"/><stop offset=".5" stop-color="#9aa7ba"/><stop offset="1" stop-color="#d5dce8"/>
        </linearGradient>
        <linearGradient id="np4-armG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffb3a3"/><stop offset="1" stop-color="#e85a4a"/>
        </linearGradient>
      </defs>
      <ellipse id="np4-lockShadow" cx="195" cy="398" rx="118" ry="16" fill="rgba(43,4,3,.4)"/>
      <!-- zámok-maskot, stred tela ~ (195,300) -->
      <g id="np4-lock"><g id="np4-lockSquash">
        <g id="np4-armL">
          <path d="M118 300 q-46 6 -54 -30 q-3 -15 11 -17 q13 -2 16 12 q7 22 35 19 z" fill="url(#np4-armG)" stroke="#8f130c" stroke-width="4" stroke-linejoin="round"/>
        </g>
        <g id="np4-armR">
          <path d="M272 300 q46 6 54 -30 q3 -15 -11 -17 q-13 -2 -16 12 q-7 22 -35 19 z" fill="url(#np4-armG)" stroke="#8f130c" stroke-width="4" stroke-linejoin="round"/>
        </g>
        <path d="M160 356 q-4 20 -6 30" stroke="#c2261c" stroke-width="15" stroke-linecap="round" fill="none"/>
        <path d="M230 356 q4 20 6 30" stroke="#c2261c" stroke-width="15" stroke-linecap="round" fill="none"/>
        <ellipse cx="150" cy="392" rx="31" ry="10" fill="#1c1c22"/>
        <ellipse cx="240" cy="392" rx="31" ry="10" fill="#1c1c22"/>
        <ellipse cx="150" cy="388" rx="31" ry="9" fill="#33333d"/>
        <ellipse cx="240" cy="388" rx="31" ry="9" fill="#33333d"/>
        <ellipse cx="137" cy="385" rx="10" ry="3.6" fill="#facc15"/>
        <ellipse cx="227" cy="385" rx="10" ry="3.6" fill="#facc15"/>
        <g id="np4-shackle">
          <path d="M138 222 v-36 a57 52 0 0 1 114 0 v36" fill="none" stroke="url(#np4-steelG)" stroke-width="30" stroke-linecap="round"/>
          <ellipse cx="160" cy="150" rx="20" ry="9" fill="#fff" opacity=".75" transform="rotate(-28 160 150)"/>
        </g>
        <rect x="105" y="214" width="180" height="150" rx="34" fill="url(#np4-bodyG)" stroke="#8f130c" stroke-width="5"/>
        <rect x="105" y="214" width="180" height="150" rx="34" fill="none" stroke="#ffb3a3" stroke-width="3" opacity=".55"/>
        <ellipse cx="156" cy="244" rx="42" ry="17" fill="#fff" opacity=".4" transform="rotate(-18 156 244)"/>
        <circle cx="127" cy="236" r="6" fill="#facc15" stroke="#b8860b" stroke-width="2.4"/>
        <circle cx="263" cy="236" r="6" fill="#facc15" stroke="#b8860b" stroke-width="2.4"/>
        <circle cx="127" cy="342" r="6" fill="#facc15" stroke="#b8860b" stroke-width="2.4"/>
        <circle cx="263" cy="342" r="6" fill="#facc15" stroke="#b8860b" stroke-width="2.4"/>
        <path id="np4-browL" d="M142 260 l36 11" stroke="#5d0a06" stroke-width="8" stroke-linecap="round"/>
        <path id="np4-browR" d="M248 260 l-36 11" stroke="#5d0a06" stroke-width="8" stroke-linecap="round"/>
        <ellipse cx="163" cy="290" rx="16" ry="19" fill="#fff"/>
        <ellipse cx="227" cy="290" rx="16" ry="19" fill="#fff"/>
        <g id="np4-pupils">
          <circle cx="165" cy="295" r="8.5" fill="#2b0a08"/><circle cx="229" cy="295" r="8.5" fill="#2b0a08"/>
          <circle cx="168" cy="291" r="3.2" fill="#fff"/><circle cx="232" cy="291" r="3.2" fill="#fff"/>
        </g>
        <g id="np4-lids" opacity="0" fill="#e83a2e">
          <path d="M147 290 a16 19 0 0 1 32 0 Z"/><path d="M211 290 a16 19 0 0 1 32 0 Z"/>
        </g>
        <circle cx="195" cy="328" r="11" fill="#5d0a06"/>
        <path d="M188 334 h14 l4 20 h-22z" fill="#5d0a06"/>
        <ellipse cx="134" cy="318" rx="14" ry="8" fill="#ff9d8a" opacity=".8"/>
        <ellipse cx="256" cy="318" rx="14" ry="8" fill="#ff9d8a" opacity=".8"/>
        <!-- prst na ústach pri „Pssst!" -->
        <g id="np4-finger" opacity="0">
          <path d="M252 348 q-30 14 -52 -6" stroke="url(#np4-armG)" stroke-width="17" fill="none" stroke-linecap="round"/>
          <rect x="188" y="304" width="15" height="42" rx="7.5" fill="#ffb3a3" stroke="#8f130c" stroke-width="3.5"/>
        </g>
      </g></g>
      <g id="np4-sparks" fill="#fde047"></g>
    </svg>
   </div>
   <div class="word" id="np4-w1" style="left:24px;top:238px">PIVO<i></i><i></i></div>
   <div class="word" id="np4-w2" style="right:20px;top:284px">KRČMA<i></i><i></i></div>
   <div class="word" id="np4-w3" style="left:32px;top:452px">PENIAZE<i></i><i></i></div>
   <div class="pssst" id="np4-pssst">Pssst! 🤫</div>
   <div class="ring" id="np4-ring"></div>
   <div id="np4-confetti"></div>
   <div class="title" id="np4-title"><h1 id="np4-h1"></h1><p class="sub" id="np4-sub">Ani muk o zakázaných slovách!</p></div>
  </div>
  <div class="tape" id="np4-tapeTop"><span>ZAKÁZANÉ · ZAKÁZANÉ</span></div>
  <div class="tape" id="np4-tapeBot"><span>ZAKÁZANÉ · ZAKÁZANÉ</span></div>
  <div class="sweep" id="np4-sweep"></div>
  <div class="vignette"></div>
  <div class="fadeblack" id="np4-fadeblack"></div>
  <p class="skip" id="np4-skip">Ťukni pre preskočenie</p>
 </div>
</div>`

export function NeprezradIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const t = setTimeout(onDone, 7050)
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
const $=id=>root.querySelector('#np4-'+id);
const clamp=v=>Math.max(0,Math.min(1,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,v)=>a+(b-a)*v;
const eOut=v=>1-Math.pow(1-v,3), eIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const eBack=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
// doodles: zákazové značky, krížiky, hviezdičky
const dCols=['#fde047','#f9a8d4','#fca5a5','#fdba74','#fff'];
const dShapes=[
 c=>`<svg width="30" height="30" viewBox="0 0 30 30"><circle cx="15" cy="15" r="11" fill="none" stroke="${c}" stroke-width="5"/><path d="M7 23 L23 7" stroke="${c}" stroke-width="5" stroke-linecap="round"/></svg>`,
 c=>`<svg width="24" height="24" viewBox="0 0 24 24"><path d="M4 4 L20 20 M20 4 L4 20" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/></svg>`,
 c=>`<svg width="28" height="28" viewBox="0 0 28 28"><path d="M14 2 l3.4 8.2 8.8.8 -6.6 5.8 2 8.6 -7.6 -4.6 -7.6 4.6 2 -8.6 -6.6 -5.8 8.8 -.8z" fill="${c}"/></svg>`,
 c=>`<svg width="38" height="16" viewBox="0 0 38 16"><path d="M2 8 q6 -8 12 0 q6 8 12 0 q5 -6 10 -2" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/></svg>`];
const doodles=[];
for(let i=0;i<22;i++){
 const el=document.createElement('div');el.className='doodle';
 el.innerHTML=dShapes[i%4](dCols[i%5]);
 $('doodles').appendChild(el);
 const side=i%2?1:-1;
 doodles.push({el,x:side<0?8+(i*29)%64:318+(i*31)%58,y:110+(i*67)%560,
  s:0.7+((i*13)%10)/16,ph:i*1.37,delay:0.15+(i%8)*0.09,rot:((i*47)%50)-25});
}
// konfety pri „Pssst!"
const confCols=['#fde047','#f472b6','#f87171','#fff','#fdba74'];
const confs=[];
for(let i=0;i<40;i++){
 const el=document.createElement('span');const w=6+(i*13)%8;
 el.style.width=w+'px';el.style.height=(w*0.55)+'px';el.style.background=confCols[i%5];el.style.borderRadius='2px';
 $('confetti').appendChild(el);
 const ang=(i/40)*Math.PI*2+((i*37)%10)/22, dist=90+((i*53)%150);
 confs.push({el,dx:Math.cos(ang)*dist,dy:Math.sin(ang)*dist*0.72,rot:((i*97)%540)-270,delay:(i%6)*0.02});
}
// iskry okolo zámku
const sparks=[];
for(let i=0;i<10;i++){
 const p=document.createElementNS('http://www.w3.org/2000/svg','path');
 p.setAttribute('d','M0 -11 l3 7.4 7.7.8 -5.8 5.2 1.8 7.6 -6.7 -4 -6.7 4 1.8 -7.6 -5.8 -5.2 7.7 -.8z');
 $('sparks').appendChild(p);
 const ang=(i/10)*Math.PI*2;
 sparks.push({el:p,dx:Math.cos(ang)*(120+(i%3)*26),dy:Math.sin(ang)*(96+(i%3)*22)});
}
// názov po písmenkách
const word='Neprezraď!';
const h1=$('h1');const letters=[];
[...word].forEach((ch,i)=>{
 const s=document.createElement('span');s.textContent=ch;
 if(i===0)s.className='lt'; if(i===word.length-1)s.className='pk';
 h1.appendChild(s);letters.push(s);
});
// zakázané slová: vyskočia a preškrtnú sa
const words=[
 {el:$('w1'),pop:1.15,cross:1.72,rot:-4},
 {el:$('w2'),pop:1.68,cross:2.25,rot:3},
 {el:$('w3'),pop:2.21,cross:2.78,rot:-3},
];
words.forEach(w=>{w.lines=w.el.querySelectorAll('i');});
function renderAt(t){
 $('fadeblack').style.opacity=String(1-seg(t,0,0.55));
 const out=eIO(seg(t,6.3,7.0));
 $('intro').style.opacity=String(1-out);
 $('world').style.transform=`scale(${1+out*0.13}) translateY(${-out*16}px)`;
 const rin=seg(t,0.1,1.1);
 $('rays').style.opacity=String(rin*0.95);
 $('rays').style.transform=`rotate(${-4+t*1.6}deg) scale(${0.92+rin*0.08+t*0.008})`;
 $('glow').style.opacity=String(rin*(0.85+Math.sin(t*2.2)*0.12));
 $('glow').style.transform=`scale(${0.9+rin*0.1+Math.sin(t*2.2)*0.02})`;
 doodles.forEach(d=>{const v=eBack(seg(t,d.delay,d.delay+0.55));
  d.el.style.opacity=String(clamp(v*1.6)*0.9);
  d.el.style.transform=`translate(${d.x}px,${d.y+Math.sin(t*1.3+d.ph)*7}px) rotate(${d.rot+Math.sin(t+d.ph)*9}deg) scale(${d.s*Math.max(0.01,v)})`;});
 // výstražné pásky vletia z bokov
 const tt=eBack(seg(t,0.3,1.05)), tb=eBack(seg(t,0.45,1.2));
 $('tapeTop').style.opacity=String(clamp(tt*1.8));
 $('tapeTop').style.transform=`translateX(${lerp(-380,0,tt)}px) rotate(-4deg)`;
 $('tapeBot').style.opacity=String(clamp(tb*1.8)*(1-out));
 $('tapeBot').style.transform=`translateX(${lerp(380,0,tb)}px) rotate(3deg)`;
 const camIn=eOut(seg(t,0,1.6)), camOut=seg(t,4.6,6.3);
 $('scene').style.transform=`scale(${lerp(0.88,1.0,camIn)-camOut*0.06}) translateY(${lerp(24,-4,camIn)-camOut*12}px)`;
 // zámok: pád zhora so squashom, dýchanie, trasenie pri slovách, poskok pri Pssst
 const drop=eBack(seg(t,0.12,1.0));
 let ly=lerp(-430,0,drop), lrot=lerp(-9,0,drop);
 const shakeAmp=(t>1.7&&t<3.15)?Math.sin((t-1.7)*34)*2.6*seg(t,1.7,1.95)*(1-seg(t,2.95,3.15)):0;
 const hop=t>3.15?Math.abs(Math.sin((t-3.15)*5.4))*-10*seg(t,3.15,3.5):0;
 ly+=hop;
 $('lock').setAttribute('transform',`translate(0 ${ly}) rotate(${lrot+shakeAmp+Math.sin(t*2.2)*0.8} 195 300)`);
 const squash=(t>0.78&&t<1.25)?Math.sin(seg(t,0.78,1.25)*Math.PI)*0.13:0;
 const breathe=Math.sin(t*2.6)*0.018;
 $('lockSquash').setAttribute('transform',
  `translate(195 392) scale(${1+squash+breathe} ${1-squash-breathe}) translate(-195 -392)`);
 $('lockShadow').setAttribute('opacity',String(0.35+0.65*clamp(drop)));
 // oblúk zámku: pootvorí sa a zacvakne pri Pssst
 const click=Math.sin(seg(t,3.05,3.75)*Math.PI)*-8;
 $('shackle').setAttribute('transform',`rotate(${click} 138 222)`);
 // oči sledujú slová: vľavo, vpravo, vľavo dole, potom na diváka
 let px=0,py=0;
 if(t>1.15&&t<1.68){px=-4.5;py=-1.5;}
 else if(t>=1.68&&t<2.21){px=4.5;py=-1.5;}
 else if(t>=2.21&&t<3.15){px=-4;py=2.5;}
 else if(t>=3.15){px=Math.sin(t*1.7)*2;py=-0.5;}
 $('pupils').setAttribute('transform',`translate(${px} ${py})`);
 const blink=(t>1.45&&t<1.61)||(t>4.85&&t<5.01)||(t>5.95&&t<6.09);
 $('lids').setAttribute('opacity',blink?'1':'0');
 // ruky: mávanie „nie nie" pri trasení, prst na ústach pri Pssst
 const wag=(t>1.7&&t<3.15)?Math.sin((t-1.7)*16)*16:Math.sin(t*2.6)*4;
 $('armL').setAttribute('transform',`rotate(${wag} 118 300)`);
 $('armR').setAttribute('transform',`rotate(${-wag} 272 300)`);
 const fing=eBack(seg(t,3.2,3.75));
 $('finger').setAttribute('opacity',String(clamp(fing*1.8)));
 $('finger').setAttribute('transform',`translate(${lerp(46,0,fing)} ${lerp(30,0,fing)})`);
 // zakázané slová
 words.forEach((w,i)=>{
  const v=eBack(seg(t,w.pop,w.pop+0.55));
  const bob=Math.sin(t*2.4+i*2.1)*5;
  w.el.style.opacity=String(clamp(v*1.8));
  w.el.style.transform=`translateY(${lerp(34,0,v)+bob*clamp(v)}px) rotate(${w.rot+Math.sin(t*1.9+i)*2}deg) scale(${Math.max(0.05,v)})`;
  const c1=eOut(seg(t,w.cross,w.cross+0.34)), c2=eOut(seg(t,w.cross+0.14,w.cross+0.48));
  w.lines[0].style.transform=`scaleX(${c1}) rotate(-7deg)`;
  w.lines[0].style.transformOrigin='left center';
  w.lines[1].style.transform=`scaleX(${c2}) rotate(7deg)`;
  w.lines[1].style.transformOrigin='right center';
 });
 // Pssst bublina
 const pv=eBack(seg(t,3.25,3.9));
 $('pssst').style.opacity=String(clamp(pv*1.8));
 $('pssst').style.transform=`translateX(-50%) translateY(${lerp(36,0,pv)+Math.sin(t*3)*3*clamp(pv)}px) scale(${Math.max(0.05,pv)}) rotate(${lerp(-6,-2,pv)}deg)`;
 // iskry + rázová vlna + konfety pri Pssst
 sparks.forEach((s,i)=>{
  const v=seg(t,3.3+i*0.03,4.15+i*0.03);
  s.el.setAttribute('transform',`translate(${195+s.dx*eOut(v)} ${300+s.dy*eOut(v)}) rotate(${v*160}) scale(${0.4+v*0.9})`);
  s.el.setAttribute('opacity',String(t<3.3?0:Math.sin(clamp(v)*Math.PI)));
 });
 const rv=seg(t,3.3,4.2);
 $('ring').style.opacity=String(t<3.3?0:(1-rv)*0.85);
 $('ring').style.transform=`scale(${0.35+rv*2.6})`;
 confs.forEach(c=>{const v=seg(t,3.3+c.delay,4.6+c.delay);
  const x=195+c.dx*eOut(v), y=330+c.dy*eOut(v)+v*v*230;
  c.el.style.transform=`translate(${x}px,${y}px) rotate(${c.rot*v}deg)`;
  c.el.style.opacity=String(t<3.3?0:clamp(Math.min(v*6,(1-v)*3)));});
 // názov po písmenkách (od 3,6 s, celý do ~4,35 s), podtitulok, sweep
 letters.forEach((s,i)=>{const v=seg(t,3.6+i*0.045,4.1+i*0.045);const e=eBack(v);
  s.style.opacity=String(clamp(v*2.2));
  s.style.transform=`translateY(${lerp(58,0,e)}px) scale(${lerp(0.4,1,e)}) rotate(${lerp(-9,0,e)}deg)`;});
 const sv=eOut(seg(t,4.4,5.0));
 $('sub').style.opacity=String(sv);
 $('sub').style.transform=`translateY(${lerp(20,0,sv)}px)`;
 const sw=seg(t,4.95,5.95);
 $('sweep').style.opacity=String(Math.sin(sw*Math.PI)*0.9);
 $('sweep').style.transform=`translateX(${lerp(-160,560,sw)}px) skewX(-14deg)`;
 $('skip').style.opacity=String(seg(t,4.7,5.3)*0.85*(1-out));
}
let manual=false;const t0=performance.now();
function frame(){if(manual)return;const t=(performance.now()-t0)/1000;renderAt(t);
 if(t<7.1)raf=requestAnimationFrame(frame);}
raf=requestAnimationFrame(frame);
$('intro').addEventListener('pointerdown',()=>{manual=true;renderAt(7.0);});
    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="np4-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#2b0403' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
