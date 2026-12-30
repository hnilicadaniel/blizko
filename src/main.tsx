import { Component, StrictMode, useEffect, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'
import { callGameApi, getSiteStatus } from './lib/game'

/**
 * Režim údržby — riadi ho server (admin akcia z Windows programu,
 * 28. 12. 2026): klient sa pri štarte opýta getSiteStatus. Kým stav
 * nevie, ukáže len logo (žiadny záblesk hry); zlyhané načítanie
 * stavu ale údržbu nezapína (pozri Root). Vstup
 * počas údržby je len s PIN-om overovaným serverom; server počas
 * údržby odmietne aj herné akcie bez tokenu z brány.
 */
const MAINTENANCE_TOKEN_KEY = 'blizko-maintenance-token'

function MaintenanceGate({ children }: { children: ReactNode }) {
  const [unlocked, setUnlocked] = useState(() => {
    try {
      const token = sessionStorage.getItem(MAINTENANCE_TOKEN_KEY)
      const expiresAt = Number(token?.split('.')[0] ?? 0)
      return Boolean(token) && expiresAt > Date.now()
    } catch {
      return false
    }
  })
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  if (unlocked) return <>{children}</>

  async function submit() {
    if (busy || !pin.trim()) return
    setBusy(true)
    setError('')
    try {
      const result = (await callGameApi('maintenanceVerifyPin', [pin.trim()])) as {
        token?: string
      }
      if (!result?.token) throw new Error('Nesprávny PIN.')
      try {
        sessionStorage.setItem(MAINTENANCE_TOKEN_KEY, result.token)
      } catch {
        /* token platí len pre túto obrazovku */
      }
      setUnlocked(true)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Nesprávny PIN.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="app"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: 24,
        textAlign: 'center',
      }}
    >
      <h1
        style={{
          margin: 0,
          fontSize: 56,
          fontWeight: 900,
          letterSpacing: 1,
          color: '#fff',
          textShadow: '3px 3px 0 #ec4899',
        }}
      >
        <span style={{ color: '#facc15' }}>?</span>BLIZKO
        <span style={{ color: '#ec4899' }}>!</span>
      </h1>
      <p style={{ marginTop: 20, fontSize: 24, fontWeight: 800, color: '#fff' }}>
        Prebieha údržba
      </p>
      <p style={{ marginTop: 8, fontSize: 18, lineHeight: 1.5, color: '#fff', maxWidth: 420 }}>
        Práve makáme na vylepšeniach, o chvíľu sme späť 🍺
      </p>
      <form
        style={{ marginTop: 28, display: 'flex', flexDirection: 'column', gap: 12, width: 'min(320px, 100%)' }}
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <input
          type="password"
          inputMode="numeric"
          autoComplete="off"
          aria-label="PIN pre vstup"
          placeholder="PIN pre vstup"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
          style={{
            padding: '14px 16px',
            fontSize: 20,
            textAlign: 'center',
            letterSpacing: 4,
            borderRadius: 14,
            border: '2px solid rgba(255,255,255,0.5)',
            background: 'rgba(0,0,0,0.35)',
            color: '#fff',
          }}
        />
        {error && <p style={{ margin: 0, color: '#fda4af', fontWeight: 700 }}>{error}</p>}
        <button type="submit" className="btn primary big" disabled={busy || !pin.trim()}>
          {busy ? 'Overujem…' : 'Vstúpiť'}
        </button>
      </form>
    </div>
  )
}

/**
 * Zotavenie zo zaseknutej starej verzie (16. 12. 2026): po nasadení
 * novej verzie môže prehliadač držať starý index/chunk, ktorý už na
 * serveri neexistuje — lazy časť appky (Súboj mozgov) potom padne a
 * obyčajný reload keš nevyčistí. Preto: vyčisti keše service workera
 * a načítaj stránku nanovo s obídením HTTP keše. Guard v sessionStorage
 * bráni slučke, keď by chyba pretrvávala aj po zotavení.
 */
const RECOVERY_KEY = 'blizko-recovery-at'
async function hardRecover(): Promise<void> {
  try {
    sessionStorage.setItem(RECOVERY_KEY, String(Date.now()))
  } catch {
    /* ignore */
  }
  try {
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
    }
  } catch {
    /* ignore */
  }
  const url = new URL(window.location.href)
  url.searchParams.set('obnova', String(Date.now()))
  window.location.replace(url.toString())
}

function isChunkError(error: unknown): boolean {
  const msg = error instanceof Error ? `${error.name} ${error.message}` : String(error)
  return /chunk|dynamically imported|failed to fetch|loading css|importing a module/i.test(msg)
}

function recoveryRecentlyTried(): boolean {
  try {
    const at = Number(sessionStorage.getItem(RECOVERY_KEY) ?? 0)
    return at > 0 && Date.now() - at < 60_000
  } catch {
    return false
  }
}

// Vite hlási zlyhané načítanie lazy chunku aj ako udalosť — zotav sa
// automaticky, hráč nemusí nič klikať.
window.addEventListener('vite:preloadError', (event) => {
  if (recoveryRecentlyTried()) return
  event.preventDefault()
  void hardRecover()
})

interface BoundaryState {
  failed: boolean
}

class ErrorBoundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = { failed: false }

  static getDerivedStateFromError(): BoundaryState {
    return { failed: true }
  }

  componentDidCatch(error: unknown): void {
    console.error('?BLIZKO! sa nepodarilo zobraziť:', error)
    // Stará kešovaná verzia ťahá zmazaný chunk — zotav sa sama.
    if (isChunkError(error) && !recoveryRecentlyTried()) void hardRecover()
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <div className="app">
          <main className="card center" style={{ marginTop: 48 }}>
            <h2>?BLIZKO! sa nenačítalo</h2>
            <p>Tento prehliadač hru nezobrazil. Skús stránku obnoviť, alebo ju otvor v Safari alebo Chrome.</p>
            <button type="button" className="btn primary big" onClick={() => void hardRecover()}>
              Obnoviť stránku
            </button>
          </main>
        </div>
      )
    }
    return this.props.children
  }
}

// Parameter po zotavení z adresy preč, nech sa nešíri ďalej.
try {
  const u = new URL(window.location.href)
  if (u.searchParams.has('obnova')) {
    u.searchParams.delete('obnova')
    window.history.replaceState(null, '', u.pathname + (u.search ? u.search : ''))
  }
} catch {
  /* ignore */
}

function Root() {
  // Presun na Cloudflare je hotový (30. 12. 2026), údržbu opäť
  // riadi server (admin akcia z Windows programu).
  //
  // Falošná údržba (30. 12. 2026): jedno zlyhané načítanie stavu
  // (slabý signál, studený štart servera) natrvalo zaplo bránu
  // údržby, hoci server hlásil maintenance:false, a klient stav
  // už nikdy znova neskontroloval. Preto: stav sa skúša opakovane,
  // po opakovanom zlyhaní sa appka ukáže (server počas skutočnej
  // údržby herné akcie bez PIN tokenu aj tak odmietne) a stav sa
  // ďalej kontroluje, kým server neodpovie — resp. kým údržba
  // neskončí, brána sa potom sama zdvihne bez obnovovania stránky.
  const [maintenance, setMaintenance] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    let timer: number | undefined
    let failures = 0
    let inFlight = false
    const check = async () => {
      if (inFlight) return
      inFlight = true
      try {
        const st = await getSiteStatus()
        if (!alive) return
        failures = 0
        setMaintenance(st.maintenance)
        // Počas údržby kontroluj ďalej, nech sa brána po jej
        // skončení sama zdvihne. Bez údržby ďalšie kontroly netreba.
        if (st.maintenance) timer = window.setTimeout(() => void check(), 10_000)
      } catch {
        if (!alive) return
        failures += 1
        if (failures >= 3) {
          // Server neodpovedá — neblokuj hráča falošnou údržbou.
          setMaintenance(false)
          timer = window.setTimeout(() => void check(), 15_000)
        } else {
          timer = window.setTimeout(() => void check(), failures * 1_500)
        }
      } finally {
        inFlight = false
      }
    }
    void check()
    const recheck = () => {
      if (document.visibilityState === 'visible') void check()
    }
    document.addEventListener('visibilitychange', recheck)
    window.addEventListener('online', recheck)
    return () => {
      alive = false
      if (timer) window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', recheck)
      window.removeEventListener('online', recheck)
    }
  }, [])
  if (maintenance === null) {
    return (
      <div className="app" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <h1 style={{ margin: 0, fontSize: 48, fontWeight: 900, color: '#fff', textShadow: '3px 3px 0 #ec4899' }}>
          <span style={{ color: '#facc15' }}>?</span>BLIZKO<span style={{ color: '#ec4899' }}>!</span>
        </h1>
      </div>
    )
  }
  const inner = (
    <>
      <App />
      <footer className="copyright-footer">© 2026 tím BLIZKO · Všetky práva vyhradené</footer>
    </>
  )
  return maintenance ? <MaintenanceGate>{inner}</MaintenanceGate> : inner
}

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <ErrorBoundary>
      <Root />
    </ErrorBoundary>
  </StrictMode>,
)

// Service worker pre push upozornenia („ako hovor").
// Chyba registrácie nesmie rozbiť appku — hra funguje ďalej bez push.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((reg) => reg.update()).catch(() => {
      /* push upozornenia nebudú — hra funguje ďalej bez nich */
    })
  })
}
