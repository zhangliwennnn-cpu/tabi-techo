import { useEffect, useMemo, useState } from 'react'
import { HTML_LANG, I18nContext, dicts } from './i18n'
import { useAppState } from './store'
import Header from './components/Header'
import Itinerary from './components/Itinerary'
import Ledger from './components/Ledger'
import Packing from './components/Packing'
import ShareSheet from './components/ShareSheet'
import Booklet from './components/Booklet'

export type View = 'itinerary' | 'ledger' | 'packing'

export default function App() {
  const { state, storageFull, updateTrip, setLang, setTheme, reset, clear } = useAppState()
  const [view, setView] = useState<View>('itinerary')
  const [shareOpen, setShareOpen] = useState(false)
  const [bookletOpen, setBookletOpen] = useState(false)
  const t = dicts[state.lang]
  const ctx = useMemo(() => ({ t, lang: state.lang }), [t, state.lang])

  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    document.documentElement.lang = HTML_LANG[state.lang]
  }, [state.theme, state.lang])

  return (
    <I18nContext.Provider value={ctx}>
      <div className="mx-auto min-h-screen max-w-3xl px-5 pb-24 sm:px-8">
        <Header
          trip={state.trip}
          theme={state.theme}
          view={view}
          onView={setView}
          onTheme={setTheme}
          onLang={setLang}
          onTrip={updateTrip}
          onShare={() => setShareOpen(true)}
          onReset={() => {
            if (confirm(t.resetConfirm)) reset()
          }}
          onClear={() => {
            if (confirm(t.clearConfirm)) clear()
          }}
        />
        {storageFull && <p className="mt-4 border-l-2 border-accent pl-3 text-[12px] text-accent">{t.storageFull}</p>}
        <main className="mt-8">
          {view === 'itinerary' && <Itinerary trip={state.trip} onTrip={updateTrip} />}
          {view === 'ledger' && <Ledger trip={state.trip} onTrip={updateTrip} />}
          {view === 'packing' && <Packing trip={state.trip} onTrip={updateTrip} />}
        </main>
        <footer className="mt-20 border-t border-line pt-4">
          <p className="label">
            {t.appName} · localStorage · {state.isDemo ? 'demo' : 'local'}
          </p>
        </footer>
      </div>

      {shareOpen && (
        <ShareSheet
          trip={state.trip}
          onClose={() => setShareOpen(false)}
          onBooklet={() => {
            setShareOpen(false)
            setBookletOpen(true)
          }}
        />
      )}
      {bookletOpen && <Booklet trip={state.trip} onClose={() => setBookletOpen(false)} />}
    </I18nContext.Provider>
  )
}
