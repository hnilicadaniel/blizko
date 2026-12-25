import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

/**
 * Režim údržby — keď je true, celá appka zobrazí len obrazovku údržby
 * a nikto sa nedostane do žiadnej hry.
 * Odblokovanie: nastav MAINTENANCE = false, build a nasaď.
 * Zapnuté 11. decembra 2026 večer na Danielov pokyn.
 */
const MAINTENANCE = false

function MaintenanceScreen() {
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
      <p style={{ marginTop: 20, fontSize: 20, lineHeight: 1.5, color: '#fff', maxWidth: 420 }}>
        Práve makáme na vylepšeniach, o chvíľu sme späť 🍺
      </p>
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

createRoot(document.getElementById('root') as HTMLElement).render(
  <StrictMode>
    <ErrorBoundary>
      {MAINTENANCE ? (
        <MaintenanceScreen />
      ) : (
        <>
          <App />
          <footer className="copyright-footer">© 2026 tím BLIZKO · Všetky práva vyhradené</footer>
        </>
      )}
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
