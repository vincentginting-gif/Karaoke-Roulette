import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { translations, type Lang } from './translations'
import { lsGet, lsSet } from '../storage/storage'

const LANG_KEY = 'kr.lang'

/** Ermittelt die Startsprache aus Speicher bzw. Browser (Fallback: Deutsch). */
function detectLang(): Lang {
  const saved = lsGet(LANG_KEY)
  if (saved === 'de' || saved === 'en' || saved === 'ko') return saved
  const nav = (navigator.language || '').toLowerCase()
  if (nav.startsWith('ko')) return 'ko'
  if (nav.startsWith('en')) return 'en'
  return 'de'
}

type Translate = (key: string, params?: Record<string, string | number>) => string

// Aktuelle Sprache auch außerhalb von React (z. B. für Fehlermeldungen der
// Spotify-Anbindung). Wird vom Provider aktuell gehalten.
let currentLang: Lang = detectLang()

function format(lang: Lang, key: string, params?: Record<string, string | number>): string {
  const entry = translations[key]
  let text = entry ? (entry[lang] ?? entry.de) : key
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v))
    }
  }
  return text
}

/** Übersetzen ohne Hook (für Module außerhalb von Komponenten). */
export const tr: Translate = (key, params) => format(currentLang, key, params)

interface I18nValue {
  lang: Lang
  setLang: (lang: Lang) => void
  t: Translate
}

const I18nContext = createContext<I18nValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => detectLang())

  const setLang = useCallback((next: Lang) => {
    lsSet(LANG_KEY, next)
    setLangState(next)
  }, [])

  // Sprache der Seite (Screenreader-Stimme, Silbentrennung) – auch beim Start.
  currentLang = lang
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const t = useCallback<Translate>((key, params) => format(lang, key, params), [lang])

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext)
  if (!ctx) throw new Error('useI18n muss innerhalb von I18nProvider verwendet werden.')
  return ctx
}
