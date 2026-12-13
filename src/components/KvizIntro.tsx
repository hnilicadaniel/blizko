import { useEffect, useRef, useState } from 'react'
import { clearMediaSession, soundEnabled } from '../lib/sounds'

/** Intro Krčmový kvíz realistické v2 (Daniel schválil video 13. 12. 2026)
 *  — skutočná sova s okrúhlymi okuliarmi pri zelenej školskej tabuli
 *  s rovnicami v teplej krčme, názov hry čitateľný 2+ sekundy celý
 *  bez orezania (object-fit: contain, rozmazané pozadie z videa
 *  vyplní celú obrazovku).
 *  Video má vlastnú originálnu zvukovú stopu a je v public/ ako
 *  base64 text (snapshot push na GitHub berie len UTF-8 súbory),
 *  sťahuje sa až pri otvorení hry z domovskej obrazovky.
 *  Ťuknutím sa preskočí. */
const CSS = `
.kvz-intro{position:fixed;inset:0;z-index:90;overflow:hidden;cursor:pointer;
 background:linear-gradient(180deg,#451a03 0%,#2b1202 45%,#1c0a00 100%)}
.kvz-intro video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
.kvz-intro .bgvid{object-fit:cover;filter:blur(28px) brightness(.75) saturate(1.2);transform:scale(1.15)}
.kvz-intro .kvz-logo-wrap{position:absolute;left:0;right:0;bottom:0;height:48%;
 display:flex;align-items:flex-end;justify-content:center;padding-bottom:44px;box-sizing:border-box;
 background:linear-gradient(180deg,transparent 0%,rgba(28,10,0,.88) 34%,#1c0a00 62%);
 opacity:0;pointer-events:none;animation:kvz-logo-in .8s ease 4.6s forwards}
.kvz-intro .kvz-logo{width:min(94vw,560px);height:auto;
 filter:drop-shadow(0 14px 30px rgba(0,0,0,.65))}
@keyframes kvz-logo-in{from{opacity:0;transform:translateY(24px)}
 to{opacity:1;transform:translateY(0)}}
.kvz-intro .skip{position:absolute;bottom:26px;left:0;right:0;text-align:center;font-size:14px;
 font-weight:600;color:rgba(255,255,255,.85);text-shadow:0 1px 6px rgba(0,0,0,.6)}
.kvz-intro .loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
 background:radial-gradient(120% 80% at 50% 30%,#b45309 0%,#2b1202 45%,#1c0a00 100%)}
`

let introUrlPromise: Promise<string> | null = null
function loadIntroUrl() {
  if (!introUrlPromise) {
    introUrlPromise = fetch('/intro-krcmovy-kviz-real.b64.txt')
      .then((r) => {
        if (!r.ok) throw new Error('intro')
        return r.text()
      })
      .then((t) => {
        const bin = atob(t.replace(/\s/g, ''))
        const bytes = new Uint8Array(bin.length)
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
        return URL.createObjectURL(new Blob([bytes], { type: 'video/mp4' }))
      })
    introUrlPromise.catch(() => {
      introUrlPromise = null
    })
  }
  return introUrlPromise
}

export function KvizIntro({ onDone }: { onDone: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const doneRef = useRef(false)
  const finish = () => {
    if (doneRef.current) return
    doneRef.current = true
    onDone()
  }

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finish()
      return
    }
    let alive = true
    fetch('/logo/krcmovy-kviz.b64.txt')
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error('logo'))))
      .then((t) => { if (alive) setLogoUrl(`data:image/webp;base64,${t.replace(/\s/g, '')}`) })
      .catch(() => {})
    loadIntroUrl()
      .then((u) => {
        if (alive) setUrl(u)
      })
      .catch(() => finish())
    // Poistka: keby sťahovanie/video zlyhalo, hra pokračuje sama.
    const timer = window.setTimeout(finish, 14000)
    return () => {
      alive = false
      window.clearTimeout(timer)
      const video = videoRef.current
      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }
      clearMediaSession()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!url) return
    const video = videoRef.current
    if (!video) return
    // Originálny zvuk videa rešpektuje vypnutie zvukov v profile;
    // keby prehliadač prehrávanie so zvukom odmietol, video beží
    // aspoň potichu.
    video.muted = !soundEnabled()
    video.play().catch(() => {
      video.muted = true
      video.play().catch(() => finish())
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url])

  return (
    <div
      className="kvz-intro"
      role="presentation"
      aria-hidden="true"
      onPointerDown={finish}
    >
      <style>{CSS}</style>
      {url ? (
        <>
        <video className="bgvid" src={url} playsInline muted autoPlay preload="auto" aria-hidden="true" />
        <video
          ref={videoRef}
          src={url}
          playsInline
          preload="auto"
          onEnded={finish}
          onError={finish}
        />
        </>
      ) : (
        <div className="loading" />
      )}
      {logoUrl && <div className="kvz-logo-wrap"><img className="kvz-logo" src={logoUrl} alt="" aria-hidden="true" draggable={false} /></div>}
      <p className="skip">Ťuknutím preskočiť</p>
    </div>
  )
}
