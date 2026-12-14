import { useEffect, useRef, useState } from 'react'
import { clearMediaSession, soundEnabled } from '../lib/sounds'

/** Intro Slovné schody realistické v2 (Daniel schválil video
 *  13. 12. 2026, bez vzdychu na začiatku) — skutočná veverička
 *  skáče po farebných písmenkových kockách v krčmovej scéne,
 *  názov hry čitateľný 2+ sekundy celý bez orezania
 *  (object-fit: contain, rozmazané pozadie z videa vyplní
 *  celú obrazovku).
 *  Video má vlastnú originálnu zvukovú stopu a je v public/ ako
 *  base64 text (snapshot push na GitHub berie len UTF-8 súbory),
 *  sťahuje sa až pri otvorení hry z domovskej obrazovky.
 *  Ťuknutím sa preskočí. */
const CSS = `
.ss-intro{position:fixed;inset:0;z-index:90;overflow:hidden;cursor:pointer;
 background:linear-gradient(180deg,#fb923c 0%,#ea580c 45%,#431407 100%)}
.ss-intro video{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;display:block}
.ss-intro .bgvid{object-fit:cover;filter:blur(28px) brightness(.75) saturate(1.2);transform:scale(1.15)}
@media (min-width:900px){.ss-intro video{object-fit:contain}.ss-intro video:not(.bgvid){left:50%;width:min(56.25vh,100vw);transform:translateX(-50%);z-index:2;box-shadow:0 0 90px rgba(0,0,0,.55)}.ss-intro .bgvid{object-fit:cover;filter:blur(70px) brightness(.42) saturate(1.35);transform:scale(1.35)}.ss-intro::after{content:"";position:absolute;inset:0;background:radial-gradient(90% 90% at 50% 45%,transparent 42%,rgba(0,0,0,.5) 100%);pointer-events:none;z-index:1}.ss-intro .skip{z-index:3}}
.ss-intro .skip{position:absolute;bottom:26px;left:0;right:0;text-align:center;font-size:14px;
 font-weight:600;color:rgba(255,255,255,.85);text-shadow:0 1px 6px rgba(0,0,0,.6)}
.ss-intro .loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;
 font-size:64px;background:radial-gradient(120% 80% at 50% 30%,#fdba74 0%,#ea580c 45%,#2a1005 100%)}
`

let introUrlPromise: Promise<string> | null = null
function loadIntroUrl() {
  if (!introUrlPromise) {
    introUrlPromise = fetch('/intro-slovne-schody-real.b64.txt')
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

export function SchodyIntro({ onDone }: { onDone: () => void }) {
  const [url, setUrl] = useState<string | null>(null)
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
      className="ss-intro"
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
      <p className="skip">Ťuknutím preskočiť</p>
    </div>
  )
}
