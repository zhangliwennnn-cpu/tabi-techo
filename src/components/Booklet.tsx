import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import type { Expense, Stop, Trip } from '../types'
import { categoryLabel, feeLabel, legSummary, useI18n } from '../i18n'
import { paginate, spreads, type BookletPage, type Metrics } from '../utils/booklet'
import { formatDate, formatDotDate, formatMoney } from '../utils/format'
import { settle, settleMoney, settleSigned } from '../utils/settlement'
import Figure from './Figures'
import { TonedImage } from './Photo'

interface Props {
  trip: Trip
  onClose: () => void
}

/** Page geometry in mm (A5 = 148 x 210). */
const PAD_TOP = 14
const PAD_BOTTOM = 12
const PAD_SIDE = 13
/** Breathing room kept above the footer line. */
const SAFETY = 2
/** On-screen size of preview pages. */
const PREVIEW_SCALE = 0.55

export default function Booklet({ trip, onClose }: Props) {
  const { t } = useI18n()
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const onMeasure = useCallback((m: Metrics) => setMetrics(m), [])
  const pages = useMemo(() => (metrics ? paginate(trip, metrics) : []), [trip, metrics])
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
        <Measurer trip={trip} onMeasure={onMeasure} />
        <div className="sticky top-0 z-10 border-b border-line bg-paper">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif text-[17px] font-semibold">{t.bookletPreview}</h2>
              <span className="num text-[12px] text-mute">
                A5 · {pages.length} {t.pages}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => window.print()} className="btn-ink" disabled={!metrics}>
                {t.printNow}
              </button>
              <button onClick={onClose} className="text-mute hover:text-ink" aria-label={t.close}>
                <X size={16} strokeWidth={1.25} />
              </button>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-5xl px-6 py-8">
          <p className="mb-4 max-w-xl text-[12px] leading-relaxed text-ink">{t.bookletSource}</p>
          <ol className="num mb-10 max-w-xl space-y-1 border-l-2 border-line pl-4 text-[12px] leading-relaxed text-mute">
            <li>1. {t.bookletTip1}</li>
            <li>2. {t.bookletTip2}</li>
            <li>3. {t.bookletTip3}</li>
          </ol>

          <div className="flex flex-col items-center gap-10">
            {spreads(numbered).map((sp, i) => (
              <div key={i} className={`flex ${sp.length === 1 ? (i === 0 ? 'justify-end pl-[81mm]' : 'justify-start pr-[81mm]') : ''}`}>
                {sp.map(({ page, no }) => (
                  <div
                    key={no}
                    className="overflow-hidden border border-line"
                    style={{ width: `${148 * PREVIEW_SCALE}mm`, height: `${210 * PREVIEW_SCALE}mm` }}
                  >
                    {/* transform, not zoom: zoom trips the browser's minimum font size and makes text overflow */}
                    <div style={{ transform: `scale(${PREVIEW_SCALE})`, transformOrigin: '0 0' }}>
                      <Page page={page} no={no} total={pages.length} trip={trip} />
                    </div>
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

/**
 * Renders every block once, invisibly and at print size, and reports their
 * heights. Re-measures when the trip or language changes and after web fonts
 * finish loading (fallback fonts have different metrics).
 */
function Measurer({ trip, onMeasure }: { trip: Trip; onMeasure: (m: Metrics) => void }) {
  const { lang } = useI18n()
  const root = useRef<HTMLDivElement>(null)
  const [fontsTick, setFontsTick] = useState(0)

  useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => alive && setFontsTick((n) => n + 1))
    return () => {
      alive = false
    }
  }, [trip, lang])

  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    const h = (key: string) => el.querySelector<HTMLElement>(`[data-m="${key}"]`)?.getBoundingClientRect().height ?? 0
    const pxPerMm = h('mm100') / 100
    const stop: Record<string, number> = {}
    const expense: Record<string, number> = {}
    trip.days.forEach((d) => d.stops.forEach((s) => (stop[s.id] = h(`stop-${s.id}`))))
    trip.expenses.forEach((e) => (expense[e.id] = h(`exp-${e.id}`)))
    onMeasure({
      avail: (210 - PAD_TOP - PAD_BOTTOM - SAFETY) * pxPerMm - h('runhead'),
      dayHead: trip.days.map((_, i) => h(`dayhead-${i}`)),
      dayHeadCont: trip.days.map((_, i) => h(`dayheadc-${i}`)),
      stop,
      listHead: h('listhead'),
      expense,
      summary: h('summary'),
      packRow: h('packrow'),
    })
  }, [trip, lang, fontsTick, onMeasure])

  const flow = { display: 'flow-root' } as const
  return (
    <div
      ref={root}
      aria-hidden
      className="pointer-events-none invisible absolute top-0 left-[-10000px]"
      style={{ width: `${148 - 2 * PAD_SIDE}mm` }}
    >
      <div data-m="mm100" style={{ height: '100mm' }} />
      <div data-m="runhead" style={flow}>
        <RunningHeader title={trip.title} />
      </div>
      {trip.days.map((_, i) => (
        <div key={i}>
          <div data-m={`dayhead-${i}`} style={flow}>
            <DayHead trip={trip} dayIndex={i} part={0} parts={2} />
          </div>
          <div data-m={`dayheadc-${i}`} style={flow}>
            <DayHead trip={trip} dayIndex={i} part={1} parts={2} />
          </div>
        </div>
      ))}
      {trip.days.flatMap((d) =>
        d.stops.map((s) => (
          <div key={s.id} data-m={`stop-${s.id}`} style={flow}>
            <StopBlock stop={s} />
          </div>
        )),
      )}
      <div data-m="listhead" style={flow}>
        <ListHead title="Ag" />
      </div>
      {trip.expenses.map((e) => (
        <div key={e.id} data-m={`exp-${e.id}`} style={flow} className="num text-[8pt]">
          <ExpenseRow expense={e} trip={trip} />
        </div>
      ))}
      <div data-m="summary" style={flow}>
        <LedgerSummary trip={trip} />
      </div>
      <div data-m="packrow" style={flow}>
        <PackRow item="Ag" />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */


function Page({ page, no, total, trip }: { page: BookletPage; no: number; total: number; trip: Trip }) {
  const isCover = page.kind === 'cover' || page.kind === 'back'
  return (
    <div className="a5" style={{ padding: `${PAD_TOP}mm ${PAD_SIDE}mm ${PAD_BOTTOM}mm` }}>
      {!isCover && <RunningHeader title={trip.title} />}
      <PageBody page={page} trip={trip} />
      {!isCover && (
        <div className="num absolute right-[13mm] bottom-[8mm] left-[13mm] flex justify-between gap-[4mm] text-[7pt] text-mute">
          <span className="min-w-0 truncate">{trip.destination}</span>
          <span className="shrink-0">
            {String(no).padStart(2, '0')} / {String(total).padStart(2, '0')}
          </span>
        </div>
      )}
    </div>
  )
}

/** One-line running header; long trip titles are truncated rather than wrapped. */
function RunningHeader({ title }: { title: string }) {
  const { t } = useI18n()
  return (
    <div className="num flex items-baseline justify-between gap-[4mm] border-b border-line pb-[2mm] text-[7pt] tracking-[0.15em] text-mute uppercase">
      <span className="min-w-0 truncate">{title}</span>
      <span className="shrink-0">{t.appName}</span>
    </div>
  )
}

function PartLabel({ part, parts }: { part: number; parts: number }) {
  return parts > 1 ? <span className="num text-[7pt] font-normal text-mute">({part + 1}/{parts})</span> : null
}

/** Day heading through the top rule of the stop list (margins included). */
function DayHead({ trip, dayIndex, part, parts }: { trip: Trip; dayIndex: number; part: number; parts: number }) {
  const { lang } = useI18n()
  const day = trip.days[dayIndex]
  return (
    <div className="mt-[7mm]">
      <div className="flex items-baseline gap-[4mm]">
        <span className="num text-[9pt] tracking-[0.15em]">DAY {dayIndex + 1}</span>
        <span className="num text-[8pt] text-mute">{formatDate(day.date, lang)}</span>
        <PartLabel part={part} parts={parts} />
      </div>
      {day.title && <h2 className="mt-[2mm] font-serif text-[17pt] font-semibold">{day.title}</h2>}
      {day.photo && part === 0 && <TonedImage src={day.photo} tone={trip.photoTone} ratio="3 / 1" className="mt-[3mm]" />}
      <div className="mt-[4mm] border-t border-ink" />
    </div>
  )
}

function StopBlock({ stop: s }: { stop: Stop }) {
  const { t } = useI18n()
  const meta = [s.hours, s.fee ? feeLabel(t, s.fee) : ''].filter(Boolean).join(' / ')
  const notes = s.notes.split('\n').filter((x) => x.trim())
  return (
    <div className="border-b border-line py-[1.8mm]">
      {s.leg && (
        <div className="mb-[1mm] grid grid-cols-[16mm_1fr] items-center text-mute">
          <span />
          <span className="flex min-w-0 items-center gap-[1.5mm]">
            <Figure mode={s.leg.mode} size={12} />
            <span className="num shrink-0 text-[6.5pt]">{legSummary(t, s.leg)}</span>
            {s.leg.route && <span className="truncate text-[6.5pt]">{s.leg.route}</span>}
          </span>
        </div>
      )}
      <div className="grid grid-cols-[16mm_1fr]">
        <div className="num text-[9pt]">
          {s.start}
          {s.end && <div className="text-[7pt] text-mute">–{s.end}</div>}
        </div>
        <div className="min-w-0">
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
}

/** Title through the top rule of a list page (ledger, packing). */
function ListHead({ title, part = 0, parts = 1 }: { title: string; part?: number; parts?: number }) {
  return (
    <div className="mt-[7mm]">
      <h2 className="flex items-baseline gap-[3mm] font-serif text-[17pt] font-semibold">
        {title}
        <PartLabel part={part} parts={parts} />
      </h2>
      <div className="mt-[4mm] border-t border-ink" />
    </div>
  )
}

const nameOf = (trip: Trip, id: string) => trip.members.find((m) => m.id === id)?.name ?? '?'

function ExpenseRow({ expense: e, trip }: { expense: Expense; trip: Trip }) {
  return (
    <div className="grid grid-cols-[12mm_1fr_auto] gap-[2mm] border-b border-line py-[1.2mm]">
      <span className="text-mute">{formatDotDate(e.date).slice(5)}</span>
      <span className="min-w-0 font-sans">
        {e.title} <span className="text-mute">· {nameOf(trip, e.payerId)}</span>
      </span>
      <span>{formatMoney(e.amount, e.currency)}</span>
    </div>
  )
}

function LedgerSummary({ trip }: { trip: Trip }) {
  const { t } = useI18n()
  const s = settle(trip)
  return (
    <div className="pt-[4mm]">
      <div className="num flex justify-between text-[10pt]">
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
            <span className="font-sans">{nameOf(trip, b.memberId)}</span>
            <span>{settleSigned(trip, b.net)}</span>
          </div>
        ))}
      </div>
      {s.transfers.length > 0 && (
        <div className="num mt-[3mm] border-t border-dashed border-line pt-[2mm] text-[9pt]">
          {s.transfers.map((tr, i) => (
            <div key={i} className="flex justify-between">
              <span className="font-sans">
                {nameOf(trip, tr.from)} → {nameOf(trip, tr.to)}
              </span>
              <span>{settleMoney(trip, tr.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function PackRow({ item }: { item: string }) {
  return (
    <div className="flex items-center gap-[3mm] border-b border-line py-[2.2mm] text-[9pt]">
      <span className="inline-block h-[3mm] w-[3mm] shrink-0 border border-mute" />
      <span>{item || '\u00a0'}</span>
    </div>
  )
}

function PageBody({ page, trip }: { page: BookletPage; trip: Trip }) {
  const { t } = useI18n()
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

    case 'day':
      return (
        <>
          <DayHead trip={trip} dayIndex={page.dayIndex} part={page.part} parts={page.parts} />
          {page.stops.map((s) => (
            <StopBlock key={s.id} stop={s} />
          ))}
        </>
      )

    case 'ledger':
      return (
        <>
          <ListHead title={t.receipt} part={page.part} parts={page.parts} />
          <div className="num text-[8pt]">
            {page.expenses.map((e) => (
              <ExpenseRow key={e.id} expense={e} trip={trip} />
            ))}
          </div>
          {page.summary && <LedgerSummary trip={trip} />}
        </>
      )

    case 'packing':
      return (
        <>
          <ListHead title={t.packingList} part={page.part} parts={page.parts} />
          {page.items.map((it, i) => (
            <PackRow key={i} item={it} />
          ))}
        </>
      )

    case 'memo':
      return (
        <div className="mt-[7mm]">
          <h2 className="font-serif text-[17pt] font-semibold">
            {t.memo} <span className="text-mute">/ {t.stampHere}</span>
          </h2>
          <div className="mt-[4mm] border-t border-ink">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="h-[7mm] border-b border-line" />
            ))}
          </div>
          <div className="mt-[6mm] grid grid-cols-4 gap-[4mm]">
            {Array.from({ length: 8 }, (_, i) => (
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
