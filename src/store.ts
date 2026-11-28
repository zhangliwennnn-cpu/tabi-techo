import { useCallback, useEffect, useState } from 'react'
import type { AppState, Lang, ThemeId, Trip } from './types'
import { getBlankTrip, getDemoTrip } from './demoData'

const KEY = 'tabi-techo/v1'

function detectLang(): Lang {
  const n = (navigator.language || 'en').toLowerCase()
  if (n.startsWith('ja')) return 'ja'
  if (n.startsWith('zh')) return 'zh'
  return 'en'
}

function initial(): AppState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as AppState
      if (s?.trip?.days) return s
    }
  } catch {
    /* ignore corrupt storage */
  }
  const lang = detectLang()
  return { lang, theme: 'sumi', trip: getDemoTrip(lang), isDemo: true }
}

export function useAppState() {
  const [state, setState] = useState<AppState>(initial)
  const [storageFull, setStorageFull] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state))
      setStorageFull(false)
    } catch {
      // Usually QuotaExceededError: photos are the only large values.
      setStorageFull(true)
    }
  }, [state])

  /** Apply an immutable update to the trip; marks the data as user-edited. */
  const updateTrip = useCallback((fn: (t: Trip) => Trip) => {
    setState((s) => ({ ...s, trip: fn(s.trip), isDemo: false }))
  }, [])

  const setLang = useCallback((lang: Lang) => {
    setState((s) => ({ ...s, lang, trip: s.isDemo ? getDemoTrip(lang) : s.trip }))
  }, [])

  const setTheme = useCallback((theme: ThemeId) => setState((s) => ({ ...s, theme })), [])

  const reset = useCallback(() => {
    setState((s) => ({ ...s, trip: getDemoTrip(s.lang), isDemo: true }))
  }, [])

  const clear = useCallback(() => {
    setState((s) => ({ ...s, trip: getBlankTrip(), isDemo: false }))
  }, [])

  return { state, storageFull, updateTrip, setLang, setTheme, reset, clear }
}
