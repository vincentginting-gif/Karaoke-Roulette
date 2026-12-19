import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { I18nProvider } from './i18n/i18n'
import { ErrorBoundary } from './components/ErrorBoundary'
import './styles/global.css'
import './styles/klar.css'

const rootEl = document.getElementById('root')
if (!rootEl) throw new Error('Root-Element #root nicht gefunden.')

createRoot(rootEl).render(
  <StrictMode>
    <ErrorBoundary>
      <I18nProvider>
        <App />
      </I18nProvider>
    </ErrorBoundary>
  </StrictMode>,
)

// Offline-Fähigkeit + „Zum Startbildschirm" (nur im Produktions-Build).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* ohne Service Worker läuft die App ganz normal */
    })
  })
}
