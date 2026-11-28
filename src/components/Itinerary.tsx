import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, X } from 'lucide-react'
import type { Category, Day, FoodNote, LegMode, Stop, Trip } from '../types'
import { categoryLabel, feeLabel, formatMeters, legModeLabel, legSummary, useI18n } from '../i18n'
import { addDays, addMinutes, formatDate, uid } from '../utils/format'
import { coordsFromMapUrl, findNearbyFood, geocode, type NearbyPlace } from '../utils/nearby'
import Figure from './Figures'
import { PhotoBlock, PhotoPicker } from './Photo'

const ICON = { size: 14, strokeWidth: 1.25 } as const
const CATEGORIES: Category[] = ['sight', 'food', 'transit', 'stay']
const MODES: LegMode[] = ['walk', 'train', 'bus', 'taxi']

interface Props {
  trip: Trip
  onTrip: (fn: (t: Trip) => Trip) => void
}

export default function Itinerary({ trip, onTrip }: Props) {
  const { t, lang } = useI18n()
  const [dayIndex, setDayIndex] = useState(0)
  const [editing, setEditing] = useState<string | null>(null)
  const idx = Math.min(dayIndex, Math.max(0, trip.days.length - 1))
  const day = trip.days[idx]

  const updateDay = (fn: (d: Day) => Day) =>
    onTrip((tr) => ({ ...tr, days: tr.days.map((d, i) => (i === idx ? fn(d) : d)) }))

  const updateStop = (id: string, fn: (s: Stop) => Stop) =>
    updateDay((d) => ({ ...d, stops: d.stops.map((s) => (s.id === id ? fn(s) : s)) }))

  const addDay = () => {
    const lastDate = trip.days[trip.days.length - 1]?.date ?? new Date().toISOString().slice(0, 10)
    const nd: Day = { id: uid('d'), date: trip.days.length ? addDays(lastDate, 1) : lastDate, title: '', stops: [] }
    onTrip((tr) => ({ ...tr, days: [...tr.days, nd] }))
    setDayIndex(trip.days.length)
  }

  const removeDay = () => {
    if (!confirm(t.removeDayConfirm)) return
    onTrip((tr) => ({ ...tr, days: tr.days.filter((_, i) => i !== idx) }))
    setDayIndex(Math.max(0, idx - 1))
  }

  const addStop = () => {
    const prev = day.stops[day.stops.length - 1]
    const start = prev ? addMinutes(prev.start, 60) : '09:00'
    const s: Stop = {
      id: uid('s'),
      category: 'sight',
      title: '',
      start,
      end: '',
      mapUrl: '',
      hours: '',
      fee: '',
      notes: '',
      food: [],
    }
    updateDay((d) => ({ ...d, stops: [...d.stops, s] }))
    setEditing(s.id)
  }

  const move = (i: number, dir: -1 | 1) =>
    updateDay((d) => {
      const stops = [...d.stops]
      const j = i + dir
      if (j < 0 || j >= stops.length) return d
      ;[stops[i], stops[j]] = [stops[j], stops[i]]
      return { ...d, stops }
    })

  const remove = (id: string) => updateDay((d) => ({ ...d, stops: d.stops.filter((s) => s.id !== id) }))

  return (
    <section>
      {/* Day tabs */}
      <div className="flex items-end gap-5 overflow-x-auto border-b border-line [scrollbar-width:none]">
        {trip.days.map((d, i) => (
          <button
            key={d.id}
            onClick={() => {
              setDayIndex(i)
              setEditing(null)
            }}
            className={`-mb-px shrink-0 border-b pb-2 text-left transition-colors ${
              i === idx ? 'border-ink text-ink' : 'border-transparent text-mute hover:text-ink'
            }`}
          >
            <span className="num block text-[12px] tracking-wider">DAY {i + 1}</span>
          </button>
        ))}
        <button onClick={addDay} className="-mb-px shrink-0 border-b border-transparent pb-2 text-mute hover:text-ink" title={t.addDay} aria-label={t.addDay}>
          <Plus {...ICON} />
        </button>
      </div>

      {day ? (
        <>
          {/* Day heading */}
          <div className="mt-7 mb-2 flex items-baseline gap-4">
            <label className="relative shrink-0 cursor-pointer">
              <span className="num text-[12px] text-mute hover:text-ink">{formatDate(day.date, lang)}</span>
              <input
                type="date"
                value={day.date}
                onChange={(e) => e.target.value && updateDay((d) => ({ ...d, date: e.target.value }))}
                onClick={(e) => e.currentTarget.showPicker?.()}
                aria-label={t.date}
                className="absolute inset-0 cursor-pointer opacity-0"
              />
            </label>
            <input
              value={day.title}
              onChange={(e) => updateDay((d) => ({ ...d, title: e.target.value }))}
              placeholder={t.dayTitle}
              className="min-w-0 flex-1 bg-transparent font-serif text-[20px] font-semibold outline-none placeholder:text-line"
            />
            {!day.photo && <PhotoPicker label={t.addPhoto} maxEdge={1000} onPick={(v) => updateDay((d) => ({ ...d, photo: v }))} />}
            {trip.days.length > 1 && (
              <button onClick={removeDay} className="text-mute hover:text-ink" title={t.removeDay} aria-label={t.removeDay}>
                <X {...ICON} />
              </button>
            )}
          </div>

          {day.photo && (
            <div className="mb-5">
              <PhotoBlock src={day.photo} ratio="16 / 9" trip={trip} onTrip={onTrip} onChange={(v) => updateDay((d) => ({ ...d, photo: v }))} />
            </div>
          )}

          {/* Timetable */}
          <ol className="border-t border-line">
            {day.stops.length === 0 && <li className="py-10 text-[13px] text-mute">{t.noStops}</li>}
            {day.stops.map((s, i) => (
              <StopRow
                key={s.id}
                destination={trip.destination}
                stop={s}
                first={i === 0}
                last={i === day.stops.length - 1}
                editing={editing === s.id}
                onToggle={() => setEditing(editing === s.id ? null : s.id)}
                onChange={(fn) => updateStop(s.id, fn)}
                onMove={(dir) => move(i, dir)}
                onRemove={() => remove(s.id)}
              />
            ))}
          </ol>

          <button onClick={addStop} className="mt-4 flex items-center gap-1.5 text-[13px] text-mute hover:text-ink">
            <Plus {...ICON} />
            {t.addStop}
          </button>
        </>
      ) : (
        <p className="py-10 text-[13px] text-mute">{t.noStops}</p>
      )}
    </section>
  )
}

/* ------------------------------------------------------------------ */

interface RowProps {
  destination: string
  stop: Stop
  first: boolean
  last: boolean
  editing: boolean
  onToggle: () => void
  onChange: (fn: (s: Stop) => Stop) => void
  onMove: (dir: -1 | 1) => void
  onRemove: () => void
}

function StopRow({ destination, stop, first, last, editing, onToggle, onChange, onMove, onRemove }: RowProps) {
  const { t } = useI18n()
  const [foodOpen, setFoodOpen] = useState(false)
  const set = <K extends keyof Stop>(k: K, v: Stop[K]) => onChange((s) => ({ ...s, [k]: v }))
  const meta = [stop.hours, stop.fee ? feeLabel(t, stop.fee) : ''].filter(Boolean)
  const notes = stop.notes.split('\n').map((l) => l.trim()).filter(Boolean)

  return (
    <li className="group border-b border-line">
      {stop.leg && <LegConnector leg={stop.leg} />}
      <div className="grid grid-cols-[3.75rem_1fr] gap-x-4 py-5 sm:grid-cols-[5.5rem_1fr] sm:gap-x-6">
      {/* Time column */}
      <div className="pt-0.5">
        <div className="num text-[15px] leading-none text-ink sm:text-[17px]">{stop.start || '--:--'}</div>
        {stop.end && <div className="num mt-1.5 text-[11px] text-mute">–{stop.end}</div>}
      </div>

      {/* Body column */}
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="label mb-1">{categoryLabel(t, stop.category)}</div>
            <button onClick={onToggle} className="text-left font-serif text-[17px] leading-snug font-medium hover:underline hover:decoration-line hover:underline-offset-4">
              {stop.title || <span className="text-mute">{t.place}</span>}
            </button>
          </div>
          <div className="flex shrink-0 items-center gap-1 text-mute opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100">
            <button onClick={() => onMove(-1)} disabled={first} className="p-1 hover:text-ink" title={t.moveUp} aria-label={t.moveUp}>
              <ChevronUp {...ICON} />
            </button>
            <button onClick={() => onMove(1)} disabled={last} className="p-1 hover:text-ink" title={t.moveDown} aria-label={t.moveDown}>
              <ChevronDown {...ICON} />
            </button>
            <button onClick={onToggle} className="px-1 text-[11px] hover:text-ink">
              {editing ? t.done : t.edit}
            </button>
          </div>
        </div>

        {(meta.length > 0 || stop.mapUrl) && (
          <div className="num mt-2 flex flex-wrap items-center gap-x-3 text-[11.5px] text-mute">
            {meta.map((m, i) => (
              <span key={i} className="flex items-center gap-3">
                {i > 0 && <span className="text-line">/</span>}
                {m}
              </span>
            ))}
            {stop.mapUrl && (
              <a href={stop.mapUrl} target="_blank" rel="noreferrer" className="link">
                {t.openMap} ↗
              </a>
            )}
          </div>
        )}

        {notes.length > 0 && !editing && (
          <div className="mt-3 border-l-2 border-line pl-3 text-[12.5px] leading-relaxed text-mute">
            {notes.map((n, i) => (
              <p key={i}>{n}</p>
            ))}
          </div>
        )}

        {editing && <StopEditor stop={stop} set={set} onRemove={onRemove} />}

        {stop.category !== 'transit' && stop.category !== 'stay' && (
          <NearbyFood
            stop={stop}
            destination={destination}
            open={foodOpen || editing}
            onToggle={() => setFoodOpen((v) => !v)}
            onChange={onChange}
          />
        )}
      </div>
      </div>
    </li>
  )
}

/** Thin band above a stop showing how to get there, with a line-drawn figure. */
function LegConnector({ leg }: { leg: NonNullable<Stop['leg']> }) {
  const { t } = useI18n()
  return (
    <div className="grid grid-cols-[3.75rem_1fr] gap-x-4 pt-3 text-mute sm:grid-cols-[5.5rem_1fr] sm:gap-x-6">
      <div className="flex justify-start">
        <span className="ml-[1.1rem] h-full border-l border-dashed border-line" />
      </div>
      <div className="flex items-center gap-2.5">
        <Figure mode={leg.mode} size={22} className="shrink-0 text-ink/70" />
        <div className="min-w-0 leading-tight">
          <div className="num text-[11.5px] text-ink/80">{legSummary(t, leg)}</div>
          {leg.route && <div className="truncate text-[11px]">{leg.route}</div>}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function StopEditor({ stop, set, onRemove }: { stop: Stop; set: <K extends keyof Stop>(k: K, v: Stop[K]) => void; onRemove: () => void }) {
  const { t } = useI18n()
  return (
    <div className="mt-4 space-y-4">
      <div className="flex flex-wrap gap-x-4 gap-y-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            onClick={() => set('category', c)}
            className={`text-[12px] ${stop.category === c ? 'text-ink underline decoration-1 underline-offset-4' : 'text-mute hover:text-ink'}`}
          >
            {categoryLabel(t, c)}
          </button>
        ))}
      </div>
      <LegEditor stop={stop} set={set} />
      <Field label={t.place}>
        <input className="field font-serif text-[15px]" value={stop.title} onChange={(e) => set('title', e.target.value)} autoFocus={!stop.title} />
      </Field>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Field label={t.start}>
          <input type="time" className="field num" value={stop.start} onChange={(e) => set('start', e.target.value)} />
        </Field>
        <Field label={t.end}>
          <input type="time" className="field num" value={stop.end} onChange={(e) => set('end', e.target.value)} />
        </Field>
        <Field label={t.hours}>
          <input className="field num" value={stop.hours} placeholder="06:00–18:00" onChange={(e) => set('hours', e.target.value)} />
        </Field>
        <Field label={t.fee}>
          <input className="field num" value={stop.fee} placeholder="¥400 / Free" onChange={(e) => set('fee', e.target.value)} />
        </Field>
      </div>
      <Field label={t.mapLink}>
        <input className="field num text-[12px]" value={stop.mapUrl} placeholder="https://maps.app.goo.gl/…" onChange={(e) => set('mapUrl', e.target.value)} />
      </Field>
      <Field label={t.notes}>
        <textarea
          className="field resize-none border-l-2 border-b-0 border-line pl-3 text-[13px] leading-relaxed focus:border-ink"
          rows={Math.max(2, stop.notes.split('\n').length)}
          value={stop.notes}
          placeholder={t.notesPlaceholder}
          onChange={(e) => set('notes', e.target.value)}
        />
      </Field>
      <div className="flex justify-end">
        <button onClick={onRemove} className="text-[12px] text-mute underline decoration-line underline-offset-4 hover:text-ink">
          {t.delete}
        </button>
      </div>
    </div>
  )
}

function LegEditor({ stop, set }: { stop: Stop; set: <K extends keyof Stop>(k: K, v: Stop[K]) => void }) {
  const { t } = useI18n()
  const leg = stop.leg
  const pick = (mode: LegMode | null) =>
    set('leg', mode ? { mode, minutes: leg?.minutes ?? 10, meters: leg?.meters ?? 0, route: leg?.route ?? '', fare: leg?.fare ?? '' } : undefined)
  const patch = (p: Partial<NonNullable<Stop['leg']>>) => leg && set('leg', { ...leg, ...p })
  return (
    <div className="border-l-2 border-line pl-3">
      <span className="label">{t.legTitle}</span>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
        <button onClick={() => pick(null)} className={`text-[12px] ${!leg ? 'text-ink underline decoration-1 underline-offset-4' : 'text-mute hover:text-ink'}`}>
          {t.legNone}
        </button>
        {MODES.map((m) => (
          <button
            key={m}
            onClick={() => pick(m)}
            className={`flex items-center gap-1 text-[12px] ${leg?.mode === m ? 'text-ink underline decoration-1 underline-offset-4' : 'text-mute hover:text-ink'}`}
          >
            <Figure mode={m} size={16} />
            {legModeLabel(t, m)}
          </button>
        ))}
      </div>
      {leg && (
        <div className="mt-3 grid grid-cols-3 gap-4 sm:grid-cols-[5rem_6rem_1fr_5rem]">
          <Field label={t.legMinutes}>
            <input type="number" min="0" className="field num" value={leg.minutes || ''} onChange={(e) => patch({ minutes: Number(e.target.value) || 0 })} />
          </Field>
          <Field label={t.legMeters}>
            <input type="number" min="0" step="50" className="field num" value={leg.meters || ''} onChange={(e) => patch({ meters: Number(e.target.value) || 0 })} />
          </Field>
          <Field label={t.legFare}>
            <input className="field num" value={leg.fare} placeholder="¥220" onChange={(e) => patch({ fare: e.target.value })} />
          </Field>
          <div className="col-span-3 sm:col-span-1 sm:col-start-3 sm:row-start-1">
            <Field label={t.legRoute}>
              <input className="field text-[13px]" value={leg.route} placeholder="Keihan Line  Gion-Shijo → Fushimi-Inari" onChange={(e) => patch({ route: e.target.value })} />
            </Field>
          </div>
        </div>
      )}
    </div>
  )
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

/* ------------------------------------------------------------------ */

function NearbyFood({
  stop,
  destination,
  open,
  onToggle,
  onChange,
}: {
  stop: Stop
  destination: string
  open: boolean
  onToggle: () => void
  onChange: (fn: (s: Stop) => Stop) => void
}) {
  const { t, lang } = useI18n()
  const q = `${stop.title} ${t.foodKeyword}`.trim()
  const links = [
    { label: 'Google Maps', href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}` },
    { label: 'Tabelog', href: `https://tabelog.com/rstLst/?sw=${encodeURIComponent(stop.title)}` },
    { label: t.xhsLabel, href: `https://www.xiaohongshu.com/search_result?keyword=${encodeURIComponent(q)}` },
    ...(lang === 'zh' ? [{ label: '点评', href: `https://www.dianping.com/search/keyword/0/0_${encodeURIComponent(q)}` }] : []),
  ]

  const setFood = (fn: (f: FoodNote[]) => FoodNote[]) => onChange((s) => ({ ...s, food: fn(s.food) }))

  return (
    <div className="mt-3">
      <button onClick={onToggle} className="text-[12px] text-mute hover:text-ink">
        {t.nearbyFood}
        {stop.food.length > 0 && <span className="num ml-1.5">({stop.food.length})</span>}
        <span className="ml-1.5">{open ? '−' : '+'}</span>
      </button>

      {open && (
        <div className="mt-2 border-t border-dashed border-line pt-2">
          {stop.food.length === 0 && <p className="text-[12px] text-mute/80">{t.nearbyFoodHint}</p>}
          <ul>
            {stop.food.map((f) => (
              <li key={f.id} className="grid grid-cols-[1fr_4.5rem_auto] items-baseline gap-x-3 border-b border-line/70 py-1.5 sm:grid-cols-[1.2fr_5rem_1fr_auto]">
                <input
                  value={f.name}
                  placeholder={t.foodName}
                  onChange={(e) => setFood((list) => list.map((x) => (x.id === f.id ? { ...x, name: e.target.value } : x)))}
                  className="min-w-0 bg-transparent text-[13px] outline-none"
                />
                <input
                  value={f.price}
                  placeholder={t.foodPrice}
                  onChange={(e) => setFood((list) => list.map((x) => (x.id === f.id ? { ...x, price: e.target.value } : x)))}
                  className="num min-w-0 bg-transparent text-right text-[12px] text-mute outline-none"
                />
                <input
                  value={f.dish}
                  placeholder={t.foodDish}
                  onChange={(e) => setFood((list) => list.map((x) => (x.id === f.id ? { ...x, dish: e.target.value } : x)))}
                  className="col-span-2 col-start-1 row-start-2 min-w-0 bg-transparent text-[12px] text-mute outline-none sm:col-span-1 sm:col-start-auto sm:row-start-auto"
                />
                <button
                  onClick={() => setFood((list) => list.filter((x) => x.id !== f.id))}
                  className="row-span-2 self-center text-mute hover:text-ink sm:row-span-1"
                  aria-label={t.delete}
                >
                  <X size={12} strokeWidth={1.25} />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
            <button
              onClick={() => setFood((list) => [...list, { id: uid('f'), name: '', price: '', dish: '' }])}
              className="flex items-center gap-1 text-mute hover:text-ink"
            >
              <Plus size={12} strokeWidth={1.25} />
              {t.addFood}
            </button>
            <span className="h-3 w-px bg-line" />
            <span className="label">{t.searchOn}</span>
            {links.map((l) => (
              <a key={l.label} href={l.href} target="_blank" rel="noreferrer" className="link num text-[11.5px]">
                {l.label} ↗
              </a>
            ))}
          </div>
          <NearbySearch
            stop={stop}
            destination={destination}
            onAdd={(p) => setFood((list) => [...list, { id: uid('f'), name: p.name, price: '', dish: p.cuisine }])}
          />
        </div>
      )}
    </div>
  )
}

/* ------------------------------------------------------------------ */

type SearchState = 'idle' | 'loading' | 'done' | 'error' | 'noplace'

/** Restaurants near a stop from OpenStreetMap (Nominatim + Overpass), no key needed. */
function NearbySearch({ stop, destination, onAdd }: { stop: Stop; destination: string; onAdd: (p: NearbyPlace) => void }) {
  const { t, lang } = useI18n()
  const [state, setState] = useState<SearchState>('idle')
  const [places, setPlaces] = useState<NearbyPlace[]>([])
  const kindLabel = { restaurant: t.kindRestaurant, cafe: t.kindCafe, fast_food: t.kindFastFood }
  const added = new Set(stop.food.map((f) => f.name.toLowerCase()))

  const search = async () => {
    setState('loading')
    try {
      const origin =
        coordsFromMapUrl(stop.mapUrl) ??
        (await geocode(`${stop.title}, ${destination}`, lang)) ??
        (await geocode(stop.title, lang))
      if (!origin) return setState('noplace')
      const found = await findNearbyFood(origin, lang, { radius: 600, limit: 10 })
      setPlaces(found)
      setState('done')
    } catch {
      setState('error')
    }
  }

  return (
    <div className="mt-3">
      <button onClick={search} disabled={state === 'loading' || !stop.title} className="btn-line">
        {state === 'loading' ? t.searching : t.findNearby}
      </button>
      {state === 'noplace' && <p className="mt-2 text-[12px] text-accent">{t.nearbyNoPlace}</p>}
      {state === 'error' && <p className="mt-2 text-[12px] text-accent">{t.nearbyError}</p>}
      {state === 'done' && places.length === 0 && <p className="mt-2 text-[12px] text-mute">{t.nearbyNone}</p>}
      {state === 'done' && places.length > 0 && (
        <>
          <ul className="mt-3 border-t border-line">
            {places.map((p) => {
              const isAdded = added.has(p.name.toLowerCase())
              return (
                <li key={p.id} className="grid grid-cols-[1fr_auto] items-baseline gap-x-3 border-b border-line py-2">
                  <div className="min-w-0">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.name} ${destination}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-serif text-[14px] hover:underline hover:decoration-line hover:underline-offset-4"
                    >
                      {p.name}
                    </a>
                    <div className="num mt-0.5 flex flex-wrap gap-x-2 text-[11px] text-mute">
                      <span>{kindLabel[p.kind]}{p.cuisine && ` · ${p.cuisine}`}</span>
                      <span className="flex items-center gap-1">
                        <Figure mode="walk" size={13} />
                        {p.walkMinutes}{t.minutesUnit === 'min' ? ' min' : t.minutesUnit} · {formatMeters(p.meters)}
                      </span>
                      {p.openingHours && <span className="truncate">{p.openingHours}</span>}
                    </div>
                  </div>
                  <button onClick={() => onAdd(p)} disabled={isAdded} className="text-[12px] text-mute hover:text-ink">
                    {isAdded ? t.added : `+ ${t.addShort}`}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="num mt-2 text-[10px] text-mute">© OpenStreetMap contributors</p>
        </>
      )}
    </div>
  )
}
