// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro Hádaj kto v4 (Daniel schválil video 11. 12. 2026) — portované
 *  z preview intro-animacie-v4, CSS zapuzdrené pod .hk4-intro, názov
 *  drží 2+ s, ťuknutím sa preskočí, animujú sa len transform a opacity. */
const CSS = `.hk4-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#4a0e3a}.hk4-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#ffe4f4,#ffd0ec);padding:70px 24px;color:#4a0e3a}.hk4-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(74,14,58,.18);margin-bottom:16px;font-weight:800}.hk4-intro .intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(125% 74% at 50% 30%,#f06bb8 0%,#c2268a 40%,#7c1459 74%,#2b0722 112%)}.hk4-intro .rays{position:absolute;left:50%;top:322px;width:980px;height:980px;margin:-490px 0 0 -490px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.12) 0 6deg,transparent 6deg 14deg);
 -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 66%);
 mask-image:radial-gradient(circle,#000 0%,transparent 66%)}.hk4-intro .glow{position:absolute;left:50%;top:322px;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(255,214,245,.55),rgba(240,107,184,.22) 48%,transparent 70%)}.hk4-intro .doodle{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity;backface-visibility:hidden}.hk4-intro .doodle svg{display:block}.hk4-intro #hk4-world{position:absolute;inset:0;will-change:transform,opacity;backface-visibility:hidden}.hk4-intro .scene{position:absolute;left:0;right:0;top:76px;height:482px;will-change:transform;backface-visibility:hidden}.hk4-intro .scene svg{width:100%;height:auto;overflow:visible;display:block}.hk4-intro .ring{position:absolute;left:50%;top:326px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 border:4px solid rgba(253,224,71,.95);pointer-events:none;will-change:transform,opacity;opacity:0}.hk4-intro #hk4-confetti{position:absolute;inset:0;pointer-events:none}.hk4-intro #hk4-confetti span{position:absolute;left:0;top:0;backface-visibility:hidden}.hk4-intro .bubble{position:absolute;z-index:6;padding:9px 18px;border-radius:999px;font-size:21px;font-weight:900;color:#fff;
 opacity:0;will-change:transform,opacity;backface-visibility:hidden;box-shadow:0 8px 20px rgba(43,7,34,.35)}.hk4-intro .bubble:after{content:"";position:absolute;left:26px;bottom:-8px;border:9px solid transparent;border-top-color:inherit;border-bottom:0}.hk4-intro #hk4-bYes{left:26px;top:120px;background:#22c55e;border-color:#22c55e}.hk4-intro #hk4-bNo{right:26px;top:196px;background:#ef4444;border-color:#ef4444}.hk4-intro .title{position:absolute;left:0;right:0;top:584px;text-align:center;z-index:8;will-change:transform,opacity}.hk4-intro .title h1{font-size:62px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.05;
 text-shadow:0 4px 0 rgba(43,7,34,.4),0 10px 26px rgba(43,7,34,.5)}.hk4-intro .title h1 span{display:inline-block;opacity:0;will-change:transform,opacity}.hk4-intro .title .lt{color:#fde047}.hk4-intro .title .pk{color:#f9a8d4}.hk4-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#ffe4f4;opacity:0;will-change:transform,opacity;
 text-shadow:0 2px 0 rgba(43,7,34,.4)}.hk4-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.34),transparent)}.hk4-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(43,7,34,.52) 100%);pointer-events:none}.hk4-intro .fadeblack{position:absolute;inset:0;background:#2b0722;pointer-events:none;will-change:opacity}.hk4-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#ffe4f4;opacity:0}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
 <div class="fake-game"><div class="card">🕵️ Hádaj kto</div><div class="card">Lobby…</div></div>
 <div class="intro" id="hk4-intro">
  <div class="rays" id="hk4-rays"></div>
  <div class="glow" id="hk4-glow"></div>
  <div id="hk4-doodles"></div>
  <div id="hk4-world">
   <div class="scene" id="hk4-scene">
    <svg id="hk4-svg" viewBox="0 0 390 482" aria-hidden="true">
      <defs>
        <linearGradient id="hk4-coatG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#6d28d9"/><stop offset=".55" stop-color="#8b5cf6"/><stop offset="1" stop-color="#5b21b6"/>
        </linearGradient>
        <radialGradient id="hk4-glassG" cx=".35" cy=".3" r=".9">
          <stop offset="0" stop-color="rgba(255,255,255,.5)"/>
          <stop offset=".55" stop-color="rgba(186,230,253,.16)"/>
          <stop offset="1" stop-color="rgba(125,211,252,.28)"/>
        </radialGradient>
      </defs>
      <ellipse cx="195" cy="448" rx="152" ry="16" fill="rgba(43,7,34,.38)"/>
      <g id="hk4-board">
        <rect x="38" y="18" width="314" height="412" rx="26" fill="#fff7fc"/>
        <rect x="38" y="18" width="314" height="412" rx="26" fill="none" stroke="rgba(74,14,58,.16)" stroke-width="3"/>
        <g id="hk4-tiles"></g>
        <g id="hk4-winGlow" opacity="0">
          <rect id="hk4-winRect" x="0" y="0" width="64" height="84" rx="16" fill="none" stroke="#facc15" stroke-width="6"/>
        </g>
        <g id="hk4-stars" opacity="0" fill="#facc15">
          <path d="M150 196 l4.5 11 11.5 1.2 -8.6 7.8 2.6 11.2 -10 -6 -10 6 2.6 -11.2 -8.6 -7.8 11.5 -1.2z"/>
          <path d="M316 210 l3.6 8.8 9.2 1 -6.9 6.2 2.1 9 -8 -4.8 -8 4.8 2.1 -9 -6.9 -6.2 9.2 -1z"/>
          <path d="M310 330 l3 7.4 7.7.8 -5.8 5.2 1.8 7.6 -6.7 -4 -6.7 4 1.8 -7.6 -5.8 -5.2 7.7 -.8z"/>
          <path d="M140 322 l3 7.4 7.7.8 -5.8 5.2 1.8 7.6 -6.7 -4 -6.7 4 1.8 -7.6 -5.8 -5.2 7.7 -.8z"/>
        </g>
      </g>
      <!-- detektív s lupou; pôvod v strede lupy -->
      <g id="hk4-detective"><g id="hk4-detSquash">
        <!-- telo / kabát -->
        <path d="M-78 168 L-64 104 Q-38 88 -12 104 L2 168 Z" fill="url(#hk4-coatG)"/>
        <path d="M-52 100 L-38 132 L-24 100 L-38 92 Z" fill="#f8fafc"/>
        <path d="M-38 104 l-6 12 6 20 6 -20z" fill="#db2777"/>
        <circle cx="-56" cy="140" r="3.6" fill="#fde047"/><circle cx="-20" cy="140" r="3.6" fill="#fde047"/>
        <!-- ľavá ruka -->
        <g id="hk4-armL">
          <path d="M-66 112 q-26 16 -24 40" stroke="#5b21b6" stroke-width="15" fill="none" stroke-linecap="round"/>
          <circle cx="-89" cy="156" r="10" fill="#f2b98a"/>
        </g>
        <!-- hlava -->
        <circle cx="-38" cy="62" r="35" fill="#f2b98a"/>
        <circle cx="-72" cy="64" r="8" fill="#f2b98a"/><circle cx="-4" cy="64" r="8" fill="#f2b98a"/>
        <path d="M-62 84 q24 18 48 0 q-4 20 -24 20 q-20 0 -24 -20z" fill="#6e3a14"/>
        <path d="M-52 88 q14 8 28 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>
        <ellipse cx="-52" cy="58" rx="8.5" ry="10.5" fill="#fff"/>
        <ellipse cx="-24" cy="58" rx="8.5" ry="10.5" fill="#fff"/>
        <g id="hk4-pupils">
          <circle cx="-52" cy="58" r="4.6" fill="#1c1917"/><circle cx="-50.4" cy="56" r="1.6" fill="#fff"/>
          <circle cx="-24" cy="58" r="4.6" fill="#1c1917"/><circle cx="-22.4" cy="56" r="1.6" fill="#fff"/>
        </g>
        <g id="hk4-lids" opacity="0" fill="#f2b98a">
          <path d="M-61 58 a9 11 0 0 1 18 0 Z"/><path d="M-33 58 a9 11 0 0 1 18 0 Z"/>
        </g>
        <path d="M-62 42 q10 -7 20 -1 M-34 41 q10 -6 20 1" stroke="#6e3a14" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <circle cx="-64" cy="74" r="6.5" fill="rgba(244,114,182,.6)"/>
        <circle cx="-12" cy="74" r="6.5" fill="rgba(244,114,182,.6)"/>
        <!-- klobúk -->
        <ellipse cx="-38" cy="30" rx="48" ry="11" fill="#4c1d95"/>
        <path d="M-70 30 q2 -34 32 -36 q30 2 32 36 q-32 -9 -64 0z" fill="#6d28d9"/>
        <path d="M-69 24 q31 -9 62 0 l1 8 q-32 -9 -64 0z" fill="#db2777"/>
        <!-- pravá ruka k lupe -->
        <path d="M-8 112 q34 -8 48 -34" stroke="#5b21b6" stroke-width="15" fill="none" stroke-linecap="round"/>
        <!-- lupa -->
        <g id="hk4-lens">
          <path d="M30 34 L58 72" stroke="#92400e" stroke-width="15" stroke-linecap="round"/>
          <path d="M30 34 L58 72" stroke="#b45309" stroke-width="8" stroke-linecap="round"/>
          <circle cx="62" cy="78" r="11" fill="#f2b98a"/>
          <circle cx="0" cy="0" r="47" fill="url(#hk4-glassG)"/>
          <circle cx="0" cy="0" r="47" fill="none" stroke="#f59e0b" stroke-width="10"/>
          <circle cx="0" cy="0" r="47" fill="none" stroke="#fde68a" stroke-width="3.5" stroke-dasharray="70 226" stroke-linecap="round" transform="rotate(-38)"/>
          <path d="M-30 -24 q12 -14 30 -15" stroke="rgba(255,255,255,.85)" stroke-width="7" fill="none" stroke-linecap="round"/>
          <circle cx="24" cy="26" r="4" fill="rgba(255,255,255,.7)"/>
        </g>
      </g></g>
    </svg>
   </div>
   <div class="bubble" id="hk4-bYes">ÁNO?</div>
   <div class="bubble" id="hk4-bNo">NIE!</div>
   <div class="ring" id="hk4-ring"></div>
   <div id="hk4-confetti"></div>
   <div class="title" id="hk4-title"><h1 id="hk4-h1"></h1><p class="sub" id="hk4-sub">Nájdi tajnú postavu!</p></div>
  </div>
  <div class="sweep" id="hk4-sweep"></div>
  <div class="vignette"></div>
  <div class="fadeblack" id="hk4-fadeblack"></div>
  <p class="skip" id="hk4-skip">Ťukni pre preskočenie</p>
 </div>
</div>`

export function HadajKtoIntro({ onDone }: { onDone: () => void }) {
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
const $=id=>root.querySelector('#hk4-'+id);
const clamp=v=>Math.max(0,Math.min(1,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,v)=>a+(b-a)*v;
const eOut=v=>1-Math.pow(1-v,3), eIn=v=>v*v*v, eIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const eBack=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
// doodles: otázniky, plusky, hviezdičky, krúžky
const dCols=['#fde047','#f9a8d4','#f0abfc','#7dd3fc','#fdba74','#86efac'];
const dShapes=[
 c=>`<svg width="26" height="34" viewBox="0 0 26 34"><text x="13" y="27" font-size="30" font-weight="900" text-anchor="middle" fill="${c}" font-family="system-ui">?</text></svg>`,
 c=>`<svg width="26" height="26" viewBox="0 0 26 26"><path d="M13 2 V24 M2 13 H24" stroke="${c}" stroke-width="5" stroke-linecap="round"/></svg>`,
 c=>`<svg width="28" height="28" viewBox="0 0 28 28"><path d="M14 2 l3.4 8.2 8.8.8 -6.6 5.8 2 8.6 -7.6 -4.6 -7.6 4.6 2 -8.6 -6.6 -5.8 8.8 -.8z" fill="${c}"/></svg>`,
 c=>`<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="4"/></svg>`];
const doodles=[];
for(let i=0;i<24;i++){
 const el=document.createElement('div');el.className='doodle';
 el.innerHTML=dShapes[i%4](dCols[i%6]);
 $('doodles').appendChild(el);
 const side=i%2?1:-1;
 doodles.push({el,x:side<0?6+(i*29)%62:322+(i*31)%58,y:56+(i*67)%650,
  s:0.7+((i*13)%10)/16,ph:i*1.37,delay:0.15+(i%8)*0.09,rot:((i*47)%50)-25});
}
// konfety pri odhalení
const confCols=['#fde047','#f472b6','#c084fc','#fff','#fdba74','#7dd3fc'];
const confs=[];
for(let i=0;i<44;i++){
 const el=document.createElement('span');const w=6+(i*13)%8;
 el.style.width=w+'px';el.style.height=(w*0.55)+'px';el.style.background=confCols[i%6];el.style.borderRadius='2px';
 $('confetti').appendChild(el);
 const ang=(i/44)*Math.PI*2+((i*37)%10)/22, dist=95+((i*53)%160);
 confs.push({el,dx:Math.cos(ang)*dist,dy:Math.sin(ang)*dist*0.72,rot:((i*97)%540)-270,delay:(i%6)*0.02});
}
// názov po písmenkách
const word='Hádaj kto';
const h1=$('h1');const letters=[];
[...word].forEach((ch,i)=>{
 const s=document.createElement('span');s.textContent=ch===' '?'\u00A0':ch;
 if(i===0)s.className='lt'; if(i===word.length-1)s.className='pk';
 h1.appendChild(s);letters.push(s);
});
/* ===== mriežka postáv 4x4 ===== */
const NS='http://www.w3.org/2000/svg';
const skins=['#f2b98a','#e8a97e','#c97e4f','#8d5524','#ffd9b3','#a9713f'];
const hairs=['#26221f','#6e3a14','#b45309','#d6c08a','#9ca3af','#7c2d12','#db2777','#2563eb'];
const shirts=['#2f8fe8','#22c55e','#ef4444','#f59e0b','#8b5cf6','#06b6d4','#ec4899','#84cc16'];
const bgs=['#ffe4f4','#dbeafe','#dcfce7','#fef3c7','#ede9fe','#cffafe','#ffe4e6','#ecfccb'];
const WIN=10; // riadok 3, stĺpec 3 (index od 0)
const tiles=[];
const tileW=64,tileH=84,gapX=11,gapY=10,x0=56,y0=36;
function el(name,attrs,parent){const e=document.createElementNS(NS,name);
 for(const k in attrs)e.setAttribute(k,attrs[k]);parent.appendChild(e);return e;}
for(let i=0;i<16;i++){
 const col=i%4,row=(i/4)|0;
 const x=x0+col*(tileW+gapX), y=y0+row*(tileH+gapY);
 const cx=x+tileW/2, cy=y+tileH/2;
 const g=el('g',{},$('tiles'));
 el('rect',{x,y,width:tileW,height:tileH,rx:15,fill:bgs[i%8]},g);
 el('rect',{x,y,width:tileW,height:tileH,rx:15,fill:'none',stroke:'rgba(74,14,58,.14)','stroke-width':2.5},g);
 const skin=skins[i%6],hair=hairs[(i*3)%8],shirt=shirts[(i*5)%8];
 // ramená / tričko
 el('path',{d:`M${cx-24} ${y+tileH} q0 -24 24 -24 q24 0 24 24z`,fill:shirt},g);
 el('path',{d:`M${cx-9} ${y+62} q9 8 18 0 l-3 10 q-6 4 -12 0z`,fill:'rgba(255,255,255,.55)'},g);
 // hlava
 el('circle',{cx,cy:y+38,r:21,fill:skin},g);
 el('circle',{cx:cx-21,cy:y+40,r:4.6,fill:skin},g);
 el('circle',{cx:cx+21,cy:y+40,r:4.6,fill:skin},g);
 const style=i%5;
 if(style===0){ // vlasy oblúk
  el('path',{d:`M${cx-21} ${y+36} a21 21 0 0 1 42 0 q-6 -12 -21 -12 q-15 0 -21 12z`,fill:hair},g);
 }else if(style===1){ // drdol
  el('circle',{cx,cy:y+14,r:9,fill:hair},g);
  el('path',{d:`M${cx-21} ${y+34} a21 21 0 0 1 42 0 q-10 -9 -21 -9 q-11 0 -21 9z`,fill:hair},g);
 }else if(style===2){ // dlhé vlasy
  el('path',{d:`M${cx-23} ${y+64} q-4 -40 23 -46 q27 6 23 46 l-9 0 q3 -30 -14 -34 q-17 4 -14 34z`,fill:hair},g);
 }else if(style===3){ // čiapka
  el('path',{d:`M${cx-22} ${y+30} a22 18 0 0 1 44 0z`,fill:shirt},g);
  el('rect',{x:cx-25,y:y+28,width:50,height:7,rx:3.5,fill:hair},g);
 }else{ // plešinka + pár vlasov
  el('path',{d:`M${cx-14} ${y+22} q6 -6 12 -2 M${cx+2} ${y+20} q7 -4 12 2`,stroke:hair,'stroke-width':3.4,fill:'none','stroke-linecap':'round'},g);
 }
 // oči, nos, úsmev
 el('circle',{cx:cx-8,cy:y+40,r:2.7,fill:'#1c1917'},g);
 el('circle',{cx:cx+8,cy:y+40,r:2.7,fill:'#1c1917'},g);
 el('path',{d:`M${cx} ${y+42} q3 5 -1 7`,stroke:'rgba(0,0,0,.35)','stroke-width':2.4,fill:'none','stroke-linecap':'round'},g);
 if(i%4===2){ // fúzy / brada
  el('path',{d:`M${cx-15} ${y+50} q15 16 30 0 q-2 14 -15 14 q-13 0 -15 -14z`,fill:hair},g);
  el('path',{d:`M${cx-6} ${y+52} q6 5 12 0`,stroke:'#fff','stroke-width':3,fill:'none','stroke-linecap':'round'},g);
 }else{
  el('path',{d:`M${cx-8} ${y+51} q8 7 16 0`,stroke:'#9a3412','stroke-width':3.2,fill:'none','stroke-linecap':'round'},g);
 }
 if(i%3===1){ // okuliare
  el('circle',{cx:cx-8,cy:y+40,r:7.5,fill:'none',stroke:'#1f2937','stroke-width':2.6},g);
  el('circle',{cx:cx+8,cy:y+40,r:7.5,fill:'none',stroke:'#1f2937','stroke-width':2.6},g);
  el('path',{d:`M${cx-1} ${y+39} h2`,stroke:'#1f2937','stroke-width':2.6},g);
 }
 el('circle',{cx:cx-15,cy:y+48,r:4,fill:'rgba(244,114,182,.55)'},g);
 el('circle',{cx:cx+15,cy:y+48,r:4,fill:'rgba(244,114,182,.55)'},g);
 // vyradenie: stmavenie + krížik
 const dim=el('g',{opacity:0},g);
 el('rect',{x,y,width:tileW,height:tileH,rx:15,fill:'rgba(43,7,34,.58)'},dim);
 el('path',{d:`M${cx-14} ${cy-16} L${cx+14} ${cy+16} M${cx+14} ${cy-16} L${cx-14} ${cy+16}`,
   stroke:'#f9a8d4','stroke-width':7,'stroke-linecap':'round'},dim);
 // čas vyradenia podľa poradia prechodu lupy (vlnky), víťaz nikdy
 const order=[0,1,2,3,7,6,5,4,8,9,11,15,14,13,12];
 const oi=order.indexOf(i);
 tiles.push({g,dim,cx,cy,x,y,col,row,
   inAt:0.35+ (col+row)*0.09,
   elimAt:i===WIN?99:1.55+oi*0.13});
}
const winTile=tiles[WIN];
$('winRect').setAttribute('x',winTile.x-3);
$('winRect').setAttribute('y',winTile.y-3);
$('winRect').setAttribute('width',tileW+6);
$('winRect').setAttribute('height',tileH+6);
/* dráha lupy: kľúčové body [čas,x,y] */
const path=[[0,-90,430],[0.75,-90,430],[1.25,96,96],[1.85,294,96],[2.35,96,190],
            [2.95,294,190],[3.45,120,300],[3.95,winTile.cx,winTile.cy],[7,winTile.cx,winTile.cy]];
function lensPose(t){
 for(let i=1;i<path.length;i++){
  if(t<=path[i][0]){const a=path[i-1],b=path[i];
   const v=eIO(seg(t,a[0],b[0]));
   return{x:lerp(a[1],b[1],v),y:lerp(a[2],b[2],v)+Math.sin(v*Math.PI)*-14};}
 }
 const last=path[path.length-1];return{x:last[1],y:last[2]};
}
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
 const camIn=eOut(seg(t,0,1.6)), camOut=seg(t,4.7,6.3);
 $('scene').style.transform=`scale(${lerp(0.88,1.0,camIn)-camOut*0.06}) translateY(${lerp(24,-4,camIn)-camOut*12}px)`;
 // tabuľa naskočí
 const bv=eBack(seg(t,0.15,0.9));
 $('board').setAttribute('transform',
  `translate(195 224) rotate(${lerp(-4,-0.8,bv)}) scale(${lerp(0.7,1,bv)}) translate(-195 -224) translate(0 ${lerp(50,0,bv)})`);
 // dlaždice: nástup, vyradenie, víťaz rastie
 tiles.forEach((tl,i)=>{
  const iv=eBack(seg(t,tl.inAt,tl.inAt+0.5));
  const ev=eOut(seg(t,tl.elimAt,tl.elimAt+0.38));
  let s=Math.max(0.01,iv)*(1-ev*0.07), rot=ev*((i%2)?-3.5:3.5);
  if(i===WIN){const wv=eBack(seg(t,3.95,4.55));s*=1+wv*0.34;rot+=Math.sin(t*5)*1.6*seg(t,4.4,4.8);}
  tl.g.setAttribute('transform',
   `translate(${tl.cx} ${tl.cy}) rotate(${rot}) scale(${s}) translate(${-tl.cx} ${-tl.cy})`);
  tl.dim.setAttribute('opacity',String(ev));
  tl.g.setAttribute('opacity',String(clamp(iv*2)));
 });
 // zlatý rám víťaza + hviezdičky
 const wv=eBack(seg(t,3.95,4.55));
 $('winGlow').setAttribute('opacity',String(clamp(wv*1.6)*(0.82+Math.sin(t*6)*0.18)));
 $('winGlow').setAttribute('transform',
  `translate(${winTile.cx} ${winTile.cy}) scale(${1+wv*0.34}) translate(${-winTile.cx} ${-winTile.cy})`);
 const stv=eBack(seg(t,4.15,4.7));
 $('stars').setAttribute('opacity',String(clamp(stv*1.6)));
 $('stars').setAttribute('transform',`translate(195 264) scale(${0.6+0.4*stv}) rotate(${Math.sin(t*2.4)*3}) translate(-195 -264)`);
 // detektív s lupou
 const pose=lensPose(t);
 const hop=t>4.0?Math.abs(Math.sin((t-4.0)*5.4))*-8*seg(t,4.0,4.4):0;
 const tilt=Math.sin(t*2.6)*3;
 $('detective').setAttribute('transform',
  `translate(${pose.x} ${pose.y+hop}) rotate(${tilt}) scale(0.94)`);
 const squash=(t>1.15&&t<1.5)?Math.sin(seg(t,1.15,1.5)*Math.PI)*0.1:0;
 const breathe=Math.sin(t*5.4)*0.015*seg(t,4.2,4.6);
 $('detSquash').setAttribute('transform',`scale(${1+squash+breathe} ${1-squash-breathe})`);
 // oči sledujú smer pohybu, vo finále na diváka
 const fin=seg(t,3.95,4.4);
 const px=lerp(Math.sin(t*2.2)*2.6,0,fin), py=lerp(-1.5,0.5,fin);
 $('pupils').setAttribute('transform',`translate(${px} ${py})`);
 const blink=(t>1.9&&t<2.06)||(t>4.9&&t<5.06)||(t>6.0&&t<6.14);
 $('lids').setAttribute('opacity',blink?'1':'0');
 $('armL').setAttribute('transform',`rotate(${Math.sin(t*5.4)*7*seg(t,4.2,4.6)} -66 112)`);
 // bubliny ÁNO? / NIE!
 const yv=eBack(seg(t,1.55,2.0))*(1-seg(t,2.75,3.05));
 $('bYes').style.opacity=String(clamp(yv*1.8));
 $('bYes').style.transform=`translateY(${lerp(24,0,eOut(seg(t,1.55,2.0)))+Math.sin(t*3)*3}px) scale(${Math.max(0.01,yv)}) rotate(-5deg)`;
 const nv=eBack(seg(t,2.45,2.9))*(1-seg(t,3.6,3.9));
 $('bNo').style.opacity=String(clamp(nv*1.8));
 $('bNo').style.transform=`translateY(${lerp(24,0,eOut(seg(t,2.45,2.9)))+Math.sin(t*3+2)*3}px) scale(${Math.max(0.01,nv)}) rotate(5deg)`;
 // rázová vlna + konfety pri odhalení
 const rv=seg(t,4.05,4.95);
 $('ring').style.opacity=String(t<4.05?0:(1-rv)*0.85);
 $('ring').style.transform=`scale(${0.35+rv*2.6})`;
 confs.forEach(c=>{const v=seg(t,4.05+c.delay,5.35+c.delay);
  const x=195+c.dx*eOut(v), y=340+c.dy*eOut(v)+v*v*230;
  c.el.style.transform=`translate(${x}px,${y}px) rotate(${c.rot*v}deg)`;
  c.el.style.opacity=String(t<4.05?0:clamp(Math.min(v*6,(1-v)*3)));});
 // názov po písmenkách (od 3,95 s, celý do ~4,7 s), podtitulok, sweep
 letters.forEach((s,i)=>{const v=seg(t,3.95+i*0.045,4.45+i*0.045);const e=eBack(v);
  s.style.opacity=String(clamp(v*2.2));
  s.style.transform=`translateY(${lerp(58,0,e)}px) scale(${lerp(0.4,1,e)}) rotate(${lerp(-9,0,e)}deg)`;});
 const sv=eOut(seg(t,4.75,5.35));
 $('sub').style.opacity=String(sv);
 $('sub').style.transform=`translateY(${lerp(20,0,sv)}px)`;
 const sw=seg(t,5.3,6.25);
 $('sweep').style.opacity=String(Math.sin(sw*Math.PI)*0.9);
 $('sweep').style.transform=`translateX(${lerp(-160,560,sw)}px) skewX(-14deg)`;
 $('skip').style.opacity=String(seg(t,5.0,5.6)*0.85*(1-out));
}
let manual=false;const t0=performance.now();
function frame(){if(manual)return;const t=(performance.now()-t0)/1000;renderAt(t);
 if(t<7.1)raf=requestAnimationFrame(frame);}
raf=requestAnimationFrame(frame);
$('intro').addEventListener('pointerdown',()=>{manual=true;renderAt(7.0);});
    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="hk4-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#2b0722' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
