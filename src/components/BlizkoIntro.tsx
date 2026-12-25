// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro ?BLIZKO! v4 (Daniel schválil video 11. 12. 2026) — portované z preview
 *  intro-animacie-v4, CSS zapuzdrené pod .bl-intro, názov drží 2+ s,
 *  ťuknutím sa preskočí, animujú sa len transform a opacity. */
const CSS = `.bl-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#150826}.bl-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#ede9fe,#ddd6fe);padding:70px 24px;color:#2e1065}.bl-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(46,16,101,.18);margin-bottom:16px;font-weight:800}.bl-intro /* ===== Intro ?BLIZKO! v4 =====
   Filmový vzhľad (lúče,.bl-intro glow,.bl-intro sweep,.bl-intro rázová vlna),.bl-intro ale výkonný:
   - animujú sa LEN transform a opacity (GPU kompozícia)
   - žiadne blur filtre na pohyblivých prvkoch (hĺbku robí veľkosť + priehľadnosť)
   - 28 doodles namiesto 46,.bl-intro 48 konfiet namiesto 70
   - logo má len ružový offset tieň,.bl-intro nie veľký mäkký tieň
   - statické vrstvy (vineta,.bl-intro pozadie) sa neanimujú vôbec */
.intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;contain:strict;
 background:radial-gradient(circle at 50% 40%,#7c3aed 0%,#4c1d95 44%,#2e1065 78%,#150826 115%)}.bl-intro .rays{position:absolute;left:50%;top:42%;width:1100px;height:1100px;margin:-550px 0 0 -550px;pointer-events:none;
 border-radius:50%;will-change:transform,opacity;backface-visibility:hidden;
 background:repeating-conic-gradient(from 0deg,rgba(253,224,71,.13) 0 4deg,transparent 4deg 12deg);
 -webkit-mask-image:radial-gradient(circle,#000 0%,transparent 68%);
 mask-image:radial-gradient(circle,#000 0%,transparent 68%)}.bl-intro .glow{position:absolute;left:50%;top:42%;width:540px;height:540px;margin:-270px 0 0 -270px;border-radius:50%;pointer-events:none;
 will-change:transform,opacity;backface-visibility:hidden;
 background:radial-gradient(circle,rgba(236,72,153,.55),rgba(124,58,237,.25) 48%,transparent 70%)}.bl-intro #bl-world{position:absolute;inset:0;will-change:transform;backface-visibility:hidden}.bl-intro .doodle{position:absolute;left:0;top:0;pointer-events:none;backface-visibility:hidden}.bl-intro .doodle svg{display:block;overflow:visible}.bl-intro .ring{position:absolute;left:50%;top:42%;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;
 border:4px solid rgba(253,224,71,.9);pointer-events:none;will-change:transform,opacity;opacity:0}.bl-intro .ring.pink{border-color:rgba(236,72,153,.85);border-width:4px}.bl-intro #bl-confetti{position:absolute;inset:0;pointer-events:none;z-index:1}.bl-intro #bl-confetti span{position:absolute;left:0;top:0;backface-visibility:hidden}.bl-intro .logo-wrap{position:absolute;left:0;right:0;top:320px;text-align:center;will-change:transform,opacity;backface-visibility:hidden}.bl-intro .logo{font-size:60px;font-weight:900;letter-spacing:1px;line-height:1;white-space:nowrap;
 text-shadow:5px 6px 0 #ec4899}.bl-intro .logo .q{color:#facc15}.bl-intro .logo .word{color:#fff}.bl-intro .logo .bang{color:#ec4899}.bl-intro .sub{position:absolute;left:0;right:0;top:414px;text-align:center;font-size:21px;font-weight:800;color:#ede9fe;
 opacity:0;will-change:transform,opacity}.bl-intro .sub .dot{color:#facc15}.bl-intro .sweep{position:absolute;top:-25%;bottom:-25%;width:36%;left:0;pointer-events:none;will-change:transform,opacity;opacity:0;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.35),transparent)}.bl-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 44%,transparent 50%,rgba(10,4,30,.5) 100%);pointer-events:none;z-index:1}.bl-intro .fadeblack{position:absolute;inset:0;background:#0b0618;pointer-events:none;will-change:opacity}.bl-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#fff;opacity:0}@media (prefers-reduced-motion:reduce){}`
const HTML = `<div class="stage">
  <div class="fake-game"><div class="card">Hra beží…</div><div class="card">Pri stole (4 hráči)</div><div class="card">Tvoja tajná misia</div></div>
  <div class="intro" id="bl-intro">
    <div class="rays" id="bl-rays"></div>
    <div class="glow" id="bl-glow"></div>
    <div id="bl-world"></div>
    <div class="ring" id="bl-ring1"></div>
    <div class="ring pink" id="bl-ring2"></div>
    <div id="bl-confetti"></div>
    <div class="logo-wrap" id="bl-logoWrap"><div class="logo"><span class="q">?</span><span class="word">BLIZKO</span><span class="bang">!</span></div></div>
    <p class="sub" id="bl-sub">Tajné misie začínajú<span class="dot">…</span></p>
    <div class="sweep" id="bl-sweep"></div>
    <div class="vignette"></div>
    <div class="fadeblack" id="bl-fadeblack"></div>
    <p class="skip" id="bl-skip">Ťukni pre preskočenie</p>
  </div>
</div>`

export function BlizkoIntro({ onDone }: { onDone: () => void }) {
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
// ===== Doodles: farebné kresbičky, žiadna postava, žiadny avatar =====
const COLORS=['#facc15','#ec4899','#22d3ee','#4ade80','#fb923c','#f472b6','#a78bfa','#fde68a'];
const SHAPES=[
 c=>`<path d="M30 2 L37 22 L58 23 L41 36 L47 57 L30 44 L13 57 L19 36 L2 23 L23 22 Z" fill="${c}"/>`, // hviezda
 c=>`<path d="M30 54 C6 36 2 20 12 10 C20 2 30 8 30 16 C30 8 40 2 48 10 C58 20 54 36 30 54Z" fill="${c}"/>`, // srdce
 c=>`<path d="M34 2 L12 34 L27 34 L22 58 L48 24 L32 24 Z" fill="${c}"/>`, // blesk
 c=>`<path d="M6 30 q8-18 16 0 q8 18 16 0 q8-18 16 0" fill="none" stroke="${c}" stroke-width="7" stroke-linecap="round"/>`, // vlnovka
 c=>`<circle cx="30" cy="30" r="17" fill="none" stroke="${c}" stroke-width="9"/>`, // kruh
 c=>`<path d="M30 30 m-4 0 a4 4 0 1 1 8 0 a9 9 0 1 1 -18 0 a15 15 0 1 1 30 0 a22 22 0 1 1 -44 0" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round"/>`, // špirála
 c=>`<text x="30" y="50" font-size="56" font-weight="900" text-anchor="middle" fill="${c}" font-family="system-ui">?</text>`,
 c=>`<text x="30" y="50" font-size="56" font-weight="900" text-anchor="middle" fill="${c}" font-family="system-ui">!</text>`,
 c=>`<path d="M30 4 C44 18 52 30 52 40 a22 18 0 1 1 -44 0 C8 30 16 18 30 4Z" fill="${c}"/>`, // kvapka
 c=>`<rect x="12" y="12" width="36" height="36" rx="9" fill="${c}" transform="rotate(18 30 30)"/>`, // štvorec
];
const CX=195, CY=355; // stred scény / pristátia loga
const world=root.querySelector('#bl-world');
const doodles=[];
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
// 28 doodles v 3 vrstvách. Hĺbku robí veľkosť + priehľadnosť, NIE blur filter.
for(let i=0;i<28;i++){
  const layer=i%3; // 0 ďaleko, 1 stred, 2 blízko kamere
  const el=document.createElement('div');el.className='doodle';
  const size=[30,54,92][layer]*(0.8+rnd()*0.5);
  el.innerHTML=`<svg width="${size}" height="${size}" viewBox="0 0 60 60">${SHAPES[i%SHAPES.length](COLORS[i%COLORS.length])}</svg>`;
  world.appendChild(el);
  let x,y,tries=0;
  do{ x=14+rnd()*362; y=46+rnd()*736; tries++; }
  while(tries<16 && Math.abs(x-CX)<112 && Math.abs(y-CY)<88); // mimo miesta loga
  doodles.push({el,x,y,size,layer,phase:rnd()*6.28,spin:(rnd()-0.5)*56,baseRot:(rnd()-0.5)*36,
    drift:0.55+rnd()*0.8,popDelay:0.15+layer*0.14+rnd()*0.35});
}
// konfety po pristátí loga
const conf=root.querySelector('#bl-confetti');const pieces=[];
for(let i=0;i<48;i++){
  const s=document.createElement('span');
  const w=6+rnd()*7,h=9+rnd()*9;
  s.style.cssText=`left:${CX}px;top:${CY}px;width:${w}px;height:${h}px;background:${COLORS[i%COLORS.length]};border-radius:${i%3?'2px':'50%'};opacity:0`;
  conf.appendChild(s);
  const ang=rnd()*6.28,vel=150+rnd()*300;
  pieces.push({el:s,vx:Math.cos(ang)*vel,vy:Math.sin(ang)*vel-200,rot:rnd()*540,delay:rnd()*0.12});
}
const $=id=>root.querySelector('#bl-'+id);
const logo=$('logoWrap'),sub=$('sub'),rays=$('rays'),glow=$('glow'),
      ring1=$('ring1'),ring2=$('ring2'),sweep=$('sweep'),fadeblack=$('fadeblack'),skip=$('skip'),intro=$('intro');
const clamp=v=>Math.max(0,Math.min(1,v));
const easeOut=v=>1-Math.pow(1-v,3),easeIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const backOut=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
const lerp=(a,b,v)=>a+(b-a)*v;

// ===== Časová os (6,7 s) =====
// 0,00–0,45  fade z čiernej, lúče a glow sa rozsvietia
// 0,15–1,60  doodles naskakujú po vrstvách, kamera sa pomaly približuje (parallax)
// 1,45–1,75  nádych: doodles sa stiahnu k stredu, glow zosilnie (anticipation)
// 1,75–2,70  logo vyletí spoza doodles, doodles rozletia von, rázová vlna
// 2,55       pristátie loga + konfety
// 3,05       podtitulok, 3,45 svetelný sweep cez scénu
// 2,70–5,90  logo drží čitateľné (3,2 s), jemné vznášanie, doodles plávajú
// 5,90–6,70  outro: priblíženie + fade do hry
function renderAt(t){
  // fade z čiernej
  fadeblack.style.opacity=1-easeOut(clamp(t/0.45));
  // lúče: pomalá rotácia, rozsvietenie, pri výbuchu zosilnenie
  const burstGlow=easeOut(clamp((t-1.75)/0.5));
  rays.style.opacity=clamp(t/0.9)*(0.75+0.25*burstGlow);
  rays.style.transform=`rotate(${-6+t*2.2}deg) scale(${lerp(0.92,1.05,easeIO(clamp(t/2.6)))})`;
  // glow: nádych pred výbuchom, pulz pri pristátí
  const breathe=1+Math.sin(clamp((t-1.45)/0.3)*Math.PI)*0.18;
  const pulse=t>2.55?Math.exp(-(t-2.55)*2.2)*0.35:0;
  glow.style.opacity=clamp(t/0.8)*0.85;
  glow.style.transform=`scale(${(lerp(0.55,1,easeIO(clamp(t/2.2)))*breathe)+pulse})`;
  // kamera: priblíženie cez doodles, potom jemný drift, na konci outro zoom
  const cam=easeIO(clamp(t/2.6));
  const outro=easeIO(clamp((t-5.9)/0.8));
  const camScale=lerp(0.94,1.16,cam)+(t>2.6&&t<5.9?Math.sin((t-2.6)*0.6)*0.01:0)+outro*0.22;
  world.style.transform=`scale3d(${camScale},${camScale},1)`;
  // nádych (stiahnutie) a rozlet doodles
  const inhale=Math.sin(clamp((t-1.45)/0.3)*Math.PI);           // 0→1→0
  const burst=easeOut(clamp((t-1.75)/0.9));
  for(const d of doodles){
    const par=[0.5,0.9,1.5][d.layer];
    const fx=Math.sin(t*d.drift+d.phase)*9*par;
    const fy=Math.cos(t*d.drift*0.85+d.phase)*12*par;
    const dx=d.x-CX,dy=d.y-CY,len=Math.hypot(dx,dy)||1;
    const settle=1-0.55*easeIO(clamp((t-2.7)/1.1)); // po rozlete sa časť doodles vráti do záberu
    const push=burst*settle*(55+d.layer*75)-inhale*26;
    const px=d.x+fx+(dx/len)*push, py=d.y+fy+(dy/len)*push;
    const rot=d.baseRot+Math.sin(t*0.7+d.phase)*9+burst*d.spin;
    const appear=backOut(clamp((t-d.popDelay)/0.55));
    const sc=Math.max(0.001,appear)*(1+burst*0.22*d.layer);
    d.el.style.opacity=clamp((t-d.popDelay)/0.3)*[0.55,0.9,1][d.layer];
    d.el.style.transform=`translate3d(${px-d.size/2}px,${py-d.size/2}px,0) rotate(${rot}deg) scale(${sc})`;
  }
  // rázové vlny pri pristátí
  for(const [ring,delay] of [[ring1,2.5],[ring2,2.62]]){
    const rv=clamp((t-delay)/0.85);
    ring.style.opacity=rv>0?(1-rv)*0.55:0;
    ring.style.transform=`scale(${lerp(0.4,3.4,easeOut(rv))})`;
  }
  // logo: spoza doodles vyletí 1,75 s, pristane s odrazom ~2,7 s
  if(t<1.75){logo.style.opacity=0;logo.style.transform='scale(.16)';}
  else{
    const v=clamp((t-1.75)/0.95);
    const s=lerp(0.16,1,backOut(v));
    const stretch=1+Math.sin(v*Math.PI)*0.15;                    // rýchlostné natiahnutie
    const bob=t>2.8?Math.sin((t-2.8)*2.0)*4:0;                  // jemné vznášanie pri držaní
    logo.style.opacity=clamp(v*3.5);
    logo.style.transform=`translate3d(0,${bob-outro*26}px,0) scale(${s*stretch*(1+outro*0.12)},${s/Math.sqrt(stretch)*(1+outro*0.12)}) rotate(${lerp(-5,0,easeOut(v))}deg)`;
  }
  // podtitulok
  const sv=easeOut(clamp((t-3.05)/0.55));
  sub.style.opacity=sv*(1-outro);
  sub.style.transform=`translate3d(0,${lerp(22,0,sv)-outro*18}px,0)`;
  // svetelný sweep
  const sw=clamp((t-3.45)/1.5);
  sweep.style.opacity=sw>0&&sw<1?Math.sin(sw*Math.PI)*0.55:0;
  sweep.style.transform=`translate3d(${lerp(-160,560,easeIO(sw))}px,0,0) skewX(-14deg)`;
  // konfety od pristátia 2,55 s
  for(const p of pieces){
    const ct=t-2.55-p.delay;
    if(ct<0||ct>2.6){if(p.el.style.opacity!=='0')p.el.style.opacity=0;continue;}
    const x=p.vx*ct, y=p.vy*ct+340*ct*ct;
    p.el.style.opacity=clamp(1.7-ct*0.8);
    p.el.style.transform=`translate3d(${x}px,${y}px,0) rotate(${p.rot*ct}deg) scaleY(${Math.cos(ct*7+p.rot)})`;
  }
  // skip hint + outro fade celej scény
  skip.style.opacity=easeOut(clamp((t-4.6)/0.6))*0.75*(1-outro);
  intro.style.opacity=1-outro;
}
const t0=performance.now();
let manual=false; // true = čas riadi nahrávanie videa (snímok po snímku)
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
    <div ref={rootRef} className="bl-intro" role="presentation" aria-hidden="true" onPointerDown={onDone}
      style={{ position: 'fixed', inset: 0, zIndex: 90, overflow: 'hidden', cursor: 'pointer', background: '#1e1b4b' }}>
      <style>{CSS}</style>
      <div className="intro-scale" style={{ position: 'absolute', left: '50%', top: '50%', width: 390, height: 844 }}>
        <div dangerouslySetInnerHTML={{ __html: HTML }} />
      </div>
    </div>
  )
}
