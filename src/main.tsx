import { Component, StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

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
      <App />
    </ErrorBoundary>
  </StrictMode>,
)

// Service worker pre push upozornenia na nároky („ako hovor").
// Chyba registrácie nesmie rozbiť appku — hra funguje ďalej bez push.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* push upozornenia nebudú — hra funguje ďalej bez nich */
    })
  })
}
