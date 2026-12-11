// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro Chameleón v4 (Daniel schválil video 11. 12. 2026) — portované z preview
 *  intro-animacie-v4, CSS zapuzdrené pod .ch-intro, názov drží 2+ s,
 *  ťuknutím sa preskočí, animujú sa len transform a opacity. */
const CSS = `.ch-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#052e16}.ch-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#dcfce7,#bbf7d0);padding:70px 24px;color:#052e16}.ch-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(5,46,22,.18);margin-bottom:16px;font-weight:800}.ch-intro /* ===== Intro Chameleón v4 =====
   Príbeh ako schválená v3 (chameleón na konári mení farbu,.ch-intro mucha pri
   ňufáku,.ch-intro lesklý jazyk ju prilepí a vtiahne),.ch-intro dotiahnuté: filmový
   nástup z čiernej,.ch-intro dlhší čas na názov,.ch-intro outro do hry.
   Animujú sa LEN transform a opacity (farba = crossfade farebných
   vrstiev),.ch-intro žiadne blur filtre na pohyblivých prvkoch. */
.intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(125% 74% at 50% 30%,#bbf7d0 0%,#4ade80 38%,#15803d 76%,#052e16 112%)}.ch-intro .rays{position:absolute;left:50%;top:330px;width:980px;height:980px;margin:-490px 0 0 -490px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,210,.16) 0 6deg,transparent 6deg 14deg);
 -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 66%);
 mask-image:radial-gradient(circle,#000 0%,transparent 66%)}.ch-intro .glow{position:absolute;left:50%;top:330px;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(254,249,195,.6),rgba(74,222,128,.25) 48%,transparent 70%)}.ch-intro .leaf{position:absolute;pointer-events:none;will-change:transform,opacity;backface-visibility:hidden}.ch-intro .leaf svg{display:block}.ch-intro #ch-spores{position:absolute;inset:0;pointer-events:none}.ch-intro #ch-spores span{position:absolute;left:0;top:0;border-radius:50%;background:rgba(254,249,195,.9);backface-visibility:hidden}.ch-intro #ch-world{position:absolute;inset:0;will-change:transform,opacity;backface-visibility:hidden}.ch-intro .scene{position:absolute;left:0;right:0;top:118px;height:430px;will-change:transform;backface-visibility:hidden}.ch-intro .scene svg{width:100%;height:auto;overflow:visible;display:block}.ch-intro .ring{position:absolute;left:50%;top:330px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 border:4px solid rgba(254,240,138,.95);pointer-events:none;will-change:transform,opacity;opacity:0}.ch-intro #ch-confetti{position:absolute;inset:0;pointer-events:none}.ch-intro #ch-confetti span{position:absolute;left:0;top:0;backface-visibility:hidden}.ch-intro .title{position:absolute;left:0;right:0;top:566px;text-align:center;z-index:8;will-change:transform,opacity}.ch-intro .title h1{font-size:53px;font-weight:900;letter-spacing:.01em;color:#052e16;line-height:1.05;
 text-shadow:0 4px 0 rgba(255,255,255,.55),0 10px 26px rgba(5,46,22,.4)}.ch-intro .title h1 span{display:inline-block;opacity:0;will-change:transform,opacity}.ch-intro .title .lt{color:#15803d}.ch-intro .title .pk{color:#ec4899}.ch-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#14532d;opacity:0;will-change:transform,opacity;
 text-shadow:0 2px 0 rgba(255,255,255,.4)}.ch-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.34),transparent)}.ch-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(2,24,12,.5) 100%);pointer-events:none}.ch-intro .fadeblack{position:absolute;inset:0;background:#02180c;pointer-events:none;will-change:opacity}.ch-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#052e16;opacity:0}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
 <div class="fake-game"><div class="card">🦎 Chameleón</div><div class="card">Lobby…</div></div>
 <div class="intro" id="ch-intro">
  <div class="rays" id="ch-rays"></div>
  <div class="glow" id="ch-glow"></div>
  <div id="ch-leaves"></div>
  <div id="ch-spores"></div>
  <div id="ch-world">
   <div class="scene" id="ch-scene">
    <svg id="ch-chamSvg" viewBox="0 0 390 430" aria-hidden="true">
      <defs>
        <linearGradient id="ch-branchG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#a16207"/><stop offset=".55" stop-color="#713f12"/><stop offset="1" stop-color="#422006"/>
        </linearGradient>
        <radialGradient id="ch-eyeG" cx=".38" cy=".34" r=".85">
          <stop offset="0" stop-color="#fff"/><stop offset=".75" stop-color="#fef9c3"/><stop offset="1" stop-color="#fde68a"/>
        </radialGradient>
        <linearGradient id="ch-tongueG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#f472b6"/><stop offset=".6" stop-color="#ec4899"/><stop offset="1" stop-color="#f9a8d4"/>
        </linearGradient>
        <radialGradient id="ch-bulbG" cx=".35" cy=".3" r=".9">
          <stop offset="0" stop-color="#fbcfe8"/><stop offset=".55" stop-color="#f472b6"/><stop offset="1" stop-color="#db2777"/>
        </radialGradient>
      </defs>
      <g id="ch-branchG2">
        <path d="M-10 356 C 110 330, 260 336, 400 306 L400 336 C 260 368, 110 364, -10 388 Z" fill="url(#branchG)"/>
        <path d="M30 352 C 140 334, 270 336, 380 314" stroke="#ca8a04" stroke-width="5" fill="none" stroke-linecap="round" opacity=".65"/>
        <path d="M318 330 q34 -30 62 -26 q-14 34 -62 26z" fill="#16a34a"/>
        <path d="M52 350 q-30 -26 -54 -20 q16 30 54 20z" fill="#15803d"/>
      </g>
      <g id="ch-chamHero"><g id="ch-chamBody">
        <path d="M96 300 C 48 306, 22 282, 30 254 C 37 230, 66 224, 80 240 C 92 254, 84 274, 68 274 C 56 274, 50 262, 58 254" fill="none" stroke="#15803d" stroke-width="21" stroke-linecap="round"/>
        <path d="M96 300 C 48 306, 22 282, 30 254 C 37 230, 66 224, 80 240 C 92 254, 84 274, 68 274 C 56 274, 50 262, 58 254" fill="none" stroke="#22c55e" stroke-width="15" stroke-linecap="round"/>
        <path fill="#15803d" d="M128 292 C 116 318, 118 338, 132 352 L150 344 C 140 330, 142 312, 152 300 Z"/>
        <path d="M126 352 q16 12 34 4 M132 358 q14 8 28 0" stroke="#14532d" stroke-width="7" fill="none" stroke-linecap="round"/>
        <path fill="#22c55e" d="M84 302 C 74 226, 118 158, 188 146 C 246 136, 292 158, 306 196 C 316 224, 306 252, 284 268 C 236 302, 150 320, 108 314 C 92 312, 86 310, 84 302 Z"/>
        <path fill="#22c55e" d="M238 208 C 232 158, 254 112, 288 104 C 316 98, 336 122, 334 152 C 333 172, 326 190, 314 202 L300 216 C 286 228, 262 230, 250 222 C 242 217, 239 214, 238 208 Z"/>
        <!-- farebné vrstvy na morph (crossfade opacity) -->
        <g id="ch-tintTeal" opacity="0">
          <path fill="#2dd4bf" d="M84 302 C 74 226, 118 158, 188 146 C 246 136, 292 158, 306 196 C 316 224, 306 252, 284 268 C 236 302, 150 320, 108 314 C 92 312, 86 310, 84 302 Z"/>
          <path fill="#2dd4bf" d="M238 208 C 232 158, 254 112, 288 104 C 316 98, 336 122, 334 152 C 333 172, 326 190, 314 202 L300 216 C 286 228, 262 230, 250 222 C 242 217, 239 214, 238 208 Z"/>
        </g>
        <g id="ch-tintPurple" opacity="0">
          <path fill="#a855f7" d="M84 302 C 74 226, 118 158, 188 146 C 246 136, 292 158, 306 196 C 316 224, 306 252, 284 268 C 236 302, 150 320, 108 314 C 92 312, 86 310, 84 302 Z"/>
          <path fill="#a855f7" d="M238 208 C 232 158, 254 112, 288 104 C 316 98, 336 122, 334 152 C 333 172, 326 190, 314 202 L300 216 C 286 228, 262 230, 250 222 C 242 217, 239 214, 238 208 Z"/>
        </g>
        <g id="ch-tintOrange" opacity="0">
          <path fill="#f97316" d="M84 302 C 74 226, 118 158, 188 146 C 246 136, 292 158, 306 196 C 316 224, 306 252, 284 268 C 236 302, 150 320, 108 314 C 92 312, 86 310, 84 302 Z"/>
          <path fill="#f97316" d="M238 208 C 232 158, 254 112, 288 104 C 316 98, 336 122, 334 152 C 333 172, 326 190, 314 202 L300 216 C 286 228, 262 230, 250 222 C 242 217, 239 214, 238 208 Z"/>
        </g>
        <path fill="#bbf7d0" opacity=".9" d="M112 300 C 150 268, 232 262, 282 268 C 240 300, 156 316, 118 310 C 108 308, 106 306, 112 300 Z"/>
        <path fill="#15803d" opacity=".75" d="M140 162 C 132 204, 132 252, 144 296 L168 292 C 158 248, 158 202, 166 158 Z"/>
        <path fill="#15803d" opacity=".75" d="M198 148 C 192 196, 194 250, 206 292 L230 284 C 220 240, 220 194, 226 150 Z"/>
        <circle fill="#bbf7d0" cx="182" cy="210" r="13" opacity=".8"/>
        <circle fill="#bbf7d0" cx="248" cy="196" r="10" opacity=".8"/>
        <circle fill="#bbf7d0" cx="120" cy="238" r="9" opacity=".8"/>
        <path fill="#15803d" d="M112 196 l-16 -22 26 8 M140 166 l-10 -27 24 14 M176 150 l-4 -29 20 18 M214 144 l2 -29 16 22 M248 150 l9 -27 12 25"/>
        <path fill="#15803d" opacity=".85" d="M252 140 C 262 112, 288 98, 308 108 C 292 112, 276 126, 268 148 Z"/>
        <path fill="#bbf7d0" d="M262 222 C 282 214, 302 206, 314 198 C 308 220, 288 232, 268 230 Z"/>
        <ellipse id="ch-throat" fill="#bbf7d0" cx="272" cy="226" rx="20" ry="13"/>
        <path d="M272 204 C 292 200, 308 198, 322 200" stroke="#14532d" stroke-width="5" fill="none" stroke-linecap="round"/>
        <circle cx="322" cy="200" r="4" fill="#14532d"/>
        <circle cx="316" cy="182" r="3.4" fill="#14532d"/>
        <circle fill="#15803d" cx="272" cy="158" r="31"/>
        <circle cx="272" cy="158" r="24" fill="url(#eyeG)"/>
        <g id="ch-pupil"><circle cx="278" cy="152" r="10.5" fill="#1c1917"/><circle cx="282" cy="148" r="3.6" fill="#fff"/></g>
        <path id="ch-eyelid" fill="#22c55e" opacity="0" d="M241 158 a31 31 0 0 1 62 0 Z"/>
        <path fill="#15803d" d="M238 282 C 232 310, 236 332, 252 346 L270 336 C 258 322, 258 302, 266 288 Z"/>
        <path d="M246 346 q18 12 36 2 M254 354 q14 8 28 -2" stroke="#14532d" stroke-width="7" fill="none" stroke-linecap="round"/>
        <ellipse id="ch-mouthOpen" cx="318" cy="202" rx="10" ry="7" fill="#7f1d3a" transform="rotate(-8 318 202)" opacity="0"/>
        <g id="ch-tongueGroup" opacity="0">
          <path id="ch-tongueShadow" d="M322 200 Q340 196 358 184" stroke="rgba(5,46,22,.28)" stroke-width="22" fill="none" stroke-linecap="round" transform="translate(2,5)"/>
          <path id="ch-tongueOutline" d="M322 200 Q340 196 358 184" stroke="#be185d" stroke-width="20" fill="none" stroke-linecap="round"/>
          <path id="ch-tongueCore" d="M322 200 Q340 196 358 184" stroke="url(#tongueG)" stroke-width="15.5" fill="none" stroke-linecap="round"/>
          <path id="ch-tongueShine" d="M322 200 Q340 196 358 184" stroke="rgba(255,255,255,.75)" stroke-width="5" fill="none" stroke-linecap="round" transform="translate(-2,-4.5)"/>
          <g id="ch-tongueBulb">
            <ellipse cx="0" cy="0" rx="16" ry="13.5" fill="url(#bulbG)"/>
            <ellipse cx="-4" cy="-4" rx="5" ry="3.4" fill="rgba(255,255,255,.85)"/>
          </g>
        </g>
      </g></g>
      <g id="ch-fly" opacity="0">
        <g id="ch-flyBody" transform="translate(362,176) scale(1.55)">
          <ellipse id="ch-wingL" cx="-9" cy="-13" rx="15" ry="7" fill="rgba(255,255,255,.82)"/>
          <ellipse id="ch-wingR" cx="10" cy="-13" rx="15" ry="7" fill="rgba(255,255,255,.65)"/>
          <ellipse cx="0" cy="0" rx="14" ry="10" fill="#44403c"/>
          <path d="M-6 -9 q3 9 0 18 M3 -10 q3 10 0 20" stroke="#a8a29e" stroke-width="3" fill="none"/>
          <circle cx="13" cy="-3" r="7" fill="#292524"/>
          <circle cx="15" cy="-5" r="3.4" fill="#dc2626"/>
          <path d="M-6 9 l-7 9 M2 10 l-2 11 M9 8 l5 9" stroke="#292524" stroke-width="2.6" stroke-linecap="round"/>
        </g>
      </g>
      <g id="ch-sparkles" fill="#fef08a" opacity="0">
        <path d="M348 150 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z"/>
        <path d="M374 196 l2.4 6.4 6.4 2.4 -6.4 2.4 -2.4 6.4 -2.4 -6.4 -6.4 -2.4 6.4 -2.4z"/>
        <circle cx="338" cy="176" r="3.2"/><circle cx="366" cy="158" r="2.6"/>
      </g>
    </svg>
   </div>
   <div class="ring" id="ch-ring"></div>
   <div id="ch-confetti"></div>
   <div class="title" id="ch-title"><h1 id="ch-h1"></h1><p class="sub" id="ch-sub">Niekto medzi vami blafuje…</p></div>
  </div>
  <div class="sweep" id="ch-sweep"></div>
  <div class="vignette"></div>
  <div class="fadeblack" id="ch-fadeblack"></div>
  <p class="skip" id="ch-skip">Ťukni pre preskočenie</p>
 </div>
</div>`

export function ChameleonIntro({ onDone }: { onDone: () => void }) {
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
const $=id=>root.querySelector('#ch-'+id);
const clamp=v=>Math.max(0,Math.min(1,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,v)=>a+(b-a)*v;
const eOut=v=>1-Math.pow(1-v,3), eIn=v=>v*v*v, eIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const eBack=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
// listy
const leafDefs=[
 {x:-78,y:-36,w:230,c:'#166534',flip:1,ph:0,op:1},
 {x:268,y:52,w:210,c:'#22c55e',flip:-1,ph:1.7,op:1},
 {x:-96,y:610,w:190,c:'#166534',flip:1,ph:3.1,op:.85},
 {x:308,y:690,w:170,c:'#22c55e',flip:-1,ph:4.4,op:.7}];
const leafEls=leafDefs.map(d=>{
 const el=document.createElement('div');el.className='leaf';
 el.innerHTML=`<svg width="${d.w}" height="${d.w*0.8}" viewBox="0 0 200 160"><path d="M100 0 C150 40 160 110 100 160 C40 110 50 40 100 0Z" fill="${d.c}"/><path d="M100 8 L100 152" stroke="rgba(5,46,22,.35)" stroke-width="4" fill="none"/></svg>`;
 el.style.left=d.x+'px';el.style.top=d.y+'px';el.style.opacity=d.op;
 $('leaves').appendChild(el);return el;});
// spóry / peľ
const spores=[];
for(let i=0;i<20;i++){
 const el=document.createElement('span');const z=4+(i*7)%9;
 el.style.width=z+'px';el.style.height=z+'px';$('spores').appendChild(el);
 spores.push({el,x:(i*43+7)%100/100*390,y0:700-(i*37)%240,drift:((i*29)%71)-35,delay:(i%8)*0.45,speed:70+(i%5)*14});
}
// konfety po chytení muchy
const confCols=['#fef08a','#f9a8d4','#4ade80','#fff','#fde68a'];
const confs=[];
for(let i=0;i<40;i++){
 const el=document.createElement('span');const w=6+(i*13)%8;
 el.style.width=w+'px';el.style.height=(w*0.55)+'px';el.style.background=confCols[i%5];el.style.borderRadius='2px';
 $('confetti').appendChild(el);
 const ang=(i/40)*Math.PI*2+((i*37)%10)/22, dist=90+((i*53)%150);
 confs.push({el,dx:Math.cos(ang)*dist,dy:Math.sin(ang)*dist*0.72,rot:((i*97)%540)-270,delay:(i%6)*0.02});
}
// názov po písmenkách
const word='Chameleón';
const h1=$('h1');const letters=[];
[...word].forEach((ch,i)=>{
 const s=document.createElement('span');s.textContent=ch;
 if(i===0)s.className='lt'; if(i===word.length-1)s.className='pk';
 h1.appendChild(s);letters.push(s);
});
const M={x:322,y:200}, H={x:362,y:176}; // ústa / mucha pri ňufáku
function flyPos(t){
 if(t<0.95)return null;
 if(t<2.55){const v=eOut(seg(t,0.95,2.55));
  return{x:lerp(452,H.x,v)+Math.sin(v*9)*14*(1-v),
         y:lerp(64,H.y,v)+Math.sin(v*13)*10*(1-v)-Math.sin(v*Math.PI)*26,
         rot:lerp(24,-8,v),s:lerp(0.8,1,v),op:seg(t,0.95,1.2)};}
 if(t<2.92){const w=t-2.55;
  return{x:H.x+Math.sin(w*22)*2.2,y:H.y+Math.sin(w*17)*2.6,rot:-8+Math.sin(w*20)*5,s:1,op:1};}
 return null;
}
function tongueTip(t){
 if(t<2.92||t>3.82)return null;
 if(t<3.14){const v=eOut(seg(t,2.92,3.14));
  return{x:lerp(M.x,H.x,v),y:lerp(M.y,H.y,v)-Math.sin(v*Math.PI)*7,ext:v,stick:0,retract:0};}
 if(t<3.34)return{x:H.x,y:H.y,ext:1,stick:seg(t,3.14,3.24),retract:0};
 const v=eIn(seg(t,3.34,3.82));
 return{x:lerp(H.x,M.x,v),y:lerp(H.y,M.y,v)-Math.sin(v*Math.PI)*5,ext:1-v,stick:1,retract:v};
}
const paths=['tongueShadow','tongueOutline','tongueCore','tongueShine'].map($);
function renderAt(t){
 // filmový nástup / outro
 $('fadeblack').style.opacity=String(1-seg(t,0,0.55));
 const out=eIO(seg(t,6.15,6.9));
 $('intro').style.opacity=String(1-out);
 $('world').style.transform=`scale(${1+out*0.13}) translateY(${-out*16}px)`;
 const rin=seg(t,0.1,1.1);
 $('rays').style.opacity=String(rin*0.95);
 $('rays').style.transform=`rotate(${-4+t*1.6}deg) scale(${0.92+rin*0.08+t*0.008})`;
 $('glow').style.opacity=String(rin*(0.85+Math.sin(t*2.2)*0.12));
 $('glow').style.transform=`scale(${0.9+rin*0.1+Math.sin(t*2.2)*0.02})`;
 leafEls.forEach((el,i)=>{const d=leafDefs[i];
  el.style.transform=`scaleX(${d.flip}) rotate(${Math.sin(t*1.1+d.ph)*3.2}deg)`;});
 spores.forEach(s=>{const lt=t-s.delay;const yy=s.y0-((lt*s.speed)%640+640)%640;
  const xx=s.x+s.drift*Math.sin(lt*0.7);
  const op=lt<0?0:clamp(Math.min(lt/0.6,(640-(s.y0-yy))/140))*0.85;
  s.el.style.transform=`translate(${xx}px,${yy}px)`;s.el.style.opacity=String(op);});
 // kamera scény
 const camIn=eOut(seg(t,0,1.6)), camOut=seg(t,4.4,6.15);
 $('scene').style.transform=`translateX(-7px) scale(${lerp(0.86,1.0,camIn)-camOut*0.07}) translateY(${lerp(26,-4,camIn)-camOut*14}px)`;
 // hrdina: vstup + dýchanie + poskok po chytení
 const hi=eBack(seg(t,0.15,1.05));
 const hop=t>3.82?Math.sin(seg(t,3.82,4.35)*Math.PI)*-14:0;
 $('chamHero').setAttribute('transform',
  `translate(${lerp(-250,0,hi)} ${lerp(34,0,hi)+hop}) rotate(${lerp(-7,0,hi)} 190 300) scale(${lerp(0.8,1,hi)} )`);
 const br=t>1.05?Math.sin((t-1.05)*4.2)*0.5+0.5:0;
 $('chamBody').setAttribute('transform',
  `translate(190 280) scale(${1+br*0.015} ${1-br*0.015}) translate(-190 -280) translate(0 ${br*2})`);
 // farba: zelená -> tyrkys -> fialová -> oranžový záblesk -> zelená
 $('tintTeal').setAttribute('opacity',String(seg(t,1.25,1.95)*(1-seg(t,2.15,2.8))));
 $('tintPurple').setAttribute('opacity',String(seg(t,2.15,2.8)*(1-seg(t,3.5,4.25))));
 $('tintOrange').setAttribute('opacity',String(seg(t,3.14,3.4)*(1-seg(t,3.5,4.25))*0.85));
 // mucha + jazyk (príbeh v3)
 const fp=flyPos(t), tip=tongueTip(t);
 const fly=$('fly'), flyBody=$('flyBody');
 const flutter=Math.sin(t*90)*0.45;
 const caught=t>=3.14&&t<=3.82;
 $('wingL').setAttribute('transform',`rotate(${caught?-20:-28-flutter*30} -9 -13) scale(1 ${caught?0.35:1-Math.abs(flutter)*0.5})`);
 $('wingR').setAttribute('transform',`rotate(${caught?20:28+flutter*30} 10 -13) scale(1 ${caught?0.35:1-Math.abs(flutter)*0.5})`);
 if(fp){fly.setAttribute('opacity',String(fp.op));
  flyBody.setAttribute('transform',`translate(${fp.x} ${fp.y}) rotate(${fp.rot}) scale(${1.55*fp.s})`);}
 if(tip){
  $('tongueGroup').setAttribute('opacity','1');
  $('mouthOpen').setAttribute('opacity',String(Math.min(1,tip.ext*2)));
  const cx=(M.x+tip.x)/2, cy=(M.y+tip.y)/2+6*tip.ext;
  const d=`M${M.x} ${M.y} Q${cx} ${cy} ${tip.x} ${tip.y}`;
  paths.forEach(p=>p.setAttribute('d',d));
  const bs=0.55+0.55*tip.ext+tip.stick*0.18;
  $('tongueBulb').setAttribute('transform',`translate(${tip.x} ${tip.y}) scale(${bs})`);
  if(t>=3.14){fly.setAttribute('opacity','1');
   const shrink=1-tip.retract*0.75;
   flyBody.setAttribute('transform',`translate(${tip.x+6} ${tip.y-4}) rotate(${-8-tip.retract*24}) scale(${1.55*shrink})`);
   $('sparkles').setAttribute('opacity',String(Math.sin(seg(t,3.14,3.95)*Math.PI)*0.95));}
 }else{
  $('tongueGroup').setAttribute('opacity','0');
  $('mouthOpen').setAttribute('opacity','0');
  $('sparkles').setAttribute('opacity','0');
  if(t>3.82)fly.setAttribute('opacity','0');
 }
 // prehltnutie
 const gulp=t>3.75?Math.sin(seg(t,3.75,4.6)*Math.PI):0;
 $('throat').setAttribute('transform',`translate(272 226) scale(${1+gulp*0.35} ${1+gulp*0.55}) translate(-272 -226)`);
 // oko sleduje muchu, žmurkanie
 let px=2,py=1;
 if(fp){px=clamp((fp.x-272)/90)*8;py=clamp((fp.y-158)/90)*7-2;}
 else if(t<0.95){px=3;py=-4;}
 $('pupil').setAttribute('transform',`translate(${px} ${py})`);
 const blink=(t>1.62&&t<1.78)||(t>4.72&&t<4.88)||(t>5.9&&t<6.04);
 $('eyelid').setAttribute('opacity',blink?'1':'0');
 // rázová vlna + konfety pri chytení
 const rv=seg(t,3.14,4.05);
 $('ring').style.opacity=String(t<3.14?0:(1-rv)*0.85);
 $('ring').style.transform=`translate(165px,-36px) scale(${0.35+rv*2.6})`;
 confs.forEach(c=>{const v=seg(t,3.82+c.delay,5.1+c.delay);
  const x=195+c.dx*eOut(v), y=300+c.dy*eOut(v)+v*v*230;
  c.el.style.transform=`translate(${x}px,${y}px) rotate(${c.rot*v}deg)`;
  c.el.style.opacity=String(t<3.82?0:clamp(Math.min(v*6,(1-v)*3)));});
 // názov po písmenkách (od 3,7 s), podtitulok, sweep
 letters.forEach((s,i)=>{const v=seg(t,3.7+i*0.055,4.25+i*0.055);const e=eBack(v);
  s.style.opacity=String(clamp(v*2.2));
  s.style.transform=`translateY(${lerp(58,0,e)}px) scale(${lerp(0.4,1,e)}) rotate(${lerp(-9,0,e)}deg)`;});
 const sv=eOut(seg(t,4.5,5.1));
 $('sub').style.opacity=String(sv);
 $('sub').style.transform=`translateY(${lerp(20,0,sv)}px)`;
 const sw=seg(t,4.95,6.0);
 $('sweep').style.opacity=String(Math.sin(sw*Math.PI)*0.9);
 $('sweep').style.transform=`translateX(${lerp(-160,560,sw)}px) skewX(-14deg)`;
 $('skip').style.opacity=String(seg(t,4.6,5.2)*0.8*(1-out));
}
let manual=false;const t0=performance.now();
function frame(){if(manual)return;const t=(performance.now()-t0)/1000;renderAt(t);
 if(t<7.0)raf=requestAnimationFrame(frame);}
raf=requestAnimationFrame(frame);
$('intro').addEventListener('pointerdown',()=>{manual=true;renderAt(6.9);});
    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="ch-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#052e16' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
