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
  }

  render(): ReactNode {
    if (this.state.failed) {
      return (
        <div className="app">
          <main className="card center" style={{ marginTop: 48 }}>
            <h2>?BLIZKO! sa nenačítalo</h2>
            <p>Tento prehliadač hru nezobrazil. Skús stránku obnoviť, alebo ju otvor v Safari alebo Chrome.</p>
            <button type="button" className="btn primary big" onClick={() => window.location.reload()}>
              Obnoviť stránku
            </button>
          </main>
        </div>
      )
    }
    return this.props.children
  }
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
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* push upozornenia nebudú — hra funguje ďalej bez nich */
    })
  })
}
