// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro Slovné schody v4 (Daniel schválil video 11. 12. 2026) — portované
 *  z preview intro-animacie-v4, CSS zapuzdrené pod .ss4-intro, názov
 *  drží 2+ s, ťuknutím sa preskočí, animujú sa len transform a opacity. */
const CSS = `.ss4-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#9a3412}.ss4-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#fff7ed,#ffedd5);padding:70px 24px;color:#7c2d12}.ss4-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(124,45,18,.16);margin-bottom:16px;font-weight:800}.ss4-intro .intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(125% 74% at 50% 28%,#fdba74 0%,#f97316 38%,#c2410c 72%,#431407 112%)}.ss4-intro .rays{position:absolute;left:50%;top:320px;width:980px;height:980px;margin:-490px 0 0 -490px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:repeating-conic-gradient(from 0deg,rgba(255,255,255,.13) 0 6deg,transparent 6deg 14deg);
 -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 66%);
 mask-image:radial-gradient(circle,#000 0%,transparent 66%)}.ss4-intro .glow{position:absolute;left:50%;top:320px;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(254,249,195,.55),rgba(249,115,22,.22) 48%,transparent 70%)}.ss4-intro .doodle{position:absolute;left:0;top:0;pointer-events:none;will-change:transform,opacity;backface-visibility:hidden;
 font-weight:900;color:rgba(255,247,237,.85);text-shadow:0 3px 0 rgba(67,20,7,.35)}.ss4-intro .doodle svg{display:block}.ss4-intro #ss4-world{position:absolute;inset:0;will-change:transform,opacity;backface-visibility:hidden}.ss4-intro .scene{position:absolute;left:0;right:0;top:96px;height:448px;will-change:transform;backface-visibility:hidden}.ss4-intro .scene svg{width:100%;height:auto;overflow:visible;display:block}.ss4-intro .ring{position:absolute;left:294px;top:227px;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 border:4px solid rgba(254,240,138,.95);pointer-events:none;will-change:transform,opacity;opacity:0}.ss4-intro #ss4-confetti{position:absolute;inset:0;pointer-events:none}.ss4-intro #ss4-confetti span{position:absolute;left:0;top:0;backface-visibility:hidden}.ss4-intro .title{position:absolute;left:0;right:0;top:572px;text-align:center;z-index:8;will-change:transform,opacity}.ss4-intro .title h1{font-size:49px;font-weight:900;letter-spacing:.01em;color:#fff;line-height:1.05;white-space:nowrap;
 text-shadow:0 4px 0 rgba(67,20,7,.35),0 10px 26px rgba(67,20,7,.45)}.ss4-intro .title h1 span{display:inline-block;opacity:0;will-change:transform,opacity}.ss4-intro .title .lt{color:#fde047}.ss4-intro .title .pk{color:#f9a8d4}.ss4-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#ffedd5;opacity:0;will-change:transform,opacity;
 text-shadow:0 2px 0 rgba(67,20,7,.35)}.ss4-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.34),transparent)}.ss4-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,transparent 52%,rgba(67,20,7,.5) 100%);pointer-events:none}.ss4-intro .fadeblack{position:absolute;inset:0;background:#2a1005;pointer-events:none;will-change:opacity}.ss4-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#ffedd5;opacity:0}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
 <div class="fake-game"><div class="card">🪜 Slovné schody</div><div class="card">Voľné schody</div></div>
 <div class="intro" id="ss4-intro">
  <div class="rays" id="ss4-rays"></div>
  <div class="glow" id="ss4-glow"></div>
  <div id="ss4-doodles"></div>
  <div id="ss4-world">
   <div class="scene" id="ss4-scene">
    <svg id="ss4-svg" viewBox="0 0 390 448" aria-hidden="true">
      <defs>
        <linearGradient id="ss4-stepG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffedd5"/><stop offset=".18" stop-color="#fdba74"/>
          <stop offset="1" stop-color="#c2410c"/>
        </linearGradient>
        <linearGradient id="ss4-tileG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffedd5"/>
        </linearGradient>
        <linearGradient id="ss4-tileHotG" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#f59e0b"/>
        </linearGradient>
      </defs>
      <ellipse cx="195" cy="424" rx="168" ry="16" fill="rgba(67,20,7,.35)"/>
      <g id="ss4-arcs" fill="none" stroke="rgba(255,247,237,.9)" stroke-width="4"
         stroke-linecap="round" stroke-dasharray="1 11"></g>
      <g id="ss4-steps"></g>
      <g id="ss4-tiles"></g>
      <g id="ss4-sparks" fill="#fde047"></g>
      <g id="ss4-flag" opacity="0">
        <rect x="344" y="52" width="6" height="86" rx="3" fill="#7c2d12"/>
        <path id="ss4-flagCloth" d="M350 54 L386 66 L350 82 Z" fill="#ec4899"/>
        <circle cx="347" cy="50" r="7" fill="#fde047"/>
      </g>
      <g id="ss4-stars" opacity="0" fill="#fde047">
        <path d="M52 120 l4.5 11 11.5 1.2 -8.6 7.8 2.6 11.2 -10 -6 -10 6 2.6 -11.2 -8.6 -7.8 11.5 -1.2z"/>
        <path d="M330 180 l3.6 8.8 9.2 1 -6.9 6.2 2.1 9 -8 -4.8 -8 4.8 2.1 -9 -6.9 -6.2 9.2 -1z"/>
        <path d="M44 268 l3 7.4 7.7.8 -5.8 5.2 1.8 7.6 -6.7 -4 -6.7 4 1.8 -7.6 -5.8 -5.2 7.7 -.8z"/>
      </g>
    </svg>
   </div>
   <div class="ring" id="ss4-ring"></div>
   <div id="ss4-confetti"></div>
   <div class="title" id="ss4-title"><h1 id="ss4-h1"></h1><p class="sub" id="ss4-sub">Meň jedno písmeno a stúpaj!</p></div>
  </div>
  <div class="sweep" id="ss4-sweep"></div>
  <div class="vignette"></div>
  <div class="fadeblack" id="ss4-fadeblack"></div>
  <p class="skip" id="ss4-skip">Ťukni pre preskočenie</p>
 </div>
</div>`

export function SchodyIntro({ onDone }: { onDone: () => void }) {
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
const $=id=>root.querySelector('#ss4-'+id);
const NS='http://www.w3.org/2000/svg';
const clamp=v=>Math.max(0,Math.min(1,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const lerp=(a,b,v)=>a+(b-a)*v;
const eOut=v=>1-Math.pow(1-v,3), eIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const eBack=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
const mk=(tag,attrs,parent)=>{const e=document.createElementNS(NS,tag);
 for(const k in attrs)e.setAttribute(k,attrs[k]);parent.appendChild(e);return e;};
// doodles: písmená a tvary po stranách
const dCols=['#fde047','#f9a8d4','#ffedd5','#fdba74','#a5b4fc','#fda4af'];
const dLetters=['A','Ž','?','B','E','!','S','V'];
const doodles=[];
for(let i=0;i<22;i++){
 const el=document.createElement('div');el.className='doodle';
 if(i%3===2){const c=dCols[i%6];
  el.innerHTML=`<svg width="26" height="26" viewBox="0 0 26 26"><path d="M13 2 V24 M2 13 H24" stroke="${c}" stroke-width="5" stroke-linecap="round"/></svg>`;
 }else{el.textContent=dLetters[i%8];el.style.fontSize=(24+(i*7)%18)+'px';el.style.color=dCols[i%6];}
 $('doodles').appendChild(el);
 const side=i%2?1:-1;
 doodles.push({el,x:side<0?10+(i*23)%56:316+(i*29)%34,y:56+(i*61)%620,
  s:0.75+((i*13)%10)/18,ph:i*1.37,delay:0.15+(i%8)*0.09,rot:((i*47)%44)-22});
}
// konfety na vrchole
const confCols=['#fde047','#f472b6','#fb923c','#fff','#fdba74','#a5b4fc'];
const confs=[];
for(let i=0;i<44;i++){
 const el=document.createElement('span');const w=6+(i*13)%8;
 el.style.width=w+'px';el.style.height=(w*0.55)+'px';el.style.background=confCols[i%6];el.style.borderRadius='2px';
 $('confetti').appendChild(el);
 const ang=(i/44)*Math.PI*2+((i*37)%10)/22, dist=90+((i*53)%160);
 confs.push({el,dx:Math.cos(ang)*dist,dy:Math.sin(ang)*dist*0.72,rot:((i*97)%540)-270,delay:(i%6)*0.02});
}
// názov po písmenkách
const word='Slovné schody';
const h1=$('h1');const letters=[];
[...word].forEach((ch,i)=>{
 const s=document.createElement('span');s.textContent=ch===' '?'\u00A0':ch;
 if(i===0)s.className='lt'; if(i===word.length-1)s.className='pk';
 h1.appendChild(s);letters.push(s);
});
/* ===== schody a kocky =====
   KOS → LOS → LES → LEV, zmenené písmeno svieti žlto. */
const WORDS=['KOS','LOS','LES','LEV'];
const HOT=[-1,0,1,2];               // index zmeneného písmena
const STEP_T=[0.95,1.6,2.25,2.9];   // kedy slovo naskáče
const stepX=i=>4+i*79, stepTop=i=>356-i*68, STEP_W=106, TILE=30;
const stepEls=[], tileEls=[], arcEls=[], sparkEls=[];
for(let i=0;i<4;i++){
 const g=mk('g',{},$('steps'));
 mk('rect',{x:stepX(i),y:stepTop(i),width:STEP_W,height:424-stepTop(i),rx:12,fill:'url(#stepG)'},g);
 mk('rect',{x:stepX(i),y:stepTop(i),width:STEP_W,height:13,rx:6,fill:'rgba(255,255,255,.55)'},g);
 mk('rect',{x:stepX(i)+STEP_W-16,y:stepTop(i)+13,width:16,height:424-stepTop(i)-13,fill:'rgba(124,45,18,.20)'},g);
 stepEls.push(g);
 if(i<3){
  const x0=stepX(i)+STEP_W-8, y0=stepTop(i)-46, x1=stepX(i+1)+16, y1=stepTop(i+1)-46;
  const p=mk('path',{d:`M${x0} ${y0} Q${(x0+x1)/2} ${Math.min(y0,y1)-44} ${x1} ${y1}`,opacity:0},$('arcs'));
  arcEls.push(p);
 }
}
for(let i=0;i<4;i++){
 WORDS[i].split('').forEach((ch,j)=>{
  const hot=j===HOT[i];
  const cx=stepX(i)+STEP_W/2+(j-1)*(TILE+3), cy=stepTop(i)-TILE/2-5;
  const g=mk('g',{},$('tiles'));
  mk('rect',{x:-TILE/2,y:-TILE/2+3,width:TILE,height:TILE,rx:8,fill:'rgba(124,45,18,.35)'},g);
  mk('rect',{x:-TILE/2,y:-TILE/2,width:TILE,height:TILE,rx:8,
    fill:hot?'url(#tileHotG)':'url(#tileG)',
    stroke:hot?'#b45309':'rgba(124,45,18,.35)','stroke-width':hot?2.5:2},g);
  const tx=mk('text',{x:0,y:2,'text-anchor':'middle','dominant-baseline':'middle',
    'font-size':21,'font-weight':900,fill:hot?'#7c2d12':'#9a3412',
    'font-family':'system-ui,sans-serif'},g);
  tx.textContent=ch;
  tileEls.push({g,cx,cy,step:i,j,hot});
  if(hot)for(let k=0;k<6;k++){
   const ang=k/6*Math.PI*2+0.4;
   const s=mk('path',{d:'M0 -7 L2 0 L0 7 L-2 0 Z',opacity:0},$('sparks'));
   sparkEls.push({el:s,cx,cy,dx:Math.cos(ang)*30,dy:Math.sin(ang)*30,at:STEP_T[i]+0.32});
  }
 });
}
function renderAt(t){
 $('fadeblack').style.opacity=String(1-seg(t,0,0.55));
 const out=eIO(seg(t,6.35,7.0));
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
 const camIn=eOut(seg(t,0,1.6)), camOut=seg(t,4.6,6.35);
 $('scene').style.transform=`scale(${lerp(0.9,1.0,camIn)-camOut*0.05}) translateY(${lerp(22,-2,camIn)-camOut*10}px)`;
 // schody vyrastú zdola, jeden po druhom
 stepEls.forEach((g,i)=>{
  const v=eBack(seg(t,0.18+i*0.16,0.95+i*0.16));
  g.setAttribute('opacity',String(clamp(v*1.8)));
  g.setAttribute('transform',
   `translate(${stepX(i)+STEP_W/2} 424) scale(${lerp(0.86,1,v)} ${Math.max(0.04,v)}) translate(${-(stepX(i)+STEP_W/2)} -424)`);
 });
 // bodkované oblúky medzi schodmi
 arcEls.forEach((p,i)=>{
  p.setAttribute('opacity',String(seg(t,STEP_T[i]+0.45,STEP_T[i]+0.8)*0.85));
 });
 // kocky naskakujú po slovách, zmenené písmeno poskočí a svieti
 tileEls.forEach(o=>{
  const t0=STEP_T[o.step]+o.j*0.09;
  const v=seg(t,t0,t0+0.5), e=eBack(v);
  const drop=lerp(-86,0,eOut(v));
  const land=t>t0+0.42&&t<t0+0.78?Math.sin(seg(t,t0+0.42,t0+0.78)*Math.PI):0;
  const hotBounce=o.hot?Math.abs(Math.sin(Math.max(0,t-t0-0.5)*5.4))*
    seg(t,t0+0.5,t0+0.75)*(1-seg(t,4.6,5.4))*7:0;
  const idle=t>4.2?Math.sin(t*2.6+o.step*1.3+o.j)*1.6:0;
  o.g.setAttribute('opacity',String(clamp(v*2.4)));
  o.g.setAttribute('transform',
   `translate(${o.cx} ${o.cy+drop-hotBounce+idle}) rotate(${lerp(-14,0,e)}) `+
   `scale(${lerp(0.5,1,e)*(1+land*0.13)} ${lerp(0.5,1,e)*(1-land*0.15)})`);
 });
 sparkEls.forEach(s=>{
  const v=seg(t,s.at,s.at+0.55);
  s.el.setAttribute('opacity',String(t<s.at?0:Math.sin(v*Math.PI)));
  s.el.setAttribute('transform',
   `translate(${s.cx+s.dx*eOut(v)} ${s.cy+s.dy*eOut(v)}) rotate(${v*160}) scale(${0.6+v*0.7})`);
 });
 // vlajka na vrchole + hviezdičky
 const fv=eBack(seg(t,3.35,3.95));
 $('flag').setAttribute('opacity',String(clamp(fv*1.8)));
 $('flag').setAttribute('transform',
  `translate(347 138) scale(${Math.max(0.05,fv)}) translate(-347 -138)`);
 $('flagCloth').setAttribute('transform',
  `translate(350 68) skewY(${Math.sin(t*6)*4}) translate(-350 -68)`);
 const stv=eBack(seg(t,3.5,4.05));
 $('stars').setAttribute('opacity',String(clamp(stv*1.6)));
 $('stars').setAttribute('transform',
  `translate(195 210) scale(${0.6+0.4*stv}) rotate(${Math.sin(t*2.4)*3}) translate(-195 -210)`);
 // rázová vlna + konfety pri LEV
 const rv=seg(t,3.4,4.3);
 $('ring').style.opacity=String(t<3.4?0:(1-rv)*0.85);
 $('ring').style.transform=`scale(${0.35+rv*2.6})`;
 confs.forEach(c=>{const v=seg(t,3.4+c.delay,4.75+c.delay);
  const x=294+c.dx*eOut(v), y=227+c.dy*eOut(v)+v*v*230;
  c.el.style.transform=`translate(${x}px,${y}px) rotate(${c.rot*v}deg)`;
  c.el.style.opacity=String(t<3.4?0:clamp(Math.min(v*6,(1-v)*3)));});
 // názov po písmenkách (od 3,55 s, celý do ~4,25 s), podtitulok, sweep
 letters.forEach((s,i)=>{const v=seg(t,3.55+i*0.04,4.05+i*0.04);const e=eBack(v);
  s.style.opacity=String(clamp(v*2.2));
  s.style.transform=`translateY(${lerp(58,0,e)}px) scale(${lerp(0.4,1,e)}) rotate(${lerp(-9,0,e)}deg)`;});
 const sv=eOut(seg(t,4.35,4.95));
 $('sub').style.opacity=String(sv);
 $('sub').style.transform=`translateY(${lerp(20,0,sv)}px)`;
 const sw=seg(t,5.0,6.0);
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
    <div ref={rootRef} className="ss4-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#2a1005' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
