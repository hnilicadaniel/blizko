// @ts-nocheck
import { useEffect, useRef } from 'react'

/** Intro v3 (Daniel schválil video 11. 12. 2026) — portované z preview,
 *  CSS zapuzdrené pod .bl-intro, názov drží 2+ s, ťuknutím sa preskočí. */
const CSS = `.bl-intro .stage{position:relative;width:390px;height:844px;margin:0 auto;overflow:hidden;background:#1e1b4b}.bl-intro .fake-game{position:absolute;inset:0;background:linear-gradient(180deg,#ede9fe,#ddd6fe);padding:70px 24px;color:#2e1065}.bl-intro .fake-game .card{background:#fff;border-radius:24px;padding:22px;box-shadow:0 14px 30px rgba(46,16,101,.18);margin-bottom:16px;font-weight:800}.bl-intro .intro{position:absolute;inset:0;overflow:hidden;cursor:pointer;
 background:radial-gradient(circle at 50% 38%,#7c3aed 0%,#4c1d95 42%,#2e1065 78%,#150826 115%);
 animation:bl-introOut .6s ease-in-out 6.05s both}@keyframes bl-introOut{to{opacity:0;transform:scale(1.16);visibility:hidden}}.bl-intro .rays{position:absolute;inset:-30%;pointer-events:none;
 background:repeating-conic-gradient(from 190deg at 50% 42%,rgba(253,224,71,.16) 0 5deg,transparent 5deg 13deg);
 animation:bl-rays 6.7s ease-in-out both}@keyframes bl-rays{0%{opacity:0;transform:rotate(-4deg) scale(.9)}30%{opacity:1}70%{opacity:.85}100%{opacity:.6;transform:rotate(3deg) scale(1.12)}}.bl-intro .glow{position:absolute;left:50%;top:40%;width:520px;height:520px;margin:-260px 0 0 -260px;border-radius:50%;pointer-events:none;
 background:radial-gradient(circle,rgba(236,72,153,.5),rgba(124,58,237,.22) 48%,transparent 70%);
 animation:bl-glow 6.7s ease-in-out both}@keyframes bl-glow{0%{opacity:0;transform:scale(.5)}35%{opacity:.7}55%{opacity:1;transform:scale(1.08)}100%{opacity:.85;transform:scale(1)}}.bl-intro #bl-world{position:absolute;inset:0;will-change:transform}.bl-intro .doodle{position:absolute;left:0;top:0;will-change:transform,opacity;pointer-events:none}.bl-intro .doodle svg{display:block;overflow:visible}.bl-intro #bl-confetti{position:absolute;inset:0;pointer-events:none}.bl-intro #bl-confetti span{position:absolute;left:0;top:0;will-change:transform,opacity}.bl-intro .logo-wrap{position:absolute;left:0;right:0;top:330px;text-align:center;will-change:transform,opacity}.bl-intro .logo{font-size:72px;font-weight:900;letter-spacing:1px;line-height:1;white-space:nowrap;
 text-shadow:5px 6px 0 #ec4899,0 18px 34px rgba(0,0,0,.45)}.bl-intro .logo .q{color:#facc15}.bl-intro .logo .word{color:#fff}.bl-intro .logo .bang{color:#ec4899}.bl-intro .sub{position:absolute;left:0;right:0;top:430px;text-align:center;font-size:21px;font-weight:800;color:#ede9fe;
 text-shadow:0 3px 12px rgba(0,0,0,.5);opacity:0}.bl-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;font-weight:600;color:#fff;opacity:0;animation:bl-fadeIn .6s ease 5.4s both}@keyframes bl-fadeIn{to{opacity:.8}}.bl-intro .sweep{position:absolute;top:-20%;bottom:-20%;width:34%;left:-45%;pointer-events:none;will-change:transform;
 background:linear-gradient(100deg,transparent,rgba(255,255,255,.4),transparent);
 animation:bl-sweep 1.6s cubic-bezier(.4,0,.2,1) 2.7s both}@keyframes bl-sweep{from{transform:translateX(0) skewX(-14deg)}to{transform:translateX(480%) skewX(-14deg)}}.bl-intro .vignette{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 44%,transparent 48%,rgba(10,4,30,.55) 100%);pointer-events:none}@media (prefers-reduced-motion:reduce){}
`
const HTML = `<div class="stage">
  <div class="fake-game"><div class="card">Hra beží…</div><div class="card">Pri stole (4 hráči)</div><div class="card">Tvoja tajná misia</div></div>
  <div class="intro" id="bl-intro">
    <div class="rays"></div>
    <div class="glow"></div>
    <div id="bl-world"></div>
    <div id="bl-confetti"></div>
    <div class="logo-wrap" id="bl-logoWrap"><div class="logo"><span class="q">?</span><span class="word">BLIZKO</span><span class="bang">!</span></div></div>
    <p class="sub" id="bl-sub">Tajné misie začínajú…</p>
    <div class="sweep"></div><div class="vignette"></div>
    <p class="skip">Ťukni pre preskočenie</p>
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

// ===== Doodles: farebné kresbičky, žiadna postava =====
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
const world=root.querySelector('#' + 'bl-world');
const doodles=[];
// pevné rozloženie (deterministické), vrstvy: 0 ďaleko, 1 stred, 2 blízko kamere
let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
for(let i=0;i<46;i++){
  const layer=i%3;
  const el=document.createElement('div');el.className='doodle';
  const size=[34,58,96][layer]*(0.75+rnd()*0.6);
  const color=COLORS[i%COLORS.length];
  el.innerHTML=`<svg width="${size}" height="${size}" viewBox="0 0 60 60">${SHAPES[i%SHAPES.length](color)}</svg>`;
  // hĺbka ostrosti je statická (nastaví sa raz), počas animácie sa filter nemení,
  // inak by prehliadač každý snímok prekresľoval všetkých 46 doodles
  const blur=[1.1,0,3.2][layer];
  if(blur)el.style.filter=`blur(${blur}px)`;
  world.appendChild(el);
  // pozície mimo presného stredu, kde pristane logo
  let x,y,tries=0;
  do{ x=10+rnd()*370; y=40+rnd()*740; tries++; }
  while(tries<12 && Math.abs(x-195)<105 && Math.abs(y-365)<80);
  doodles.push({el,x,y,size,layer,phase:rnd()*6.28,spin:(rnd()-0.5)*50,baseRot:(rnd()-0.5)*36,
    drift:0.6+rnd()*0.9});
}
// konfety po pristátí loga
const conf=root.querySelector('#' + 'bl-confetti');const pieces=[];
for(let i=0;i<70;i++){
  const s=document.createElement('span');
  const w=6+rnd()*7,h=9+rnd()*9;
  s.style.cssText=`left:195px;top:365px;width:${w}px;height:${h}px;background:${COLORS[i%COLORS.length]};border-radius:${i%3?'2px':'50%'}`;
  conf.appendChild(s);
  const ang=rnd()*6.28,vel=150+rnd()*300;
  pieces.push({el:s,vx:Math.cos(ang)*vel,vy:Math.sin(ang)*vel-190,rot:rnd()*540,delay:rnd()*0.12});
}
const logo=root.querySelector('#' + 'bl-logoWrap'),sub=root.querySelector('#' + 'bl-sub');
const clamp=v=>Math.max(0,Math.min(1,v));
const easeOut=v=>1-Math.pow(1-v,3),easeIO=v=>v<.5?4*v*v*v:1-Math.pow(-2*v+2,3)/2;
const backOut=v=>{const c=1.9;return 1+(c+1)*Math.pow(v-1,3)+c*Math.pow(v-1,2)};
const lerp=(a,b,v)=>a+(b-a)*v;
const t0=performance.now();
let manual=false; // true = čas riadi nahrávanie videa (snímok po snímku)
function renderAt(t){
  // kamera: priblíženie cez doodles 0–2.2 s, potom jemný posun
  const cam=easeIO(clamp(t/2.3));
  const camScale=lerp(0.92,1.22,cam)+ (t>2.3?Math.sin((t-2.3)*0.7)*0.012:0);
  world.style.transform=`scale3d(${camScale},${camScale},1)`;
  // rozlet doodles pri vyletení loga (od 1.55 s)
  const burst=easeOut(clamp((t-1.55)/0.85));
  for(const d of doodles){
    const par=[0.55,0.9,1.45][d.layer];               // parallax podľa vrstvy
    const fx=Math.sin(t*d.drift+d.phase)*10*par;
    const fy=Math.cos(t*d.drift*0.85+d.phase)*13*par;
    const dx=d.x-195,dy=d.y-365,len=Math.hypot(dx,dy)||1;
    const push=burst*(85+d.layer*115);
    const px=d.x+fx+(dx/len)*push, py=d.y+fy+(dy/len)*push;
    const rot=d.baseRot+Math.sin(t*0.7+d.phase)*9+burst*d.spin;
    const appear=easeOut(clamp((t-d.layer*0.12)/0.7));
    const sc=appear*(1+burst*0.25*d.layer);
    d.el.style.opacity=appear*(d.layer===0?0.75:1);
    d.el.style.transform=`translate3d(${px-d.size/2}px,${py-d.size/2}px,0) rotate(${rot}deg) scale(${sc})`;
  }
  // logo: spoza doodles (malé) vyletí 1.55 s, pristane s odrazom ~2.5 s
  // bez blur filtra (ten sekal) — rýchlosť ukazuje natiahnutie a priehľadnosť
  if(t<1.55){logo.style.opacity=0;logo.style.transform='scale(.18)';}
  else{
    const v=clamp((t-1.55)/0.95);
    const s=lerp(0.18,1,backOut(v));
    const stretch=1+Math.sin(v*Math.PI)*0.16;          // motion stretch
    const bob=t>2.6?Math.sin((t-2.6)*2.1)*4:0;
    logo.style.opacity=clamp(v*3);
    logo.style.transform=`translate3d(0,${bob}px,0) scale(${s*stretch},${s/Math.sqrt(stretch)}) rotate(${lerp(-5,0,easeOut(v))}deg)`;
  }
  // podtitulok
  const sv=easeOut(clamp((t-2.95)/0.55));
  sub.style.opacity=sv;sub.style.transform=`translate3d(0,${lerp(22,0,sv)}px,0)`;
  // konfety od pristátia 2.45 s
  for(const p of pieces){
    const ct=t-2.45-p.delay;
    if(ct<0){p.el.style.opacity=0;continue;}
    const x=p.vx*ct, y=p.vy*ct+340*ct*ct;
    p.el.style.opacity=clamp(1.6-ct*0.75);
    p.el.style.transform=`translate3d(${x}px,${y}px,0) rotate(${p.rot*ct}deg) scaleY(${Math.cos(ct*7+p.rot)})`;
  }
}
function frame(now){
  if(manual)return;
  const t=(now-t0)/1000;
  renderAt(t);
  if(t<7.0)raf=requestAnimationFrame(frame);
}
raf=requestAnimationFrame(frame);
// nahrávanie videa: nastaví presný čas animácie (aj CSS animácií) pre jeden snímok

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
