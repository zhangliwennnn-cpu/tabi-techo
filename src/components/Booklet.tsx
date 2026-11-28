import { useEffect, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { Trip } from '../types'
import { categoryLabel, feeLabel, legSummary, useI18n } from '../i18n'
import { paginate, spreads, type BookletPage } from '../utils/booklet'
import { formatDate, formatDotDate, formatMoney } from '../utils/format'
import { settle, settleMoney, settleSigned } from '../utils/settlement'
import Figure from './Figures'
import { TonedImage } from './Photo'

interface Props {
  trip: Trip
  onClose: () => void
}

export default function Booklet({ trip, onClose }: Props) {
  const { t } = useI18n()
  const pages = useMemo(() => paginate(trip), [trip])
  const numbered = pages.map((p, i) => ({ page: p, no: i + 1 }))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <>
      <div className="fixed inset-0 z-50 overflow-y-auto bg-paper">
        <div className="sticky top-0 z-10 border-b border-line bg-paper">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif text-[17px] font-semibold">{t.bookletPreview}</h2>
              <span className="num text-[12px] text-mute">
                A5 · {pages.length} {t.pages}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => window.print()} className="btn-ink">
                {t.printNow}
              </button>
              <button onClick={onClose} className="text-mute hover:text-ink" aria-label={t.close}>
                <X size={16} strokeWidth={1.25} />
              </button>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-6 py-8">
          <ol className="num mb-10 max-w-xl space-y-1 border-l-2 border-line pl-4 text-[12px] leading-relaxed text-mute">
            <li>1. {t.bookletTip1}</li>
            <li>2. {t.bookletTip2}</li>
            <li>3. {t.bookletTip3}</li>
          </ol>

          <div className="flex flex-col items-center gap-10">
            {spreads(numbered).map((sp, i) => (
              <div key={i} className={`flex ${sp.length === 1 ? (i === 0 ? 'justify-end pl-[81mm]' : 'justify-start pr-[81mm]') : ''}`}>
                {sp.map(({ page, no }) => (
                  <div key={no} className="border border-line" style={{ zoom: 0.55 }}>
                    <Page page={page} no={no} total={pages.length} trip={trip} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {createPortal(
        <div className="print-only">
          {numbered.map(({ page, no }) => (
            <Page key={no} page={page} no={no} total={pages.length} trip={trip} />
          ))}
        </div>,
        document.body,
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */

function Page({ page, no, total, trip }: { page: BookletPage; no: number; total: number; trip: Trip }) {
  const { t } = useI18n()
  const isCover = page.kind === 'cover' || page.kind === 'back'
  return (
    <div className="a5" style={{ padding: '14mm 13mm 12mm' }}>
      {!isCover && (
        <div className="num flex items-baseline justify-between border-b border-line pb-[2mm] text-[7pt] tracking-[0.15em] text-mute uppercase">
          <span>{trip.title}</span>
          <span>{t.appName}</span>
        </div>
      )}
      <PageBody page={page} trip={trip} />
      {!isCover && (
        <div className="num absolute right-[13mm] bottom-[8mm] left-[13mm] flex justify-between text-[7pt] text-mute">
          <span>{trip.destination}</span>
          <span>
            {String(no).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>
      )}
    </div>
  )
}

function PageBody({ page, trip }: { page: BookletPage; trip: Trip }) {
  const { t, lang } = useI18n()
  const first = trip.days[0]?.date ?? ''
  const last = trip.days[trip.days.length - 1]?.date ?? ''

  switch (page.kind) {
    case 'cover':
      return (
        <div className="flex h-full flex-col">
          <div className="num flex justify-between text-[7pt] tracking-[0.2em] text-mute uppercase">
            <span>{t.appName}</span>
            <span>{formatDotDate(first)}</span>
          </div>
          <div className="mt-[3mm] h-px bg-ink" />
          {trip.cover && (
            <TonedImage src={trip.cover} tone={trip.photoTone} ratio="4 / 3" className="mt-[6mm]" />
          )}
          <div className="relative flex-1">
            <div
              className={`absolute right-0 font-serif leading-none font-semibold ${trip.cover ? 'top-[5mm] text-[30pt]' : 'top-[12mm] text-[54pt]'}`}
              style={{ writingMode: 'vertical-rl', letterSpacing: '0.08em' }}
            >
              {trip.destination}
            </div>
            <div className={`absolute left-0 max-w-[85mm] ${trip.cover ? 'bottom-[5mm]' : 'bottom-[10mm]'}`}>
              <div className="num text-[8pt] tracking-[0.2em] text-accent uppercase">
                {trip.days.length}D{Math.max(0, trip.days.length - 1)}N
              </div>
              <h1 className={`mt-[3mm] font-serif leading-[1.3] font-semibold ${trip.cover ? 'text-[17pt]' : 'text-[22pt]'}`}>{trip.title}</h1>
              <div className="num mt-[4mm] text-[8pt] text-mute">
                {formatDotDate(first)} – {formatDotDate(last)}
              </div>
            </div>
          </div>
          <div className="h-px bg-ink" />
          <div className="mt-[2mm] text-[8pt] text-mute">{trip.members.map((m) => m.name).join(' · ')}</div>
        </div>
      )

    case 'day': {
      const day = trip.days[page.dayIndex]
      return (
        <div className="mt-[7mm]">
          <div className="flex items-baseline gap-[4mm]">
            <span className="num text-[9pt] tracking-[0.15em]">DAY {page.dayIndex + 1}</span>
            <span className="num text-[8pt] text-mute">{formatDate(day.date, lang)}</span>
            {page.parts > 1 && <span className="num text-[7pt] text-mute">({page.part + 1}/{page.parts})</span>}
          </div>
          <h2 className="mt-[2mm] font-serif text-[17pt] font-semibold">{day.title}</h2>
          {day.photo && page.part === 0 && (
            <TonedImage src={day.photo} tone={trip.photoTone} ratio="3 / 1" className="mt-[3mm]" />
          )}
          <div className="mt-[4mm] border-t border-ink">
            {page.stops.map((s) => {
              const meta = [s.hours, s.fee ? feeLabel(t, s.fee) : ''].filter(Boolean).join(' / ')
              const notes = s.notes.split('\n').filter((x) => x.trim())
              return (
                <div key={s.id} className="border-b border-line py-[1.8mm]">
                  {s.leg && (
                    <div className="mb-[1mm] grid grid-cols-[16mm_1fr] items-center text-mute">
                      <span />
                      <span className="flex items-center gap-[1.5mm]">
                        <Figure mode={s.leg.mode} size={12} />
                        <span className="num text-[6.5pt]">{legSummary(t, s.leg)}</span>
                        {s.leg.route && <span className="truncate text-[6.5pt]">{s.leg.route}</span>}
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-[16mm_1fr]">
                  <div className="num text-[9pt]">
                    {s.start}
                    {s.end && <div className="text-[7pt] text-mute">–{s.end}</div>}
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between gap-[2mm]">
                      <span className="font-serif text-[10.5pt] font-medium">{s.title}</span>
                      <span className="num shrink-0 text-[6.5pt] tracking-[0.15em] text-mute uppercase">{categoryLabel(t, s.category)}</span>
                    </div>
                    {meta && <div className="num text-[7pt] text-mute">{meta}</div>}
                    {notes.length > 0 && (
                      <div className="mt-[1mm] border-l-2 border-line pl-[2mm] text-[7.5pt] leading-snug text-mute">
                        {notes.map((n, i) => (
                          <div key={i}>{n}</div>
                        ))}
                      </div>
                    )}
                    {s.food.length > 0 && (
                      <div className="mt-[1mm] text-[7pt] text-mute">
                        {t.nearbyFood}: {s.food.map((f) => [f.name, f.price].filter(Boolean).join(' ')).join(' · ')}
                      </div>
                    )}
                  </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )
    }

    case 'ledger': {
      const s = settle(trip)
      const nameOf = (id: string) => trip.members.find((m) => m.id === id)?.name ?? '?'
      return (
        <div className="mt-[7mm]">
          <h2 className="font-serif text-[17pt] font-semibold">{t.receipt}</h2>
          <div className="num mt-[4mm] border-t border-ink text-[8pt]">
            {[...trip.expenses]
              .sort((a, b) => a.date.localeCompare(b.date))
              .slice(0, 16)
              .map((e) => (
                <div key={e.id} className="grid grid-cols-[12mm_1fr_auto] gap-[2mm] border-b border-line py-[1.2mm]">
                  <span className="text-mute">{formatDotDate(e.date).slice(5)}</span>
                  <span className="truncate font-sans">
                    {e.title} <span className="text-mute">· {nameOf(e.payerId)}</span>
                  </span>
                  <span>{formatMoney(e.amount, e.currency)}</span>
                </div>
              ))}
          </div>
          <div className="num mt-[4mm] flex justify-between text-[10pt]">
            <span className="font-sans">{t.total}</span>
            <span>{settleMoney(trip, s.total)}</span>
          </div>
          <div className="num flex justify-between text-[8pt] text-mute">
            <span className="font-sans">{t.perHead}</span>
            <span>{settleMoney(trip, s.perHead)}</span>
          </div>
          <div className="num mt-[3mm] border-t border-dashed border-line pt-[2mm] text-[8pt]">
            {s.balances.map((b) => (
              <div key={b.memberId} className="flex justify-between">
                <span className="font-sans">{nameOf(b.memberId)}</span>
                <span>{settleSigned(trip, b.net)}</span>
              </div>
            ))}
          </div>
          <div className="num mt-[3mm] border-t border-dashed border-line pt-[2mm] text-[9pt]">
            {s.transfers.map((tr, i) => (
              <div key={i} className="flex justify-between">
                <span className="font-sans">
                  {nameOf(tr.from)} → {nameOf(tr.to)}
                </span>
                <span>{settleMoney(trip, tr.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'packing': {
      const items = [...trip.packing, ...Array(Math.max(0, 16 - trip.packing.length)).fill('')]
      return (
        <div className="mt-[7mm]">
          <h2 className="font-serif text-[17pt] font-semibold">{t.packingList}</h2>
          <div className="mt-[4mm] border-t border-ink">
            {items.slice(0, 18).map((it, i) => (
              <div key={i} className="flex items-center gap-[3mm] border-b border-line py-[2.2mm] text-[9pt]">
                <span className="inline-block h-[3mm] w-[3mm] shrink-0 border border-mute" />
                <span>{it}</span>
              </div>
            ))}
          </div>
        </div>
      )
    }

    case 'memo':
      return (
        <div className="mt-[7mm]">
          <h2 className="font-serif text-[17pt] font-semibold">
            {t.memo} <span className="text-mute">/ {t.stampHere}</span>
          </h2>
          <div className="mt-[4mm] border-t border-ink">
            {Array.from({ length: 10 }, (_, i) => (
              <div key={i} className="h-[7mm] border-b border-line" />
            ))}
          </div>
          <div className="mt-[6mm] grid grid-cols-3 gap-[4mm]">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="aspect-square border border-dashed border-line" />
            ))}
          </div>
        </div>
      )

    case 'back':
      return (
        <div className="flex h-full flex-col justify-end">
          <div className="h-px bg-ink" />
          <div className="mt-[3mm] flex items-baseline justify-between">
            <span className="font-serif text-[11pt]">{t.backCover}</span>
            <span className="num text-[7pt] tracking-[0.2em] text-mute uppercase">{t.appName}</span>
          </div>
        </div>
      )
  }
}
