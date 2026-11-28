import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { Trip } from '../types'
import { useI18n } from '../i18n'

interface Props {
  trip: Trip
  onTrip: (fn: (t: Trip) => Trip) => void
}

/** Editable packing checklist; printed as the "Packing" page of the booklet. */
export default function Packing({ trip, onTrip }: Props) {
  const { t } = useI18n()
  const [draft, setDraft] = useState('')

  const setItem = (i: number, v: string) =>
    onTrip((tr) => ({ ...tr, packing: tr.packing.map((x, j) => (j === i ? v : x)) }))
  const removeItem = (i: number) => onTrip((tr) => ({ ...tr, packing: tr.packing.filter((_, j) => j !== i) }))
  const add = () => {
    const v = draft.trim()
    if (!v) return
    onTrip((tr) => ({ ...tr, packing: [...tr.packing, v] }))
    setDraft('')
  }

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="label">{t.packingList}</h2>
        <span className="num text-[11px] text-mute">{trip.packing.length}</span>
      </div>
      <ul className="border-t border-ink">
        {trip.packing.map((item, i) => (
          <li key={i} className="group flex items-center gap-3 border-b border-line py-2.5">
            <span className="h-3 w-3 shrink-0 border border-mute" aria-hidden />
            <input
              value={item}
              onChange={(e) => setItem(i, e.target.value)}
              onBlur={(e) => !e.target.value.trim() && removeItem(i)}
              aria-label={t.packingList}
              className="min-w-0 flex-1 bg-transparent text-[14px] outline-none"
            />
            <button
              onClick={() => removeItem(i)}
              className="text-mute opacity-40 group-hover:opacity-100 hover:text-ink"
              aria-label={t.delete}
            >
              <X size={13} strokeWidth={1.25} />
            </button>
          </li>
        ))}
        <li className="flex items-center gap-3 border-b border-line py-2.5">
          <span className="h-3 w-3 shrink-0 border border-dashed border-line" aria-hidden />
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && add()}
            placeholder={t.packingPlaceholder}
            className="min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-mute/60"
          />
          <button onClick={add} className="text-mute hover:text-ink" aria-label={t.packingPlaceholder}>
            <Plus size={14} strokeWidth={1.25} />
          </button>
        </li>
      </ul>
      <p className="mt-3 text-[12px] text-mute">{t.packingHint}</p>
    </section>
  )
}
