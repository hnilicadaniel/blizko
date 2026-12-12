import { useEffect } from 'react'

/** Intro Hádaj pesničku (12. 12. 2026) — ružovo-fialový neón, točiaca
 *  sa platňa, lietajúce noty, názov s odrazom. Asi 4,2 s, ťuknutím sa
 *  preskočí, animujú sa len transform a opacity. */
const CSS = `
.ps-intro{position:fixed;inset:0;z-index:90;overflow:hidden;cursor:pointer;
 background:radial-gradient(120% 80% at 50% 30%,#a21caf 0%,#701a75 42%,#2e1065 78%,#170a38 100%)}
.ps-intro .glow{position:absolute;left:50%;top:36%;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;
 background:radial-gradient(circle,rgba(249,168,212,.5),rgba(217,70,239,.22) 48%,transparent 70%);
 animation:ps-glow 4.2s ease-out both}
@keyframes ps-glow{0%{opacity:0;transform:scale(.6)}25%{opacity:1}100%{opacity:1;transform:scale(1.05)}}
.ps-intro .disc-wrap{position:absolute;left:50%;top:16%;width:280px;height:280px;margin-left:-140px;
 animation:ps-drop 1.1s cubic-bezier(.2,1.4,.4,1) both}
@keyframes ps-drop{0%{transform:translateY(-340px) rotate(-40deg);opacity:0}
 60%{opacity:1}100%{transform:translateY(0) rotate(0deg);opacity:1}}
.ps-intro .disc{width:100%;height:100%;border-radius:50%;position:relative;
 background:repeating-radial-gradient(circle,#111 0 3px,#1f2937 3px 5px,#030712 5px 8px);
 box-shadow:0 24px 60px rgba(0,0,0,.55),0 0 0 3px rgba(249,168,212,.35),0 0 44px rgba(217,70,239,.55);
 animation:ps-spin 2.6s linear infinite}
@keyframes ps-spin{to{transform:rotate(360deg)}}
.ps-intro .label{position:absolute;inset:31%;border-radius:50%;
 background:radial-gradient(circle at 38% 34%,#fbcfe8,#ec4899 58%,#be185d);
 display:flex;align-items:center;justify-content:center;color:#fff;font-size:52px;font-weight:900;
 text-shadow:0 3px 0 rgba(131,24,67,.8);box-shadow:inset 0 0 0 4px rgba(255,255,255,.35)}
.ps-intro .note{position:absolute;font-size:44px;opacity:0;animation:ps-note 2.6s ease-out both;
 text-shadow:0 0 18px rgba(249,168,212,.9)}
@keyframes ps-note{0%{opacity:0;transform:translateY(60px) rotate(-14deg) scale(.6)}
 30%{opacity:1}100%{opacity:0;transform:translateY(-150px) rotate(16deg) scale(1.15)}}
.ps-intro .eq{position:absolute;left:50%;top:calc(16% + 310px);transform:translateX(-50%);
 display:flex;gap:7px;align-items:flex-end;height:54px}
.ps-intro .eq span{width:13px;border-radius:6px;background:linear-gradient(180deg,#f9a8d4,#d946ef);
 box-shadow:0 0 16px rgba(217,70,239,.8);animation:ps-eq .7s ease-in-out infinite alternate}
@keyframes ps-eq{from{height:14px}to{height:54px}}
.ps-intro .title{position:absolute;left:0;right:0;top:66%;text-align:center;padding:0 16px}
.ps-intro .title h1{font-size:56px;font-weight:900;line-height:1.08;color:#fdf4ff;margin:0;
 text-shadow:0 4px 0 rgba(112,26,117,.9),0 0 34px rgba(217,70,239,.85),0 12px 30px rgba(0,0,0,.5);
 animation:ps-title .8s cubic-bezier(.2,1.5,.4,1) 1.15s both}
.ps-intro .title h1 .pink{color:#f9a8d4}
@keyframes ps-title{0%{opacity:0;transform:translateY(70px) scale(.6) rotate(-4deg)}
 100%{opacity:1;transform:translateY(0) scale(1) rotate(0deg)}}
.ps-intro .sub{margin-top:14px;font-size:21px;font-weight:800;color:#f5d0fe;
 text-shadow:0 2px 0 rgba(46,16,101,.8);animation:ps-sub .7s ease-out 1.8s both}
@keyframes ps-sub{0%{opacity:0;transform:translateY(24px)}100%{opacity:1;transform:translateY(0)}}
.ps-intro .skip{position:absolute;bottom:30px;left:0;right:0;text-align:center;font-size:14px;
 font-weight:600;color:#f5d0fe;animation:ps-sub .7s ease-out 2.4s both}
@media (prefers-reduced-motion:reduce){.ps-intro *{animation-duration:.01s!important}}
`

const NOTES = [
  { left: '12%', top: '38%', delay: '0.9s', char: '🎵' },
  { left: '80%', top: '34%', delay: '1.2s', char: '🎶' },
  { left: '20%', top: '52%', delay: '1.5s', char: '🎤' },
  { left: '74%', top: '54%', delay: '1.8s', char: '🎵' },
  { left: '46%', top: '8%', delay: '1.05s', char: '✨' },
]

export function PesnickaIntro({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 4200)
    return () => window.clearTimeout(t)
  }, [onDone])
  return (
    <div
      className="ps-intro"
      role="presentation"
      aria-hidden="true"
      onPointerDown={onDone}
    >
      <style>{CSS}</style>
      <div className="glow" />
      <div className="disc-wrap">
        <div className="disc">
          <div className="label">?</div>
        </div>
      </div>
      {NOTES.map((n, i) => (
        <span
          key={i}
          className="note"
          style={{ left: n.left, top: n.top, animationDelay: n.delay }}
        >
          {n.char}
        </span>
      ))}
      <div className="eq" aria-hidden="true">
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <span key={i} style={{ animationDelay: `${i * 0.09}s` }} />
        ))}
      </div>
      <div className="title">
        <h1>
          🎵 Hádaj <span className="pink">pesničku</span>
        </h1>
        <p className="sub">Pol sekundy stačí?</p>
      </div>
      <p className="skip">Ťuknutím preskočiť</p>
    </div>
  )
}
