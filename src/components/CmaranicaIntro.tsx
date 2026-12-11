// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro Čmáranica v4 (Daniel schválil video 11. 12. 2026, „super vybuduj to") —
 *  portované z preview intro-animacie-v4, CSS zapuzdrené pod .cm4-intro,
 *  ceruzka s očami nakreslí krígeľ piva, názov drží 2+ s, ťuknutím sa
 *  preskočí, animujú sa len transform a opacity, bez zvukov. */
const CSS = `.cm4-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#0f766e}.cm4-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#ccfbf1,#99f6e4);padding:70px 24px;color:#04241f}.cm4-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(4,36,31,.18);margin-bottom:16px;font-weight:800}.cm4-intro .intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(125% 74% at 50% 30%,#5eead4 0%,#14b8a6 38%,#0f766e 72%,#04241f 112%)}.cm4-intro .rays{position:absolute;left:50%;top:330px;width:980px;height:980px;margin:-490px 0 0 -490px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.13) 0 6deg,transparent 6deg 14deg);
 -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 66%);
 mask-image:radial-gradient(circle,#000 0%,transparent 66%)}.cm4-intro .glow{position:absolute;left:50%;top:330px;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(254,249,195,.55),rgba(45,212,191,.22) 48%,transparent 70%)}.cm4-intro .doodle{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity;backface-visibility:hidden}.cm4-intro .doodle svg{display:block}.cm4-intro #cm4-world{position:absolute;inset:0;will-change:transform,opacity;backface-visibility:hidden}.cm4-intro .scene{position:absolute;left:0;right:0;top:104px;height:440px;will-change:transform;backface-visibility:hidden}.cm4-intro .scene svg{width:100%;height:auto;overflow:visible;display:block}.cm4-intro .ring{position:absolute;left:50%;top:334px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 border:4px solid rgba(254,240,138,.95);pointer-events:none;will-change:transform,opacity;opacity:0}.cm4-intro #cm4-confetti{position:absolute;inset:0;pointer-events:none}.cm4-intro #cm4-confetti span{position:absolute;left:0;top:0;backface-visibility:hidden}.cm4-intro .title{position:absolute;left:0;right:0;top:566px;text-align:center;z-index:8;will-change:transform,opacity}.cm4-intro .title h1{font-size:56px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.05;
 text-shadow:0 4px 0 rgba(4,36,31,.35),0 10px 26px rgba(4,36,31,.45)}.cm4-intro .title h1 span{display:inline-block;opacity:0;will-change:transform,opacity}.cm4-intro .title .lt{color:#fde047}.cm4-intro .title .pk{color:#f9a8d4}.cm4-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#ccfbf1;opacity:0;will-change:transform,opacity;
 text-shadow:0 2px 0 rgba(4,36,31,.35)}.cm4-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.34),transparent)}.cm4-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(4,36,31,.5) 100%);pointer-events:none}.cm4-intro .fadeblack{position:absolute;inset:0;background:#04241f;pointer-events:none;will-change:opacity}.cm4-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#ccfbf1;opacity:0}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
 <div class="fake-game"><div class="card">🎨 Čmáranica</div><div class="card">Lobby…</div></div>
 <div class="intro" id="cm4-intro">
  <div class="rays" id="cm4-rays"></div>
  <div class="glow" id="cm4-glow"></div>
  <div id="cm4-doodles"></div>
  <div id="cm4-world">
   <div class="scene" id="cm4-scene">
    <svg id="cm4-svg" viewBox="0 0 390 440" aria-hidden="true">
      <defs>
        <linearGradient id="cm4-pencilG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#f59e0b"/><stop offset=".45" stop-color="#fbbf24"/>
          <stop offset=".75" stop-color="#fde68a"/><stop offset="1" stop-color="#d97706"/>
        </linearGradient>
        <linearGradient id="cm4-beerG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fbbf24"/><stop offset=".6" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/>
        </linearGradient>
        <linearGradient id="cm4-woodG" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#fde8c8"/><stop offset=".55" stop-color="#fbe3b9"/><stop offset="1" stop-color="#eecfa0"/>
        </linearGradient>
      </defs>
      <ellipse cx="195" cy="404" rx="150" ry="17" fill="rgba(4,36,31,.35)"/>
      <g id="cm4-paper">
        <rect x="52" y="34" width="286" height="356" rx="18" fill="#fffdf5"/>
        <rect x="52" y="34" width="286" height="356" rx="18" fill="none" stroke="rgba(4,36,31,.14)" stroke-width="3"/>
        <g stroke="rgba(20,184,166,.16)" stroke-width="2">
          <path d="M52 94 H338 M52 154 H338 M52 214 H338 M52 274 H338 M52 334 H338"/>
          <path d="M112 34 V390 M172 34 V390 M232 34 V390 M292 34 V390"/>
        </g>
        <rect x="76" y="20" width="58" height="26" rx="6" fill="rgba(253,224,71,.75)" transform="rotate(-7 105 33)"/>
        <rect x="258" y="20" width="58" height="26" rx="6" fill="rgba(249,168,212,.75)" transform="rotate(7 287 33)"/>
        <!-- vyfarbenie krígľa (crossfade opacity) -->
        <g id="cm4-fill" opacity="0">
          <path d="M148 168 L242 168 L234 312 L156 312 Z" fill="url(#cm4-beerG)"/>
          <path d="M164 182 L176 182 L172 298 L164 298 Z" fill="rgba(255,255,255,.38)"/>
          <g id="cm4-foamFill" fill="#fff">
            <circle cx="156" cy="160" r="16"/><circle cx="188" cy="154" r="19"/>
            <circle cx="220" cy="154" r="19"/><circle cx="244" cy="160" r="15"/>
            <rect x="144" y="156" width="104" height="16"/>
            <path d="M196 170 q5 24 -2 38 q-9 -13 -5 -38z"/>
          </g>
        </g>
        <g id="cm4-bubbles" fill="rgba(255,255,255,.85)"></g>
        <g id="cm4-ink"></g>
        <g id="cm4-splats"></g>
        <g id="cm4-stars" opacity="0" fill="#facc15">
          <path d="M104 128 l4.5 11 11.5 1.2 -8.6 7.8 2.6 11.2 -10 -6 -10 6 2.6 -11.2 -8.6 -7.8 11.5 -1.2z"/>
          <path d="M292 116 l3.6 8.8 9.2 1 -6.9 6.2 2.1 9 -8 -4.8 -8 4.8 2.1 -9 -6.9 -6.2 9.2 -1z"/>
          <path d="M300 322 l3 7.4 7.7.8 -5.8 5.2 1.8 7.6 -6.7 -4 -6.7 4 1.8 -7.6 -5.8 -5.2 7.7 -.8z"/>
        </g>
      </g>
      <!-- ceruzka s očami, pôvod v hrote (0,0), telo hore -->
      <g id="cm4-pencil"><g id="cm4-pencilSquash">
        <g id="cm4-armL">
          <path d="M-24 -118 q-30 8 -36 34" stroke="#d97706" stroke-width="11" fill="none" stroke-linecap="round"/>
          <circle cx="-61" cy="-80" r="10" fill="#fbbf24"/>
        </g>
        <path d="M-27 -62 L0 0 L27 -62 Z" fill="url(#cm4-woodG)"/>
        <path d="M-10 -24 L0 0 L10 -24 Q0 -17 -10 -24Z" fill="#1f2937"/>
        <rect x="-27" y="-196" width="54" height="136" rx="9" fill="url(#cm4-pencilG)"/>
        <rect x="-27" y="-196" width="13" height="136" fill="rgba(255,255,255,.28)"/>
        <rect x="14" y="-196" width="13" height="136" fill="rgba(146,64,14,.22)"/>
        <rect x="-27" y="-218" width="54" height="24" fill="#9ca3af"/>
        <path d="M-27 -210 H27 M-27 -202 H27" stroke="#6b7280" stroke-width="3.5"/>
        <path d="M-27 -218 a27 20 0 0 1 54 0 Z" fill="#f472b6"/>
        <ellipse cx="-9" cy="-230" rx="10" ry="5" fill="rgba(255,255,255,.55)"/>
        <path d="M-22 -168 q7 -7 14 0 M10 -168 q7 -7 14 0" stroke="#92400e" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <ellipse cx="-14" cy="-146" rx="10.5" ry="13" fill="#fff"/>
        <ellipse cx="16" cy="-146" rx="10.5" ry="13" fill="#fff"/>
        <g id="cm4-pupils">
          <circle cx="-14" cy="-144" r="5.6" fill="#1c1917"/><circle cx="-12.2" cy="-146.5" r="1.9" fill="#fff"/>
          <circle cx="16" cy="-144" r="5.6" fill="#1c1917"/><circle cx="17.8" cy="-146.5" r="1.9" fill="#fff"/>
        </g>
        <g id="cm4-lids" opacity="0" fill="#f59e0b">
          <path d="M-25 -146 a11 13 0 0 1 22 0 Z"/><path d="M5 -146 a11 13 0 0 1 22 0 Z"/>
        </g>
        <circle cx="-24" cy="-126" r="7" fill="rgba(244,114,182,.65)"/>
        <circle cx="26" cy="-126" r="7" fill="rgba(244,114,182,.65)"/>
        <path id="cm4-smile" d="M-8 -122 q9 9 20 0" stroke="#92400e" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <ellipse id="cm4-mouthO" cx="2" cy="-118" rx="6" ry="7.5" fill="#7f1d3a" opacity="0"/>
        <g id="cm4-armR">
          <path d="M25 -120 q30 -4 40 -28" stroke="#d97706" stroke-width="11" fill="none" stroke-linecap="round"/>
          <circle cx="66" cy="-150" r="10.5" fill="#fbbf24"/>
        </g>
      </g></g>
    </svg>
   </div>
   <div class="ring" id="cm4-ring"></div>
   <div id="cm4-confetti"></div>
   <div class="title" id="cm4-title"><h1 id="cm4-h1"></h1><p class="sub" id="cm4-sub">Nakresli a hádaj!</p></div>
  </div>
  <div class="sweep" id="cm4-sweep"></div>
  <div class="vignette"></div>
  <div class="fadeblack" id="cm4-fadeblack"></div>
  <p class="skip" id="cm4-skip">Ťukni pre preskočenie</p>
 </div>
</div>`

export function CmaranicaIntro({ onDone }: { onDone: () => void }) {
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
const $=id=>root.querySelector('#cm4-'+id);
const clamp=v=>Math.max(0,Math.min(1,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,v)=>a+(b-a)*v;
const eOut=v=>1-Math.pow(1-v,3), eIn=v=>v*v*v, eIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const eBack=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
// doodles: plusky, krúžky, hviezdičky, vlnky
const dCols=['#fde047','#f9a8d4','#5eead4','#fda4af','#a5b4fc','#fdba74'];
const dShapes=[
 c=>`<svg width="26" height="26" viewBox="0 0 26 26"><path d="M13 2 V24 M2 13 H24" stroke="${c}" stroke-width="5" stroke-linecap="round"/></svg>`,
 c=>`<svg width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="${c}" stroke-width="4"/></svg>`,
 c=>`<svg width="28" height="28" viewBox="0 0 28 28"><path d="M14 2 l3.4 8.2 8.8.8 -6.6 5.8 2 8.6 -7.6 -4.6 -7.6 4.6 2 -8.6 -6.6 -5.8 8.8 -.8z" fill="${c}"/></svg>`,
 c=>`<svg width="38" height="16" viewBox="0 0 38 16"><path d="M2 8 q6 -8 12 0 q6 8 12 0 q5 -6 10 -2" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/></svg>`];
const doodles=[];
for(let i=0;i<24;i++){
 const el=document.createElement('div');el.className='doodle';
 el.innerHTML=dShapes[i%4](dCols[i%6]);
 $('doodles').appendChild(el);
 const side=i%2?1:-1;
 doodles.push({el,x:side<0?8+(i*29)%70:312+(i*31)%64,y:60+(i*67)%640,
  s:0.7+((i*13)%10)/16,ph:i*1.37,delay:0.15+(i%8)*0.09,rot:((i*47)%50)-25});
}
// konfety po vyfarbení
const confCols=['#fde047','#f472b6','#2dd4bf','#fff','#fdba74','#a5b4fc'];
const confs=[];
for(let i=0;i<42;i++){
 const el=document.createElement('span');const w=6+(i*13)%8;
 el.style.width=w+'px';el.style.height=(w*0.55)+'px';el.style.background=confCols[i%6];el.style.borderRadius='2px';
 $('confetti').appendChild(el);
 const ang=(i/42)*Math.PI*2+((i*37)%10)/22, dist=95+((i*53)%155);
 confs.push({el,dx:Math.cos(ang)*dist,dy:Math.sin(ang)*dist*0.72,rot:((i*97)%540)-270,delay:(i%6)*0.02});
}
// názov po písmenkách
const word='Čmáranica';
const h1=$('h1');const letters=[];
[...word].forEach((ch,i)=>{
 const s=document.createElement('span');s.textContent=ch;
 if(i===0)s.className='lt'; if(i===word.length-1)s.className='pk';
 h1.appendChild(s);letters.push(s);
});
/* ===== dráha kresby: podcesty s časmi ===== */
function quad(p0,p1,p2,n){const pts=[];for(let i=0;i<=n;i++){const v=i/n;
 pts.push([lerp(lerp(p0[0],p1[0],v),lerp(p1[0],p2[0],v),v),
           lerp(lerp(p0[1],p1[1],v),lerp(p1[1],p2[1],v),v)]);}return pts;}
function line(p0,p1,n){const pts=[];for(let i=0;i<=n;i++){const v=i/n;
 pts.push([lerp(p0[0],p1[0],v),lerp(p0[1],p1[1],v)]);}return pts;}
const foamPts=[];
[[140,168],[156,150],[174,164],[190,146],[206,162],[222,146],[238,162],[252,152],[254,168]]
 .forEach((p,i,a)=>{if(i===0)foamPts.push(p);else{
  const prev=a[i-1];foamPts.push(...quad(prev,[(prev[0]+p[0])/2,Math.min(prev[1],p[1])-7],p,4).slice(1));}});
const strokes=[
 {pts:[...line([146,168],[244,168],10),...line([244,168],[236,314],14).slice(1),
       ...line([236,314],[154,314],9).slice(1),...line([154,314],[146,168],14).slice(1)],
  t0:0.95,t1:2.15,w:7.5,c:'#1f2937'},
 {pts:quad([244,198],[296,206],[288,242],9).concat(quad([288,242],[282,276],[238,278],9).slice(1)),
  t0:2.28,t1:2.78,w:7.5,c:'#1f2937'},
 {pts:foamPts,t0:2.88,t1:3.32,w:7,c:'#1f2937'},
 {pts:line([176,196],[172,292],9),t0:3.38,t1:3.56,w:5.5,c:'rgba(31,41,55,.55)'},
 {pts:line([216,196],[220,292],9),t0:3.58,t1:3.74,w:5.5,c:'rgba(31,41,55,.55)'},
];
// segmenty atramentu (len opacity)
const ink=$('ink');const segEls=[];
strokes.forEach(st=>{
 st.lens=[];st.total=0;
 for(let i=1;i<st.pts.length;i++){
  const dx=st.pts[i][0]-st.pts[i-1][0],dy=st.pts[i][1]-st.pts[i-1][1];
  const L=Math.hypot(dx,dy);st.lens.push(L);st.total+=L;
  const p=document.createElementNS('http://www.w3.org/2000/svg','path');
  const ux=L?dx/L:0,uy=L?dy/L:0,ov=Math.min(3,L*0.45);
  p.setAttribute('d',`M${st.pts[i-1][0]-ux*ov} ${st.pts[i-1][1]-uy*ov} L${st.pts[i][0]+ux*ov} ${st.pts[i][1]+uy*ov}`);
  p.setAttribute('stroke',st.c);p.setAttribute('stroke-width',st.w);
  p.setAttribute('stroke-linecap','round');p.setAttribute('fill','none');
  p.setAttribute('opacity','0');ink.appendChild(p);
  segEls.push({el:p,st,from:st.total-L,to:st.total});
 }
});
function pointAt(st,v){let d=v*st.total;
 for(let i=0;i<st.lens.length;i++){if(d<=st.lens[i]||i===st.lens.length-1){
  const f=st.lens[i]?clamp(d/st.lens[i]):0;
  return[lerp(st.pts[i][0],st.pts[i+1][0],f),lerp(st.pts[i][1],st.pts[i+1][1],f)];}
  d-=st.lens[i];}
 return st.pts[st.pts.length-1];}
// farebné škvrny za hrotom
const splatCols=['#f472b6','#facc15','#2dd4bf','#818cf8','#fb923c'];
const splats=[];
for(let i=0;i<36;i++){
 const st=strokes[i%3];const p=pointAt(st,(i*29%100)/100);
 const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
 const r=2.5+(i*7)%4.5;
 c.setAttribute('cx',p[0]+((i*37)%25)-12);c.setAttribute('cy',p[1]+((i*41)%25)-12);
 c.setAttribute('r',r);c.setAttribute('fill',splatCols[i%5]);c.setAttribute('opacity','0');
 $('splats').appendChild(c);
 splats.push({el:c,at:st.t0+(st.t1-st.t0)*((i*29%100)/100)});
}
// bublinky v pive
const bubbles=[];
for(let i=0;i<14;i++){
 const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
 const r=2.6+(i*5)%5;
 c.setAttribute('r',r);c.setAttribute('opacity','0');
 $('bubbles').appendChild(c);
 bubbles.push({el:c,x:162+(i*23)%68,ph:(i%7)/7,speed:0.5+(i%4)*0.14});
}
function pencilPose(t){
 const start=strokes[0].pts[0];
 if(t<0.95){ // pád zhora na začiatok kresby
  const v=eOut(seg(t,0.12,0.95));
  return{x:lerp(330,start[0],v),y:lerp(-60,start[1],v)-Math.sin(v*Math.PI)*30,
         rot:lerp(52,26,v),s:lerp(0.85,0.92,v),draw:0};
 }
 for(const st of strokes){
  if(t>=st.t0&&t<=st.t1){const v=(t-st.t0)/(st.t1-st.t0);
   const p=pointAt(st,v);
   return{x:p[0],y:p[1]+Math.sin(t*26)*1.6,rot:26+Math.sin(t*7)*4,s:0.92,draw:1};}
 }
 // presuny medzi ťahmi (zdvihnutie)
 for(let i=0;i<strokes.length-1;i++){
  const a=strokes[i],b=strokes[i+1];
  if(t>a.t1&&t<b.t0){const v=eIO(seg(t,a.t1,b.t0));
   const pa=a.pts[a.pts.length-1],pb=b.pts[0];
   return{x:lerp(pa[0],pb[0],v),y:lerp(pa[1],pb[1],v)-Math.sin(v*Math.PI)*34,
           rot:lerp(26,14,v)+Math.sin(v*Math.PI)*10,s:0.92,draw:0};}
 }
 // finále: poskok vpravo od papiera a mávanie
 const v=eBack(seg(t,3.74,4.35));
 const bounce=t>4.35?Math.abs(Math.sin((t-4.35)*5.2))*-9:0;
 return{x:lerp(220,286,v),y:lerp(292,376,v)+bounce,
        rot:lerp(26,13,v)+Math.sin(t*5.2)*2.5,s:lerp(0.92,1.0,v),draw:0,final:v};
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
 const camIn=eOut(seg(t,0,1.6)), camOut=seg(t,4.6,6.3);
 $('scene').style.transform=`scale(${lerp(0.88,1.0,camIn)-camOut*0.06}) translateY(${lerp(24,-4,camIn)-camOut*12}px)`;
 // papier naskočí
 const pv=eBack(seg(t,0.18,0.95));
 $('paper').setAttribute('transform',
  `translate(195 212) rotate(${lerp(-5,-1.2,pv)}) scale(${lerp(0.72,1,pv)}) translate(-195 -212) translate(0 ${lerp(46,0,pv)})`);
 // atrament po segmentoch
 segEls.forEach(s=>{
  const v=seg(t,s.st.t0,s.st.t1)*s.st.total;
  s.el.setAttribute('opacity',v>=s.from+ (s.to-s.from)*0.35?'1':'0');
 });
 splats.forEach(s=>{
  const v=seg(t,s.at,s.at+0.3);
  s.el.setAttribute('opacity',String(Math.sin(Math.min(1,v)*Math.PI)*0.55));
 });
 // vyfarbenie + bublinky + hviezdičky
 $('fill').setAttribute('opacity',String(eOut(seg(t,3.8,4.3))));
 bubbles.forEach(b=>{
  if(t<3.95){b.el.setAttribute('opacity','0');return;}
  const cyc=((t-3.95)*b.speed+b.ph)%1;
  b.el.setAttribute('cx',b.x+Math.sin((t+b.ph*9)*3)*3);
  b.el.setAttribute('cy',lerp(302,182,cyc));
  b.el.setAttribute('opacity',String(Math.sin(cyc*Math.PI)*0.9));
 });
 const stv=eBack(seg(t,4.05,4.6));
 $('stars').setAttribute('opacity',String(clamp(stv*1.6)));
 $('stars').setAttribute('transform',`translate(195 220) scale(${0.6+0.4*stv}) rotate(${Math.sin(t*2.4)*3} ) translate(-195 -220)`);
 // ceruzka
 const pose=pencilPose(t);
 $('pencil').setAttribute('transform',
  `translate(${pose.x} ${pose.y}) rotate(${pose.rot}) scale(${pose.s})`);
 const squash=t>0.82&&t<1.2?Math.sin(seg(t,0.82,1.2)*Math.PI)*0.14:0;
 const breathe=pose.final>0.5?Math.sin(t*5.2)*0.02:0;
 $('pencilSquash').setAttribute('transform',
  `scale(${1+squash+breathe} ${1-squash-breathe})`);
 // oči: pri kreslení dole na hrot, vo finále na diváka
 const lookDown=pose.draw?1:0;
 const px=pose.draw?-2.5:Math.sin(t*1.7)*2.2, py=pose.draw?3.2:-0.5;
 $('pupils').setAttribute('transform',`translate(${px} ${py})`);
 const blink=(t>1.7&&t<1.86)||(t>4.85&&t<5.01)||(t>5.95&&t<6.09);
 $('lids').setAttribute('opacity',blink?'1':'0');
 const wow=seg(t,3.8,4.05)*(1-seg(t,4.45,4.8));
 $('mouthO').setAttribute('opacity',String(wow));
 $('smile').setAttribute('opacity',String(1-wow));
 // ruky: pravá máva vo finále
 const wave=pose.final>0.4?Math.sin(t*11)*22*seg(t,4.2,4.6):0;
 $('armR').setAttribute('transform',`rotate(${wave} 25 -120)`);
 $('armL').setAttribute('transform',`rotate(${pose.draw?Math.sin(t*7)*7:Math.sin(t*5.2)*6} -24 -118)`);
 // rázová vlna + konfety pri vyfarbení
 const rv=seg(t,3.95,4.85);
 $('ring').style.opacity=String(t<3.95?0:(1-rv)*0.85);
 $('ring').style.transform=`scale(${0.35+rv*2.6})`;
 confs.forEach(c=>{const v=seg(t,3.95+c.delay,5.25+c.delay);
  const x=195+c.dx*eOut(v), y=330+c.dy*eOut(v)+v*v*230;
  c.el.style.transform=`translate(${x}px,${y}px) rotate(${c.rot*v}deg)`;
  c.el.style.opacity=String(t<3.95?0:clamp(Math.min(v*6,(1-v)*3)));});
 // názov po písmenkách (od 3,6 s, celý do ~4,3 s), podtitulok, sweep
 letters.forEach((s,i)=>{const v=seg(t,3.6+i*0.045,4.1+i*0.045);const e=eBack(v);
  s.style.opacity=String(clamp(v*2.2));
  s.style.transform=`translateY(${lerp(58,0,e)}px) scale(${lerp(0.4,1,e)}) rotate(${lerp(-9,0,e)}deg)`;});
 const sv=eOut(seg(t,4.35,4.95));
 $('sub').style.opacity=String(sv);
 $('sub').style.transform=`translateY(${lerp(20,0,sv)}px)`;
 const sw=seg(t,4.95,5.95);
 $('sweep').style.opacity=String(Math.sin(sw*Math.PI)*0.9);
 $('sweep').style.transform=`translateX(${lerp(-160,560,sw)}px) skewX(-14deg)`;
 $('skip').style.opacity=String(seg(t,4.7,5.3)*0.85*(1-out));
}
let manual=false;const t0=performance.now();
function frame(){if(manual)return;const t=(performance.now()-t0)/1000;renderAt(t);
 if(t<7.1)raf=raf=requestAnimationFrame(frame);}
requestAnimationFrame(frame);
$('intro').addEventListener('pointerdown',()=>{manual=true;renderAt(7.0);});
    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="cm4-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#04241f' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
