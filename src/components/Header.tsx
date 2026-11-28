import type { Lang, ThemeId, Trip } from '../types'
import type { View } from '../App'
import { LANG_LABEL, useI18n } from '../i18n'
import { formatDotDate } from '../utils/format'
import { PhotoBlock, PhotoPicker } from './Photo'

interface Props {
  trip: Trip
  theme: ThemeId
  view: View
  onView: (v: View) => void
  onTheme: (t: ThemeId) => void
  onLang: (l: Lang) => void
  onTrip: (fn: (t: Trip) => Trip) => void
  onShare: () => void
  onReset: () => void
  onClear: () => void
}

const THEMES: ThemeId[] = ['sumi', 'washi', 'aiiro']
const LANGS: Lang[] = ['ja', 'zh', 'en']

export default function Header({ trip, theme, view, onView, onTheme, onLang, onTrip, onShare, onReset, onClear }: Props) {
  const { t, lang } = useI18n()
  const themeName: Record<ThemeId, string> = { sumi: t.themeSumi, washi: t.themeWashi, aiiro: t.themeAiiro }
  const first = trip.days[0]?.date
  const last = trip.days[trip.days.length - 1]?.date

  return (
    <header>
      {/* Utility bar */}
      <div className="flex items-center justify-between border-b border-line py-3">
        <span className="label !text-ink">{t.appName}</span>
        <div className="flex items-center gap-5">
          <div className="flex items-center gap-2.5" role="group" aria-label={t.theme}>
            {THEMES.map((id) => (
              <button
                key={id}
                onClick={() => onTheme(id)}
                className={`text-[11px] tracking-wider transition-colors ${
                  theme === id ? 'text-ink underline decoration-1 underline-offset-4' : 'text-mute hover:text-ink'
                }`}
                title={id.toUpperCase()}
              >
                <span className="font-mono uppercase">{id}</span>
                <span className="ml-1 hidden font-serif sm:inline">{themeName[id]}</span>
              </button>
            ))}
          </div>
          <span className="h-3 w-px bg-line" />
          <div className="flex items-center gap-2" role="group" aria-label="Language">
            {LANGS.map((l) => (
              <button
                key={l}
                onClick={() => onLang(l)}
                className={`text-[11px] transition-colors ${
                  lang === l ? 'text-ink underline decoration-1 underline-offset-4' : 'text-mute hover:text-ink'
                }`}
              >
                {LANG_LABEL[l]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Cover photo */}
      {trip.cover && (
        <div className="pt-8">
          <PhotoBlock src={trip.cover} ratio="3 / 2" trip={trip} onTrip={onTrip} onChange={(v) => onTrip((tr) => ({ ...tr, cover: v }))} />
        </div>
      )}

      {/* Title block */}
      <div className={trip.cover ? 'pt-6 pb-6' : 'pt-10 pb-6'}>
        <input
          value={trip.title}
          onChange={(e) => onTrip((tr) => ({ ...tr, title: e.target.value }))}
          aria-label={t.tripTitle}
          placeholder={t.tripTitle}
          className="w-full bg-transparent font-serif text-[28px] leading-tight font-semibold tracking-tight outline-none placeholder:text-line sm:text-[34px]"
        />
        <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-mute">
          <span className="num text-[12px]">
            {first ? formatDotDate(first) : '—'}
            {last && last !== first ? ` – ${formatDotDate(last).slice(5)}` : ''}
          </span>
          <input
            value={trip.destination}
            onChange={(e) => onTrip((tr) => ({ ...tr, destination: e.target.value }))}
            aria-label={t.destination}
            placeholder={t.destination}
            className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-mute/60"
          />
          <span className="num text-[12px]">{trip.members.map((m) => m.name).join(' / ')}</span>
          {!trip.cover && <PhotoPicker label={t.addCover} onPick={(v) => onTrip((tr) => ({ ...tr, cover: v }))} />}
        </div>
      </div>

      {/* Section nav */}
      <nav className="flex items-end justify-between border-b border-line">
        <div className="flex gap-5 sm:gap-6">
          {(['itinerary', 'ledger', 'packing'] as const).map((v) => (
            <button
              key={v}
              onClick={() => onView(v)}
              className={`-mb-px border-b pb-2.5 text-[14px] transition-colors ${
                view === v ? 'border-ink text-ink' : 'border-transparent text-mute hover:text-ink'
              }`}
            >
              {v === 'itinerary' ? t.tabItinerary : v === 'ledger' ? t.tabLedger : t.tabPacking}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 pb-2.5 sm:gap-4">
          <button onClick={onClear} className="text-[12px] text-mute hover:text-ink">
            {t.clear}
          </button>
          <button onClick={onReset} className="text-[12px] text-mute hover:text-ink">
            {t.reset}
          </button>
          <button onClick={onShare} className="text-[12px] text-ink underline decoration-line underline-offset-4 hover:decoration-ink">
            {t.share}
          </button>
        </div>
      </nav>
    </header>
  )
}
