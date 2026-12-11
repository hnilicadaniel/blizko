// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro Krčmový kvíz v4 (Daniel schválil video 11. 12. 2026) — portované
 *  z preview intro-animacie-v4, CSS zapuzdrené pod .kv4-intro, názov
 *  drží 2+ s, ťuknutím sa preskočí, animujú sa len transform a opacity. */
const CSS = `.kv4-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#451a03}.kv4-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#fef9c3,#fde68a);padding:70px 24px;color:#451a03}.kv4-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(0,0,0,.18);margin-bottom:16px;font-weight:800}.kv4-intro .intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(125% 74% at 50% 28%,#d97706 0%,#92400e 40%,#451a03 76%,#1c0a00 112%)}.kv4-intro .glow{position:absolute;left:50%;top:320px;width:540px;height:540px;margin:-270px 0 0 -270px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(254,243,199,.55),rgba(245,158,11,.22) 48%,transparent 70%)}.kv4-intro .foamstrip{position:absolute;left:-6%;right:-6%;top:-118px;height:210px;pointer-events:none;will-change:transform,opacity;
 background:
  radial-gradient(circle at 8% 84%,#fff 38px,transparent 39px),
  radial-gradient(circle at 26% 92%,#fff 52px,transparent 53px),
  radial-gradient(circle at 46% 82%,#fff 42px,transparent 43px),
  radial-gradient(circle at 66% 94%,#fff 56px,transparent 57px),
  radial-gradient(circle at 84% 84%,#fff 40px,transparent 41px),
  radial-gradient(circle at 97% 90%,#fff 34px,transparent 35px),
  linear-gradient(180deg,#fff 52%,rgba(255,255,255,.85) 68%,transparent 86%)}.kv4-intro #kv4-bgbubbles{position:absolute;inset:0;pointer-events:none}.kv4-intro #kv4-bgbubbles span{position:absolute;left:0;top:0;border-radius:50%;will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle at 34% 30%,rgba(255,255,255,.95),rgba(253,224,171,.28) 55%,rgba(253,224,171,.08));
 border:1.5px solid rgba(255,255,255,.5)}.kv4-intro #kv4-world{position:absolute;inset:0;will-change:transform,opacity;backface-visibility:hidden}.kv4-intro #kv4-mugWrap{position:absolute;left:50%;top:212px;width:262px;height:346px;margin-left:-131px;
 transform-origin:50% 60%;will-change:transform,opacity;backface-visibility:hidden}.kv4-intro #kv4-mugWrap svg,.kv4-intro #kv4-owlWrap svg{overflow:visible;display:block}.kv4-intro #kv4-owlWrap{position:absolute;left:50%;top:118px;width:330px;height:400px;margin-left:-165px;
 transform-origin:50% 72%;will-change:transform,opacity;backface-visibility:hidden;opacity:0}.kv4-intro #kv4-owlBody{will-change:transform;backface-visibility:hidden}.kv4-intro #kv4-owlWingR{transform-box:fill-box;transform-origin:18% 12%;will-change:transform}.kv4-intro #kv4-foamWipe{position:absolute;left:-12%;right:-12%;top:-46%;height:48%;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:
  radial-gradient(circle at 10% 96%,#fff 46px,transparent 47px),
  radial-gradient(circle at 30% 100%,#fff 62px,transparent 63px),
  radial-gradient(circle at 52% 94%,#fff 50px,transparent 51px),
  radial-gradient(circle at 72% 100%,#fff 66px,transparent 67px),
  radial-gradient(circle at 90% 95%,#fff 48px,transparent 49px),
  linear-gradient(180deg,#fff 82%,transparent)}.kv4-intro .ring{position:absolute;left:50%;top:330px;width:130px;height:130px;margin:-65px 0 0 -65px;border-radius:50%;
 border:5px solid rgba(253,224,171,.95);pointer-events:none;will-change:transform,opacity;opacity:0}.kv4-intro .title{position:absolute;left:0;right:0;top:552px;text-align:center;z-index:8;will-change:transform,opacity}.kv4-intro .title h1{font-size:54px;font-weight:900;letter-spacing:.01em;color:#fff7ed;line-height:1.08;
 text-shadow:0 4px 0 rgba(69,26,3,.85),0 10px 28px rgba(0,0,0,.5)}.kv4-intro .title h1 span{display:inline-block;opacity:0;will-change:transform,opacity}.kv4-intro .title .am{color:#fbbf24}.kv4-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#fde68a;opacity:0;will-change:transform,opacity;
 text-shadow:0 2px 0 rgba(69,26,3,.7)}.kv4-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.32),transparent)}.kv4-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(28,10,0,.52) 100%);pointer-events:none}.kv4-intro .fadeblack{position:absolute;inset:0;background:#1c0a00;pointer-events:none;will-change:opacity}.kv4-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#fde68a;opacity:0}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
 <div class="fake-game"><div class="card">🧠 Krčmový kvíz</div><div class="card">Lobby…</div></div>
 <div class="intro" id="kv4-intro">
  <div class="glow" id="kv4-glow"></div>
  <div id="kv4-bgbubbles"></div>
  <div class="foamstrip" id="kv4-foamstrip"></div>
  <div id="kv4-world">
   <!-- krígeľ: načapuje sa a priblíži k divákovi -->
   <div id="kv4-mugWrap">
    <svg viewBox="0 0 262 346" width="262" height="346" aria-hidden="true">
     <defs>
      <linearGradient id="kv4-beerG" x1="0" y1="0" x2="0" y2="1">
       <stop offset="0" stop-color="#fcd34d"/><stop offset=".5" stop-color="#f59e0b"/><stop offset="1" stop-color="#b45309"/>
      </linearGradient>
      <clipPath id="kv4-mugClip"><path d="M44 60 L60 306 Q62 327 85 327 L177 327 Q200 327 202 306 L218 60 Z"/></clipPath>
     </defs>
     <path id="kv4-stream" d="M122 -260 L140 -260 L136 78 Q131 88 126 78 Z" fill="#fbbf24"/>
     <path d="M206 112 C 258 108, 264 184, 214 205" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="23"/>
     <path d="M206 112 C 258 108, 264 184, 214 205" fill="none" stroke="rgba(180,83,9,.35)" stroke-width="7"/>
     <g clip-path="url(#kv4-mugClip)">
      <rect x="32" y="42" width="198" height="300" fill="rgba(255,255,255,.15)"/>
      <g id="kv4-beerLevel">
       <rect x="32" y="68" width="198" height="274" fill="url(#kv4-beerG)"/>
       <g id="kv4-beerBubbles" fill="rgba(255,255,255,.85)"></g>
      </g>
      <rect x="60" y="72" width="18" height="240" rx="9" fill="rgba(255,255,255,.34)"/>
      <rect x="88" y="72" width="7" height="240" rx="3.5" fill="rgba(255,255,255,.22)"/>
     </g>
     <g id="kv4-foamTop" fill="#fff">
      <circle cx="60" cy="64" r="28"/><circle cx="96" cy="50" r="36"/><circle cx="134" cy="44" r="40"/>
      <circle cx="172" cy="50" r="35"/><circle cx="204" cy="64" r="26"/>
      <rect x="42" y="54" width="178" height="27" rx="13"/>
     </g>
     <g id="kv4-drips" fill="#fff">
      <path d="M62 78 q10 34 6 52 q-12 -18 -6 -52z"/>
      <path d="M118 82 q11 44 6 66 q-13 -22 -6 -66z"/>
      <path d="M178 78 q10 30 6 46 q-12 -16 -6 -46z"/>
     </g>
     <path d="M44 60 L60 306 Q62 327 85 327 L177 327 Q200 327 202 306 L218 60" fill="none" stroke="rgba(255,255,255,.88)" stroke-width="6"/>
     <ellipse cx="131" cy="60" rx="87" ry="11" fill="none" stroke="rgba(255,255,255,.92)" stroke-width="5"/>
    </svg>
   </div>
   <!-- múdra sova s pivom -->
   <div id="kv4-owlWrap"><div id="kv4-owlBody">
    <svg viewBox="0 0 330 400" width="330" height="400" aria-hidden="true">
     <defs>
      <radialGradient id="kv4-owlG" cx=".5" cy=".34" r=".85">
       <stop offset="0" stop-color="#b45309"/><stop offset=".6" stop-color="#92400e"/><stop offset="1" stop-color="#5b2a06"/>
      </radialGradient>
      <linearGradient id="kv4-beerG2" x1="0" y1="0" x2="0" y2="1">
       <stop offset="0" stop-color="#fbbf24"/><stop offset="1" stop-color="#b45309"/>
      </linearGradient>
     </defs>
     <ellipse cx="165" cy="378" rx="104" ry="15" fill="rgba(0,0,0,.4)"/>
     <path d="M128 340 l14 34 16 -26 14 28 14 -30 16 24 12 -32" fill="#5b2a06"/>
     <path d="M128 362 q-8 12 -20 12 M140 364 q-2 12 -12 16 M196 362 q8 12 20 12 M184 364 q2 12 12 16" stroke="#f59e0b" stroke-width="7" fill="none" stroke-linecap="round"/>
     <path d="M165 58 C 96 58, 58 122, 62 206 C 66 292, 108 356, 165 356 C 222 356, 264 292, 268 206 C 272 122, 234 58, 165 58 Z" fill="url(#kv4-owlG)"/>
     <ellipse cx="165" cy="262" rx="66" ry="82" fill="#fde68a"/>
     <path d="M126 226 q13 12 26 0 M152 226 q13 12 26 0 M178 226 q13 12 26 0 M139 258 q13 12 26 0 M165 258 q13 12 26 0 M152 290 q13 12 26 0" stroke="#d97706" stroke-width="5" fill="none" stroke-linecap="round" opacity=".75"/>
     <path d="M92 84 L76 26 L126 58 Z" fill="#92400e"/>
     <path d="M238 84 L254 26 L204 58 Z" fill="#92400e"/>
     <path d="M96 72 L88 42 L114 58 Z" fill="#f59e0b"/>
     <path d="M234 72 L242 42 L216 58 Z" fill="#f59e0b"/>
     <circle cx="124" cy="140" r="47" fill="#fef3c7"/>
     <circle cx="206" cy="140" r="47" fill="#fef3c7"/>
     <circle cx="124" cy="142" r="21" fill="#fff"/>
     <circle cx="206" cy="142" r="21" fill="#fff"/>
     <g id="kv4-owlPupils">
      <circle cx="128" cy="144" r="10.5" fill="#1c1917"/>
      <circle cx="202" cy="144" r="10.5" fill="#1c1917"/>
      <circle cx="132" cy="140" r="3.6" fill="#fff"/>
      <circle cx="206" cy="140" r="3.6" fill="#fff"/>
     </g>
     <g id="kv4-owlLids" fill="#92400e" opacity="0"><circle cx="124" cy="140" r="47"/><circle cx="206" cy="140" r="47"/></g>
     <circle cx="124" cy="140" r="52" fill="none" stroke="#292524" stroke-width="7"/>
     <circle cx="206" cy="140" r="52" fill="none" stroke="#292524" stroke-width="7"/>
     <path d="M176 132 q-11 -8 -22 0" stroke="#292524" stroke-width="7" fill="none" stroke-linecap="round"/>
     <path d="M165 168 L148 188 Q165 204 182 188 Z" fill="#f59e0b"/>
     <circle cx="96" cy="196" r="13" fill="#fda4af" opacity=".75"/>
     <circle cx="234" cy="196" r="13" fill="#fda4af" opacity=".75"/>
     <path d="M70 196 C 34 224, 30 282, 58 318 C 76 288, 82 240, 84 208 Z" fill="#78350f"/>
     <g id="kv4-owlWingR">
      <path d="M258 196 C 298 216, 310 262, 292 300 C 272 272, 256 236, 250 208 Z" fill="#78350f"/>
      <g transform="translate(238,238)">
       <path d="M52 22 C 84 20, 88 62, 56 74" fill="none" stroke="rgba(255,255,255,.85)" stroke-width="10"/>
       <path d="M4 8 L12 104 Q13 116 26 116 L44 116 Q57 116 58 104 L66 8 Z" fill="url(#kv4-beerG2)"/>
       <rect x="14" y="20" width="8" height="84" rx="4" fill="rgba(255,255,255,.4)"/>
       <g fill="#fff"><circle cx="12" cy="10" r="13"/><circle cx="32" cy="2" r="16"/><circle cx="52" cy="10" r="12"/><rect x="2" y="4" width="66" height="14" rx="7"/></g>
       <path d="M22 18 q5 26 0 40 q-7 -14 0 -40z" fill="#fff"/>
       <path d="M4 8 L12 104 Q13 116 26 116 L44 116 Q57 116 58 104 L66 8" fill="none" stroke="rgba(255,255,255,.9)" stroke-width="4"/>
      </g>
     </g>
    </svg>
   </div></div>
   <div id="kv4-foamWipe"></div>
   <div class="ring" id="kv4-ring"></div>
  </div>
  <div class="title" id="kv4-title"><h1 id="kv4-h1"></h1><p class="sub" id="kv4-sub">Na zdravie a veľa šťastia!</p></div>
  <div class="sweep" id="kv4-sweep"></div>
  <div class="vignette"></div>
  <div class="fadeblack" id="kv4-fadeblack"></div>
  <p class="skip" id="kv4-skip">Ťukni pre preskočenie</p>
 </div>
</div>`

export function KvizIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const t = setTimeout(onDone, 7350)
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
const $=id=>root.querySelector('#kv4-'+id);
const clamp=v=>Math.max(0,Math.min(1,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,v)=>a+(b-a)*v;
const eOut=v=>1-Math.pow(1-v,3), eIn=v=>v*v*v;
const eIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const eBack=v=>{const c=1.9;return 1+ (c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};

// nadpis po písmenkách
const TITLE='Krčmový kvíz';
const h1=$('h1'), letters=[];
[...TITLE].forEach((ch,i)=>{
 const s=document.createElement('span');
 s.textContent=ch===' '?'\u00A0':ch;
 if(i>=8)s.className='am';
 h1.appendChild(s);letters.push(s);
});

// bublinky v pozadí (len pivo)
const bgBubbles=[];
for(let i=0;i<34;i++){
 const s=document.createElement('span');const z=5+rnd()*17;
 s.style.width=z+'px';s.style.height=z+'px';
 $('bgbubbles').appendChild(s);
 bgBubbles.push({el:s,x:rnd()*380,y:120+rnd()*700,sp:26+rnd()*46,ph:rnd()*6.28,sw:4+rnd()*10});
}
// bublinky v pive
const beerBubbles=[];
for(let i=0;i<16;i++){
 const c=document.createElementNS('http://www.w3.org/2000/svg','circle');
 const x=72+rnd()*120,r=2.4+rnd()*3.6;
 c.setAttribute('cx',x);c.setAttribute('r',r);
 $('beerBubbles').appendChild(c);
 beerBubbles.push({el:c,x,sp:34+rnd()*44,off:rnd()*230,ph:rnd()*6.28});
}

function renderAt(t){
 // fade z čiernej + outro
 $('fadeblack').style.opacity=String(1-seg(t,0,0.45));
 const outro=seg(t,7.0,7.3);
 $('world').style.transform=`scale(${1+outro*0.14})`;
 $('world').style.opacity=String(1-outro);
 $('title').style.opacity=String(1-outro);
 $('skip').style.opacity=String(0.85*seg(t,1.2,1.8)*(1-outro));

 // pozadie: bublinky stúpajú, pena hore, žiara
 $('glow').style.opacity=String(0.55+0.45*seg(t,0,1.2));
 $('glow').style.transform=`scale(${1+0.08*Math.sin(t*1.4)})`;
 $('foamstrip').style.transform=`translateY(${-46+46*eOut(seg(t,0.15,0.9))+Math.sin(t*1.1)*3}px)`;
 $('foamstrip').style.opacity=String(seg(t,0.1,0.7));
 for(const b of bgBubbles){
  const y=860-((b.y+t*b.sp)%760);
  const x=b.x+Math.sin(t*1.6+b.ph)*b.sw;
  b.el.style.transform=`translate(${x}px,${y}px)`;
  b.el.style.opacity=String(0.16+0.5*seg(t,0.2,1.0));
 }

 // 1) prázdny krígeľ naskočí, prúd piva, načapuje sa do plna (0.25–2.45)
 const mugIn=eBack(seg(t,0.25,0.85));
 const fill=eIO(seg(t,0.65,2.35));
 // 2) pivo sa priblíži k divákovi (2.45–3.25)
 const zoom=eIn(seg(t,2.45,3.25));
 const mugScale=lerp(0.72,1,mugIn)*(1+zoom*1.9);
 const mugY=lerp(70,0,mugIn)+zoom*46+Math.sin(Math.min(t,2.45)*2.2)*2;
 $('mugWrap').style.transform=`translate(${-zoom*34}px,${mugY}px) scale(${mugScale}) rotate(${Math.sin(Math.min(t,2.45)*1.8)*1.2}deg)`;
 $('mugWrap').style.opacity=String(seg(t,0.25,0.5)*(1-seg(t,3.12,3.3)));
 const stream=seg(t,0.55,0.75)*(1-seg(t,2.25,2.45));
 $('stream').setAttribute('transform',`translate(131 -250) scale(1 ${Math.max(stream,0.001)}) translate(-131 250)`);
 $('stream').setAttribute('opacity',String(stream*0.95));
 $('beerLevel').setAttribute('transform',`translate(0 ${lerp(252,0,fill)})`);
 const foamY=lerp(240,0,fill), foamS=lerp(0.32,1,fill)+0.1*Math.sin(seg(t,2.35,3.0)*Math.PI);
 $('foamTop').setAttribute('transform',`translate(131 ${66+foamY}) scale(${foamS}) translate(-131 -66)`);
 $('foamTop').setAttribute('opacity',String(seg(t,1.0,1.45)));
 const drips=seg(t,2.3,2.6);
 $('drips').setAttribute('transform',`translate(0 ${lerp(-10,8,drips)})`);
 $('drips').setAttribute('opacity',String(drips));
 for(const b of beerBubbles){
  const y=330-((b.off+t*b.sp)%238);
  b.el.setAttribute('cy',y);
  b.el.setAttribute('cx',b.x+Math.sin(t*3+b.ph)*2.4);
  b.el.setAttribute('opacity',String(0.25+0.65*fill));
 }

 // penový prechod (3.05–3.75)
 const wipe=seg(t,3.05,3.75);
 $('foamWipe').style.transform=`translateY(${lerp(0,300,eIO(wipe))}%)`;
 $('foamWipe').style.opacity=String(wipe>0&&wipe<1?1:0);

 // 3) múdra sova s pivom (3.3–4.2), mávanie krídlom, žmurknutie
 const owlIn=seg(t,3.3,4.05);
 const owlScale=lerp(0.55,1,eBack(owlIn));
 const owlY=lerp(150,0,eOut(owlIn));
 $('owlWrap').style.transform=`translateY(${owlY}px) scale(${owlScale}) rotate(${lerp(-5,0,owlIn)}deg)`;
 $('owlWrap').style.opacity=String(seg(t,3.3,3.55));
 const bob=t>4.05?Math.sin((t-4.05)*5.2)*4.5:0;
 $('owlBody').style.transform=`translateY(${bob}px) rotate(${t>4.05?Math.sin((t-4.05)*5.2+0.6)*1.1:0}deg)`;
 const cheers=seg(t,4.35,4.75)*(1-0.45*seg(t,5.1,5.6));
 $('owlWingR').style.transform=`rotate(${-17*cheers}deg) translateY(${-8*cheers}px)`;
 const blink=(t>5.55&&t<5.72)?1:0;
 $('owlLids').setAttribute('opacity',String(blink));
 $('owlPupils').setAttribute('transform',`translate(${Math.sin(t*0.9)*2.2} ${Math.cos(t*0.7)*1.4})`);
 const ring=seg(t,3.95,4.7);
 $('ring').style.transform=`scale(${0.4+ring*2.6})`;
 $('ring').style.opacity=String(ring>0&&ring<1?(1-ring)*0.9:0);

 // nadpis: písmenká 3.75–4.45, drží čitateľný do 6.9 (vyše 2,4 s celý)
 letters.forEach((s,i)=>{
  const v=seg(t,3.55+i*0.045,3.93+i*0.045);
  const sc=lerp(0.3,1,eBack(v));
  s.style.transform=`translateY(${lerp(56,0,eOut(v))}px) scale(${sc}) rotate(${lerp(i%2?7:-7,0,v)}deg)`;
  s.style.opacity=String(seg(t,3.55+i*0.045,3.75+i*0.045));
 });
 const sub=seg(t,4.35,4.85);
 $('sub').style.transform=`translateY(${lerp(22,0,eOut(sub))}px)`;
 $('sub').style.opacity=String(sub);
 const sweep=seg(t,5.0,6.0);
 $('sweep').style.transform=`translateX(${lerp(-190,560,eIO(sweep))}px) skewX(-14deg)`;
 $('sweep').style.opacity=String(sweep>0&&sweep<1?1:0);
}
let manual=false;
const t0=performance.now();
function frame(now){
 if(!manual){const t=(now-t0)/1000;renderAt(Math.min(t,7.3));if(t<7.4)raf=requestAnimationFrame(frame);}
}
raf=requestAnimationFrame(frame);
$('intro').addEventListener('pointerdown',()=>$('intro').style.display='none');
    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="kv4-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#1c0a00' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
