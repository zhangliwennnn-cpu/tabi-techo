import type { Trip } from '../types'
import { categoryLabel, feeLabel, legSummary, useI18n } from '../i18n'
import { formatDate, formatDotDate } from '../utils/format'
import { settle, settleMoney } from '../utils/settlement'
import Figure from './Figures'
import { TonedImage } from './Photo'

function dateRange(trip: Trip): string {
  const a = trip.days[0]?.date
  const b = trip.days[trip.days.length - 1]?.date
  if (!a) return ''
  return b && b !== a ? `${formatDotDate(a)} – ${formatDotDate(b).slice(5)}` : formatDotDate(a)
}

/** 9:16 magazine-cover style story image (360 x 640 CSS px, exported at 3x = 1080 x 1920). */
export function StoryCard({ trip }: { trip: Trip }) {
  const { t, lang } = useI18n()
  const nights = Math.max(0, trip.days.length - 1)
  return (
    <div
      className="relative flex flex-col bg-paper text-ink"
      style={{ width: 360, height: 640, padding: '30px 28px 26px' }}
    >
      <div className="flex items-baseline justify-between">
        <span className="num text-[9px] tracking-[0.2em] text-mute uppercase">{t.appName} — Vol.01</span>
        <span className="num text-[9px] tracking-[0.2em] text-mute">{dateRange(trip)}</span>
      </div>
      <div className="mt-2 h-px bg-ink" />

      {trip.cover ? (
        <div className="flex flex-1 flex-col">
          <TonedImage src={trip.cover} tone={trip.photoTone} ratio="4 / 3" className="mt-4" />
          <div className="mt-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="num text-[10px] tracking-[0.2em] text-accent uppercase">
                {trip.days.length}D{nights}N
              </div>
              <h1 className="mt-2 font-serif text-[21px] leading-[1.3] font-semibold">{trip.title}</h1>
            </div>
            <div
              className="shrink-0 font-serif text-[34px] leading-none font-semibold"
              style={{ writingMode: 'vertical-rl', letterSpacing: '0.08em' }}
            >
              {trip.destination}
            </div>
          </div>
          <div className="mt-auto">
            <StoryDays trip={trip} max={3} />
          </div>
        </div>
      ) : (
      <div className="relative mt-10 flex-1">
        {/* Vertical destination, set like a magazine masthead */}
        <div
          className="absolute top-0 right-0 font-serif text-[64px] leading-none font-semibold text-ink"
          style={{ writingMode: 'vertical-rl', letterSpacing: '0.08em' }}
        >
          {trip.destination}
        </div>
        <div className="pr-20">
          <div className="num text-[10px] tracking-[0.2em] text-accent uppercase">
            {trip.days.length}D{nights}N
          </div>
          <h1 className="mt-3 font-serif text-[26px] leading-[1.3] font-semibold">{trip.title}</h1>
        </div>

        <div className="absolute right-0 bottom-0 left-0">
          <StoryDays trip={trip} max={4} />
        </div>
      </div>
      )}

      <div className="mt-5 flex items-baseline justify-between">
        <span className="text-[10px] text-mute">{trip.members.map((m) => m.name).join(' · ')}</span>
        <span className="num text-[9px] tracking-[0.2em] text-mute">{lang.toUpperCase()}</span>
      </div>
    </div>
  )
}

function StoryDays({ trip, max }: { trip: Trip; max: number }) {
  const { lang } = useI18n()
  return (
    <>
          {trip.days.slice(0, max).map((d, i) => (
            <div key={d.id} className="grid grid-cols-[62px_1fr] border-t border-line py-2.5">
              <div>
                <div className="num text-[10px] tracking-wider">DAY {i + 1}</div>
                <div className="num mt-0.5 text-[8.5px] text-mute">{formatDate(d.date, lang)}</div>
              </div>
              <div className="min-w-0">
                <div className="truncate font-serif text-[13px] font-medium">{d.title}</div>
                <div className="mt-0.5 truncate text-[9.5px] text-mute">
                  {d.stops
                    .filter((s) => s.category === 'sight')
                    .slice(0, 3)
                    .map((s) => s.title)
                    .join(' / ')}
                </div>
              </div>
            </div>
          ))}
          <div className="border-t border-ink" />
    </>
  )
}

/** Tall paper-style itinerary for WeChat (420 CSS px wide, exported at 3x). */
export function LongImage({ trip }: { trip: Trip }) {
  const { t, lang } = useI18n()
  const s = settle(trip)
  const nameOf = (id: string) => trip.members.find((m) => m.id === id)?.name ?? '?'
  return (
    <div className="bg-paper text-ink" style={{ width: 420, padding: '36px 30px 30px' }}>
      <div className="num text-[9px] tracking-[0.2em] text-mute uppercase">{t.appName}</div>
      <h1 className="mt-4 font-serif text-[26px] leading-snug font-semibold">{trip.title}</h1>
      <div className="num mt-2 text-[11px] text-mute">
        {dateRange(trip)} · {trip.destination} · {trip.members.map((m) => m.name).join(' / ')}
      </div>
      {trip.cover && <TonedImage src={trip.cover} tone={trip.photoTone} ratio="3 / 2" className="mt-6" />}

      {trip.days.map((d, i) => (
        <div key={d.id} className="mt-8">
          <div className="flex items-baseline gap-3 border-b border-ink pb-2">
            <span className="num text-[11px] tracking-wider">DAY {i + 1}</span>
            <span className="num text-[10.5px] text-mute">{formatDate(d.date, lang)}</span>
            <span className="font-serif text-[15px] font-semibold">{d.title}</span>
          </div>
          {d.photo && <TonedImage src={d.photo} tone={trip.photoTone} ratio="16 / 9" className="mt-3" />}
          {d.stops.map((st) => {
            const meta = [st.hours, st.fee ? feeLabel(t, st.fee) : ''].filter(Boolean).join(' / ')
            const notes = st.notes.split('\n').filter((x) => x.trim())
            return (
              <div key={st.id} className="border-b border-line py-2.5">
                {st.leg && (
                  <div className="mb-2 grid grid-cols-[54px_1fr] items-center text-mute">
                    <span />
                    <span className="flex items-center gap-1.5">
                      <Figure mode={st.leg.mode} size={15} />
                      <span className="num text-[9.5px]">{legSummary(t, st.leg)}</span>
                      {st.leg.route && <span className="truncate text-[9.5px]">{st.leg.route}</span>}
                    </span>
                  </div>
                )}
                <div className="grid grid-cols-[54px_1fr]">
                <div className="num text-[12px]">
                  {st.start}
                  {st.end && <div className="text-[9.5px] text-mute">–{st.end}</div>}
                </div>
                <div>
                  <div className="num text-[8.5px] tracking-[0.14em] text-mute uppercase">{categoryLabel(t, st.category)}</div>
                  <div className="font-serif text-[14px] font-medium">{st.title}</div>
                  {meta && <div className="num mt-0.5 text-[10px] text-mute">{meta}</div>}
                  {notes.length > 0 && (
                    <div className="mt-1.5 border-l-2 border-line pl-2 text-[10.5px] leading-relaxed text-mute">
                      {notes.map((n, k) => (
                        <div key={k}>{n}</div>
                      ))}
                    </div>
                  )}
                  {st.food.length > 0 && (
                    <div className="mt-1.5 text-[10px] text-mute">
                      {t.nearbyFood}: {st.food.map((f) => [f.name, f.price].filter(Boolean).join(' ')).join(' · ')}
                    </div>
                  )}
                </div>
                </div>
              </div>
            )
          })}
        </div>
      ))}

      {trip.expenses.length > 0 && (
        <div className="mt-10 border border-line px-5 py-4">
          <div className="num text-[9px] tracking-[0.2em] text-mute uppercase">{t.receipt}</div>
          <div className="num mt-2 flex justify-between text-[12px]">
            <span>{t.total}</span>
            <span>{settleMoney(trip, s.total)}</span>
          </div>
          <div className="num flex justify-between text-[11px] text-mute">
            <span>{t.perHead}</span>
            <span>{settleMoney(trip, s.perHead)}</span>
          </div>
          <div className="mt-2 border-t border-dashed border-line pt-2">
            {s.transfers.length === 0 && <div className="text-[11px] text-mute">{t.allSettled}</div>}
            {s.transfers.map((tr, i) => (
              <div key={i} className="num flex justify-between text-[12px]">
                <span>
                  {nameOf(tr.from)} → {nameOf(tr.to)}
                </span>
                <span>{settleMoney(trip, tr.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="num mt-8 text-center text-[8.5px] tracking-[0.2em] text-mute uppercase">{t.generatedWith}</div>
    </div>
  )
}
