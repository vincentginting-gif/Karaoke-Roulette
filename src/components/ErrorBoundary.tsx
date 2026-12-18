import { Component, type ErrorInfo, type ReactNode } from 'react'
import { lsGet } from '../storage/storage'

const TEXT = {
  de: { title: 'Ups – da ist etwas schiefgelaufen.', body: 'Lade die Seite neu, dann geht’s weiter.', reload: 'Neu laden' },
  en: { title: 'Oops – something went wrong.', body: 'Reload the page to continue.', reload: 'Reload' },
  ko: { title: '앗 – 문제가 발생했어요.', body: '페이지를 새로고침하면 계속할 수 있어요.', reload: '새로고침' },
}

interface State {
  failed: boolean
}

/** Fängt unerwartete Fehler ab: freundlicher Hinweis statt weißer Seite. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Karaoke Roulette]', error, info.componentStack)
  }

  render() {
    if (!this.state.failed) return this.props.children
    const lang = lsGet('kr.lang')
    const tx = TEXT[lang === 'en' || lang === 'ko' ? lang : 'de']
    return (
      <div className="app">
        <main className="app-main">
        <section className="stage stage-center fade-in" role="alert">
          <h1 className="picker-title">{tx.title}</h1>
          <p className="picker-subtitle">{tx.body}</p>
          <button className="btn btn-primary" onClick={() => window.location.reload()}>
            {tx.reload}
          </button>
        </section>
        </main>
      </div>
    )
  }
}
