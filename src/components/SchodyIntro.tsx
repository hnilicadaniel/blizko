// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro v3 (Daniel schválil video 11. 12. 2026) — portované z preview,
 *  CSS zapuzdrené pod .sc-intro, názov drží 2+ s, ťuknutím sa preskočí. */
const CSS = `.sc-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#fff7ed}.sc-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#fff7ed,#ffedd5);padding:70px 24px;color:#7c2d12}.sc-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(124,45,18,.16);margin-bottom:16px;font-weight:800}.sc-intro .intro{position:absolute;inset:0;overflow:hidden;cursor:pointer}.sc-intro svg.scene{position:absolute;inset:0;width:390px;height:844px;display:block}.sc-intro .title-wrap{position:absolute;left:0;right:0;top:612px;text-align:center;pointer-events:none}.sc-intro .title{font-size:52px;font-weight:900;letter-spacing:.5px;line-height:1.05;color:#fff;
 text-shadow:0 4px 0 #c2410c,0 10px 26px rgba(67,20,7,.55);white-space:nowrap}.sc-intro .title .ch{display:inline-block;will-change:transform,opacity}.sc-intro .sub{margin-top:12px;font-size:20px;font-weight:800;color:#ffedd5;text-shadow:0 3px 12px rgba(67,20,7,.6);opacity:0}.sc-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#fff;opacity:0;text-shadow:0 2px 8px rgba(67,20,7,.6)}
`
const HTML = `<div class="stage">
  <div class="fake-game">
    <div class="card">🪜 Slovné schody</div>
    <div class="card">Denná úloha</div>
    <div class="card">Voľné schody</div>
  </div>
  <div class="intro" id="sc-intro">
    <svg class="scene" viewBox="0 0 390 844" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#431407"/><stop offset=".34" stop-color="#9a3412"/>
          <stop offset=".62" stop-color="#ea580c"/><stop offset=".85" stop-color="#fb923c"/>
          <stop offset="1" stop-color="#fdba74"/>
        </linearGradient>
        <radialGradient id="sc-sunGlow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stop-color="#fef3c7" stop-opacity=".95"/>
          <stop offset=".35" stop-color="#fde68a" stop-opacity=".55"/>
          <stop offset="1" stop-color="#fde68a" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="sc-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffedd5"/>
        </linearGradient>
        <linearGradient id="sc-top" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fde68a"/><stop offset="1" stop-color="#fbbf24"/>
        </linearGradient>
        <linearGradient id="sc-side" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fed7aa"/><stop offset="1" stop-color="#fdba74"/>
        </linearGradient>
        <filter id="sc-soft" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="6"/>
        </filter>
        <filter id="sc-blur2" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2"/>
        </filter>
      </defs>

      <rect width="390" height="844" fill="url(#sc-sky)"/>
      <g id="sc-rays" opacity="0"></g>
      <circle id="sc-sun" cx="195" cy="330" r="230" fill="url(#sc-sunGlow)"/>
      <circle cx="195" cy="330" r="62" fill="#fef9c3" opacity=".9" filter="url(#sc-soft)"/>
      <g id="sc-bgLetters" font-weight="900" fill="#fff"></g>
      <g id="sc-clouds"></g>
      <path d="M0 560 Q90 505 195 548 T390 535 V844 H0 Z" fill="#7c2d12" opacity=".38"/>
      <path d="M0 640 Q110 585 220 628 T390 612 V844 H0 Z" fill="#431407" opacity=".5"/>
      <ellipse id="sc-groundShadow" cx="200" cy="592" rx="168" ry="24" fill="#431407" opacity=".35" filter="url(#sc-soft)"/>
      <g id="sc-steps"></g>
      <g id="sc-flag" opacity="0">
        <rect x="-3.5" y="-118" width="7" height="120" rx="3.5" fill="#78350f"/>
        <circle cx="0" cy="-123" r="8.5" fill="#facc15" stroke="#b45309" stroke-width="2"/>
        <path id="sc-flagCloth" d="M3 -116 Q42 -128 76 -114 Q42 -100 3 -90 Z" fill="#ec4899"/>
        <path id="sc-flagStar" d="M36 -118 l4 8.2 9 1.2 -6.6 6.3 1.6 8.9 -8 -4.2 -8 4.2 1.6 -8.9 -6.6 -6.3 9 -1.2 Z" fill="#fef9c3"/>
      </g>
      <g id="sc-cubes"></g>
      <g id="sc-puffs"></g>
      <g id="sc-sparkles"></g>
      <g id="sc-confetti"></g>
    </svg>
    <div class="title-wrap">
      <div class="title" id="sc-title"></div>
      <div class="sub" id="sc-sub">Krok za krokom k cieľu!</div>
    </div>
    <div class="skip" id="sc-skip">Ťukni pre preskočenie</div>
  </div>
</div>`

export function SchodyIntro({ onDone }: { onDone: () => void }) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { onDone(); return }
    const t = setTimeout(onDone, 6400)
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

const $=id=>root.querySelector('#sc-' + id);
const NS='http://www.w3.org/2000/svg';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const seg=(t,a,b)=>clamp((t-a)/(b-a));
const easeOut=t=>1-Math.pow(1-t,3);
const easeInOut=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const backOut=t=>{const c=1.9;return 1+(c+1)*Math.pow(t-1,3)+c*Math.pow(t-1,2)};
const bounceOut=t=>{const n=7.5625,d=2.75;
  if(t<1/d)return n*t*t; if(t<2/d)return n*(t-=1.5/d)*t+.75;
  if(t<2.5/d)return n*(t-=2.25/d)*t+.9375; return n*(t-=2.625/d)*t+.984375};
function el(tag,attrs,parent){const e=document.createElementNS(NS,tag);
  for(const k in attrs)e.setAttribute(k,attrs[k]); if(parent)parent.appendChild(e); return e}

/* svetelné lúče */
const rays=$('rays');
for(let i=0;i<12;i++){const a=i/12*Math.PI*2;
  el('polygon',{points:`195,330 ${195+Math.cos(a-.045)*460},${330+Math.sin(a-.045)*460} ${195+Math.cos(a+.045)*460},${330+Math.sin(a+.045)*460}`,
    fill:'#fde68a',opacity:i%2?.10:.05},rays)}

/* plávajúce písmená v pozadí */
const bgL=$('bgLetters'); const letters='ABCDEFGHIJKLMNOPRSTUVZÁČĎÉÍĽŇÓŠŤÚÝŽ';
const bgData=[];
for(let i=0;i<26;i++){const x=18+((i*67)%354), y=60+((i*113)%520), s=20+((i*29)%34);
  const t=el('text',{x,y,'font-size':s,opacity:.10+((i*7)%10)/90,'text-anchor':'middle',
    filter:i%3?'url(#sc-blur2)':'none'},bgL);
  t.textContent=letters[(i*7)%letters.length];
  bgData.push({t,x,y,ph:i*1.37,sp:.5+(i%5)*.13})}

/* oblaky */
const clouds=$('clouds'); const cloudData=[];
[[70,150,1],[320,110,.8],[250,215,.62],[60,300,.55],[345,290,.7]].forEach(([x,y,s],i)=>{
  const g=el('g',{opacity:.5},clouds);
  [[0,0,44,20],[34,4,36,16],[-36,5,32,15],[8,-12,34,17]].forEach(([cx,cy,rx,ry])=>
    el('ellipse',{cx,cy,rx,ry,fill:'#fff7ed'},g));
  cloudData.push({g,x,y,s,ph:i*2.1})});

/* schody: KOS → LOS → LES → LEV, zmenené písmeno svieti */
const words=[['K','O','S'],['L','O','S'],['L','E','S'],['L','E','V']];
const changed=[-1,0,1,2];
const stepW=76, depth=17, baseY=588;
const stepsG=$('steps'); const stepData=[];
words.forEach((w,i)=>{
  const x=34+i*80, topY=512-i*74, h=baseY-topY;
  const g=el('g',{},stepsG);
  el('polygon',{points:`${x},${topY} ${x+depth},${topY-depth} ${x+stepW+depth},${topY-depth} ${x+stepW},${topY}`,
    fill:'url(#sc-top)'},g);
  el('polygon',{points:`${x+stepW},${topY} ${x+stepW+depth},${topY-depth} ${x+stepW+depth},${baseY-depth} ${x+stepW},${baseY}`,
    fill:'url(#sc-side)'},g);
  el('rect',{x,y:topY,width:stepW,height:h,rx:7,fill:'url(#sc-front)'},g);
  el('rect',{x,y:topY,width:stepW,height:9,rx:4,fill:'#f59e0b',opacity:.85},g);
  const letterEls=w.map((ch,j)=>{
    const hot=j===changed[i];
    if(hot)el('circle',{cx:x+stepW/2+(j-1)*23,cy:topY+40,r:16,fill:'#ec4899',opacity:.16,class:'hotGlow'},g);
    const t=el('text',{x:x+stepW/2+(j-1)*23,y:topY+50,'text-anchor':'middle','font-size':31,
      'font-weight':900,fill:hot?'#db2777':'#7c2d12'},g);
    t.textContent=ch; return t});
  /* bodky/podčiarknutie ako v hre */
  el('rect',{x:x+13,y:topY+62,width:stepW-26,height:5,rx:2.5,fill:'#fed7aa'},g);
  /* drážky na čele schodu */
  for(let gy=topY+92;gy<baseY-16;gy+=34)
    el('rect',{x:x+10,y:gy,width:stepW-20,height:4,rx:2,fill:'#fdba74',opacity:.55},g);
  stepData.push({g,x,topY,cx:x+stepW/2,letterEls})});

/* písmenkové kocky s očami a nohami */
const cubeDefs=[
  {ch:'A',c1:'#38bdf8',c2:'#0284c7',delay:0},
  {ch:'B',c1:'#a78bfa',c2:'#7c3aed',delay:.34},
  {ch:'C',c1:'#34d399',c2:'#059669',delay:.68}];
const cubesG=$('cubes');
const cubeData=cubeDefs.map(d=>{
  const sh=el('ellipse',{rx:19,ry:6,fill:'#431407',opacity:.3,filter:'url(#sc-soft)'},cubesG);
  const g=el('g',{},cubesG);
  el('rect',{x:-21,y:-42,width:42,height:42,rx:11,fill:d.c1,stroke:d.c2,'stroke-width':3},g);
  el('rect',{x:-21,y:-42,width:42,height:15,rx:7,fill:'#fff',opacity:.28},g);
  const t=el('text',{x:0,y:-13,'text-anchor':'middle','font-size':24,'font-weight':900,fill:'#fff',
    style:'text-shadow:none'},g); t.textContent=d.ch;
  const eyeL=el('circle',{cx:-8,cy:-33,r:3.4,fill:'#1e293b'},g);
  const eyeR=el('circle',{cx:8,cy:-33,r:3.4,fill:'#1e293b'},g);
  el('circle',{cx:-6.8,cy:-34.4,r:1.2,fill:'#fff'},g);
  el('circle',{cx:9.2,cy:-34.4,r:1.2,fill:'#fff'},g);
  const footL=el('ellipse',{cx:-10,cy:1,rx:8,ry:4,fill:d.c2},g);
  const footR=el('ellipse',{cx:10,cy:1,rx:8,ry:4,fill:d.c2},g);
  return {...d,g,sh,eyeL,eyeR,footL,footR}});

/* prachové obláčiky, iskry, konfety */
const puffsG=$('puffs'); const puffData=[];
stepData.forEach((s,i)=>{for(let k=0;k<5;k++){
  const c=el('circle',{r:5+k*2,fill:'#ffedd5',opacity:0},puffsG);
  puffData.push({c,x:s.cx+(k-2)*17,y:baseY-4,at:.32+i*.3,dx:(k-2)*22})}});
const sparkG=$('sparkles'); const sparkData=[];
for(let i=0;i<16;i++){const a=i/16*Math.PI*2;
  const p=el('path',{d:'M0 -9 L2.4 -2.4 L9 0 L2.4 2.4 L0 9 L-2.4 2.4 L-9 0 L-2.4 -2.4 Z',
    fill:i%2?'#facc15':'#fff',opacity:0},sparkG);
  sparkData.push({p,x:stepData[3].cx+Math.cos(a)*66,y:stepData[3].topY-78+Math.sin(a)*52,at:2.72+(i%4)*.07})}
const confG=$('confetti'); const confData=[];
const confColors=['#ec4899','#facc15','#38bdf8','#a78bfa','#34d399','#fff'];
for(let i=0;i<42;i++){const r=el('rect',{width:7,height:11,rx:2,fill:confColors[i%6],opacity:0},confG);
  confData.push({r,x:20+((i*53)%350),delay:(i%14)*.045,drift:((i*31)%60)-30,rot:(i*47)%360})}

/* titulok po písmenách */
const titleEl=$('title');
const titleChars=[...'Slovné schody'].map(ch=>{
  const s=document.createElement('span'); s.className='ch';
  s.textContent=ch===' '?'\u00A0':ch; titleEl.appendChild(s); return s});

/* trasa kociek: zem → schody → vrchol */
const route=[{x:-30,y:baseY},
  ...stepData.map(s=>({x:s.cx,y:s.topY})),
  {x:stepData[3].cx+4,y:stepData[3].topY}];
function cubePos(t,delay){
  const start=1.05+delay, hopDur=.52, hops=4;
  const lt=t-start;
  if(lt<0)return{...route[0],air:0,squash:0,visible:t>.55+delay};
  const idx=Math.min(hops-1,Math.floor(lt/hopDur));
  const f=clamp((lt-idx*hopDur)/hopDur);
  if(lt>=hops*hopDur){ /* oslava na vrchole */
    const ct=t-(start+hops*hopDur);
    const jump=Math.abs(Math.sin(ct*5.2+delay*9))*16*clamp(ct*3)*(ct<1.7?1:Math.max(0,1-(ct-1.7)*3));
    const spread=(delay-.34)*64;
    return{x:route[4].x+spread,y:route[4].y-jump,air:jump/16,squash:0,visible:true,celebrate:ct}}
  const a=route[idx],b=route[idx+1];
  const x=a.x+(b.x-a.x)*easeInOut(f);
  const arc=Math.sin(f*Math.PI)*(54+idx*7);
  const y=a.y+(b.y-a.y)*f-arc;
  const squash=f<.16?Math.sin(f/.16*Math.PI)*.22:(f>.86?Math.sin((f-.86)/.14*Math.PI)*.26:0);
  return{x,y,air:Math.sin(f*Math.PI),squash,visible:true}}

const flag=$('flag'), flagCloth=$('flagCloth'), flagStar=$('flagStar');
const topStep=stepData[3];
const t0=performance.now();
function frame(now){
  const t=(now-t0)/1000;
  /* pozadie */
  $('rays').setAttribute('opacity',.9*seg(t,.1,1.2));
  $('rays').setAttribute('transform',`rotate(${t*2.2} 195 330)`);
  $('sun').setAttribute('opacity',.55+.45*seg(t,0,.9));
  bgData.forEach(d=>{const y=d.y+Math.sin(t*d.sp+d.ph)*11;
    d.t.setAttribute('y',y); d.t.setAttribute('x',d.x+Math.cos(t*d.sp*.7+d.ph)*6)});
  cloudData.forEach(d=>{const x=d.x+Math.sin(t*.16+d.ph)*16;
    d.g.setAttribute('transform',`translate(${x} ${d.y}) scale(${d.s})`)});
  /* schody padajú a odrážajú sa */
  stepData.forEach((s,i)=>{
    const f=seg(t,.3+i*.3,1.15+i*.3);
    const drop=(1-bounceOut(f))*-430;
    const sq=f>.55&&f<1?Math.sin((f-.55)/.45*Math.PI)*.07:0;
    s.g.setAttribute('transform',
      `translate(${s.cx} ${baseY+drop}) scale(${1+sq} ${1-sq}) translate(${-s.cx} ${-baseY})`);
    s.g.setAttribute('opacity',f<=0?0:1);
    const hot=s.letterEls[changed[i]];
    if(hot){const p=seg(t,1.55+i*.42,1.95+i*.42);
      const sc=1+Math.sin(p*Math.PI)*.45;
      const cx=s.cx+(changed[i]-1)*23, cy=s.topY+40;
      hot.setAttribute('transform',`translate(${cx} ${cy}) scale(${sc}) translate(${-cx} ${-cy})`)}
  });
  puffData.forEach(d=>{const f=seg(t,d.at+.55,d.at+1.15);
    d.c.setAttribute('cx',d.x+d.dx*f); d.c.setAttribute('cy',d.y-14*f);
    d.c.setAttribute('opacity',f>0&&f<1?.55*(1-f):0)});
  /* vlajka */
  const ff=seg(t,2.35,2.95);
  flag.setAttribute('opacity',ff);
  const wave=Math.sin(t*7)*4;
  flag.setAttribute('transform',
    `translate(${topStep.cx+30} ${topStep.topY+2}) scale(${backOut(ff)}) rotate(${Math.sin(t*3.4)*2.4})`);
  flagCloth.setAttribute('d',
    `M3 -116 Q42 ${-128+wave} 76 ${-114+wave*1.5} Q42 ${-100+wave} 3 -90 Z`);
  flagStar.setAttribute('transform',`translate(0 ${wave*.8})`);
  sparkData.forEach(d=>{const f=seg(t,d.at,d.at+.75);
    const sc=f>0&&f<1?Math.sin(f*Math.PI):0;
    d.p.setAttribute('transform',`translate(${d.x} ${d.y}) scale(${sc}) rotate(${f*90})`);
    d.p.setAttribute('opacity',sc)});
  /* kocky */
  cubeData.forEach(d=>{
    const p=cubePos(t,d.delay);
    d.g.setAttribute('opacity',p.visible?1:0);
    d.sh.setAttribute('opacity',p.visible?.3*(1-p.air*.55):0);
    const groundY=p.celebrate!==undefined?topStep.topY:
      Math.max(...route.filter(r=>r.x<=p.x+30).map(r=>r.y),0)||baseY;
    d.sh.setAttribute('cx',p.x); d.sh.setAttribute('cy',(p.celebrate!==undefined?topStep.topY:baseY)+3);
    d.sh.setAttribute('rx',19*(1-p.air*.4));
    const stretch=p.air*.14;
    const rot=p.celebrate!==undefined?Math.sin(t*5.2+d.delay*9)*7:(p.air>0?Math.sin(t*9+d.delay*7)*5:0);
    d.g.setAttribute('transform',
      `translate(${p.x} ${p.y}) rotate(${rot}) scale(${1+p.squash-stretch*.5} ${1-p.squash+stretch})`);
    const blink=(t*1.4+d.delay*3)%3.4>3.28?.15:1;
    d.eyeL.setAttribute('r',3.4*blink); d.eyeR.setAttribute('r',3.4*blink);
    const kick=p.air>0?Math.sin(t*16+d.delay*8)*3:0;
    d.footL.setAttribute('cy',1+kick); d.footR.setAttribute('cy',1-kick);
  });
  /* konfety */
  confData.forEach(d=>{const f=seg(t,3.15+d.delay,4.85+d.delay);
    const y=-20+f*560, x=d.x+d.drift*f+Math.sin((t+d.delay*8)*3)*9;
    d.r.setAttribute('transform',`translate(${x} ${y}) rotate(${d.rot+f*420})`);
    d.r.setAttribute('opacity',f>0&&f<1?.95:0)});
  /* titulok */
  titleChars.forEach((s,i)=>{const f=seg(t,3.0+i*.045,3.62+i*.045);
    const y=(1-backOut(f))*-90, sc=.4+.6*backOut(f);
    s.style.opacity=f<=0?0:1;
    s.style.transform=`translateY(${y}px) scale(${sc}) rotate(${(1-f)*(i%2?7:-7)}deg)`});
  const sf=seg(t,3.75,4.25);
  $('sub').style.opacity=sf;
  $('sub').style.transform=`translateY(${(1-easeOut(sf))*16}px)`;
  $('skip').style.opacity=.8*seg(t,4.1,4.6);
  /* prechod do hry */
  const out=seg(t,5.65,6.2);
  const intro=$('intro');
  intro.style.opacity=1-out;
  intro.style.transform=`scale(${1+out*.14})`;
  if(t<6.4)raf=raf=requestAnimationFrame(frame);
}
raf=requestAnimationFrame(frame);

    return () => { window.removeEventListener('resize', fit); cancelAnimationFrame(raf) }
  }, [])
  return (
    <div ref={rootRef} className="sc-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#fff7ed' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
