import { useMemo, useState } from 'react'
import { Plus, X } from 'lucide-react'
import type { Currency, Expense, SplitMode, Trip } from '../types'
import { useI18n } from '../i18n'
import { customSum, expenseShares, isCustomValid, settle, settleCurrency, settleMoney, settleSigned, toJPY } from '../utils/settlement'
import { formatDotDate, formatMoney, uid } from '../utils/format'
import { settlementText } from '../utils/exportText'
import { copyText } from '../utils/share'
import { Field } from './Itinerary'

const ICON = { size: 14, strokeWidth: 1.25 } as const
const CURRENCIES: Currency[] = ['JPY', 'CNY', 'USD']

interface Props {
  trip: Trip
  onTrip: (fn: (t: Trip) => Trip) => void
}

export default function Ledger({ trip, onTrip }: Props) {
  const { t } = useI18n()
  const [editing, setEditing] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [notice, setNotice] = useState('')
  const result = useMemo(() => settle(trip), [trip])
  const nameOf = (id: string) => trip.members.find((m) => m.id === id)?.name ?? '?'

  const flash = (msg: string) => {
    setNotice(msg)
    window.setTimeout(() => setNotice(''), 1800)
  }

  const addMember = () => {
    const name = newName.trim()
    if (!name) return
    onTrip((tr) => ({ ...tr, members: [...tr.members, { id: uid('m'), name }] }))
    setNewName('')
  }

  const removeMember = (id: string) => {
    const used = trip.expenses.some(
      (e) => e.payerId === id || (e.mode === 'selected' && e.participants.includes(id)) || (e.mode === 'custom' && e.custom[id]),
    )
    if (used) return flash(t.removeMemberBlocked)
    onTrip((tr) => ({
      ...tr,
      members: tr.members.filter((m) => m.id !== id),
      expenses: tr.expenses.map((e) => ({ ...e, participants: e.participants.filter((p) => p !== id) })),
    }))
  }

  const updateExpense = (id: string, fn: (e: Expense) => Expense) =>
    onTrip((tr) => ({ ...tr, expenses: tr.expenses.map((e) => (e.id === id ? fn(e) : e)) }))

  const addExpense = () => {
    const ids = trip.members.map((m) => m.id)
    const last = trip.expenses[trip.expenses.length - 1]
    const e: Expense = {
      id: uid('e'),
      title: '',
      amount: 0,
      currency: 'JPY',
      payerId: ids[0] ?? '',
      date: last?.date ?? trip.days[0]?.date ?? new Date().toISOString().slice(0, 10),
      mode: 'equal',
      participants: ids,
      custom: {},
    }
    onTrip((tr) => ({ ...tr, expenses: [...tr.expenses, e] }))
    setEditing(e.id)
  }

  const copy = async () => {
    await copyText(settlementText(trip, result, t))
    flash(t.copied)
  }

  const sorted = [...trip.expenses].sort((a, b) => a.date.localeCompare(b.date))

  return (
    <section className="space-y-14">
      {/* Members */}
      <div>
        <h2 className="label mb-3">{t.members}</h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-line py-3">
          {trip.members.map((m) => (
            <span key={m.id} className="group flex items-center gap-1">
              <input
                value={m.name}
                size={Math.max(2, m.name.length)}
                onChange={(e) =>
                  onTrip((tr) => ({ ...tr, members: tr.members.map((x) => (x.id === m.id ? { ...x, name: e.target.value } : x)) }))
                }
                className="bg-transparent font-serif text-[16px] outline-none"
              />
              <button onClick={() => removeMember(m.id)} className="text-mute opacity-40 group-hover:opacity-100 hover:text-ink" aria-label={t.delete}>
                <X size={12} strokeWidth={1.25} />
              </button>
            </span>
          ))}
          <span className="flex items-center gap-1">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addMember()}
              placeholder={t.memberName}
              className="w-20 border-b border-dashed border-line bg-transparent text-[13px] outline-none focus:border-ink"
            />
            <button onClick={addMember} className="text-mute hover:text-ink" aria-label={t.addMember}>
              <Plus {...ICON} />
            </button>
          </span>
        </div>
        {notice === t.removeMemberBlocked && <p className="mt-2 text-[12px] text-accent">{notice}</p>}
      </div>

      {/* Ledger */}
      <div>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="label">{t.ledger}</h2>
          <div className="num flex items-center gap-3 text-[11px] text-mute" title={t.ratesHint}>
            <span className="label">{t.rates}</span>
            <span>
              JPY <span className="text-ink">1</span> <span className="text-mute/70">({t.baseCurrency})</span>
            </span>
            {(['CNY', 'USD'] as const).map((c) => (
              <label key={c} className="flex items-center gap-1">
                <span>{c}</span>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={trip.rates[c]}
                  onChange={(e) => onTrip((tr) => ({ ...tr, rates: { ...tr.rates, [c]: Number(e.target.value) || 0 } }))}
                  className="w-12 border-b border-line bg-transparent text-right text-ink outline-none focus:border-ink"
                />
              </label>
            ))}
          </div>
        </div>

        <ul className="border-t border-ink">
          {sorted.length === 0 && <li className="py-8 text-[13px] text-mute">{t.noExpenses}</li>}
          {sorted.map((e) => (
            <ExpenseRow
              key={e.id}
              expense={e}
              trip={trip}
              nameOf={nameOf}
              editing={editing === e.id}
              onToggle={() => setEditing(editing === e.id ? null : e.id)}
              onChange={(fn) => updateExpense(e.id, fn)}
              onRemove={() => onTrip((tr) => ({ ...tr, expenses: tr.expenses.filter((x) => x.id !== e.id) }))}
            />
          ))}
        </ul>
        <button onClick={addExpense} className="mt-4 flex items-center gap-1.5 text-[13px] text-mute hover:text-ink">
          <Plus {...ICON} />
          {t.addExpense}
        </button>
      </div>

      {/* Receipt */}
      <div className="mx-auto max-w-md border border-line px-6 py-7 sm:px-8">
        <div className="text-center">
          <div className="label">{t.receipt}</div>
          <div className="mt-1 font-serif text-[18px] font-semibold">{trip.title}</div>
          <div className="mt-3 flex items-center justify-center gap-3 text-[11px]">
            <span className="label">{t.settleIn}</span>
            {CURRENCIES.map((c) => (
              <button
                key={c}
                onClick={() => onTrip((tr) => ({ ...tr, settleCurrency: c }))}
                className={`num ${settleCurrency(trip) === c ? 'text-ink underline decoration-1 underline-offset-4' : 'text-mute hover:text-ink'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-6 border-t border-dashed border-line pt-4">
          <Line label={t.total} value={settleMoney(trip, result.total)} strong />
          <Line label={`${t.perHead} / ${trip.members.length}`} value={settleMoney(trip, result.perHead)} />
        </div>

        <table className="num mt-5 w-full border-t border-dashed border-line text-[12px]">
          <thead>
            <tr className="text-mute">
              <th className="pt-4 pb-2 text-left font-normal" />
              <th className="pt-4 pb-2 text-right font-normal">{t.paid}</th>
              <th className="pt-4 pb-2 text-right font-normal">{t.owes}</th>
              <th className="pt-4 pb-2 text-right font-normal">{t.net}</th>
            </tr>
          </thead>
          <tbody>
            {result.balances.map((b) => (
              <tr key={b.memberId}>
                <td className="py-1 font-sans text-[13px]">{nameOf(b.memberId)}</td>
                <td className="py-1 text-right">{settleMoney(trip, b.paid)}</td>
                <td className="py-1 text-right text-mute">{settleMoney(trip, b.owed)}</td>
                <td className={`py-1 text-right ${b.net < 0 ? 'text-accent' : ''}`}>{settleSigned(trip, b.net)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-5 border-t border-dashed border-line pt-4">
          <div className="label mb-2">
            {t.transfers} <span className="num">· {result.transfers.length}</span>
          </div>
          {result.transfers.length === 0 ? (
            <p className="text-[13px] text-mute">{t.allSettled}</p>
          ) : (
            <ul className="space-y-1.5">
              {result.transfers.map((tr, i) => (
                <li key={i} className="num grid grid-cols-[minmax(3.5rem,auto)_1.5rem_minmax(3.5rem,auto)_1fr] items-baseline gap-x-2 text-[14px]">
                  <span className="font-sans">{nameOf(tr.from)}</span>
                  <span className="text-mute">→</span>
                  <span className="font-sans">{nameOf(tr.to)}</span>
                  <span className="text-right">{settleMoney(trip, tr.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-7 flex items-center justify-between border-t border-dashed border-line pt-4">
          <span className="num text-[10px] text-mute">JPY · CNY {trip.rates.CNY} · USD {trip.rates.USD}</span>
          <button onClick={copy} className="btn-line">
            {notice === t.copied ? t.copied : t.copySettlement}
          </button>
        </div>
      </div>
    </section>
  )
}

function Line({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-baseline justify-between py-1">
      <span className="text-[12px] text-mute">{label}</span>
      <span className={`num ${strong ? 'text-[22px]' : 'text-[14px]'}`}>{value}</span>
    </div>
  )
}

/* ------------------------------------------------------------------ */

interface RowProps {
  expense: Expense
  trip: Trip
  nameOf: (id: string) => string
  editing: boolean
  onToggle: () => void
  onChange: (fn: (e: Expense) => Expense) => void
  onRemove: () => void
}

function ExpenseRow({ expense: e, trip, nameOf, editing, onToggle, onChange, onRemove }: RowProps) {
  const { t } = useI18n()
  const set = <K extends keyof Expense>(k: K, v: Expense[K]) => onChange((x) => ({ ...x, [k]: v }))
  const valid = isCustomValid(e)
  const modeLabel: Record<SplitMode, string> = { equal: t.splitEqual, selected: t.splitSelected, custom: t.splitCustom }
  const shares = expenseShares(e, trip.members)
  const sharers = Object.keys(shares).map(nameOf).join(', ')

  return (
    <li className="border-b border-line">
      <button onClick={onToggle} className="grid w-full grid-cols-[3.25rem_1fr_auto] items-baseline gap-x-3 py-3 text-left sm:grid-cols-[4.5rem_1fr_auto]">
        <span className="num text-[11px] text-mute">{formatDotDate(e.date).slice(5)}</span>
        <span className="min-w-0">
          <span className="block truncate text-[14px]">{e.title || <span className="text-mute">{t.item}</span>}</span>
          <span className="mt-0.5 block truncate text-[11.5px] text-mute">
            {nameOf(e.payerId)} · {modeLabel[e.mode]}
            {e.mode !== 'equal' && sharers ? ` (${sharers})` : ''}
            {!valid && <span className="text-accent"> · {t.customRemaining}</span>}
          </span>
        </span>
        <span className="text-right">
          <span className="num block text-[14px]">{formatMoney(e.amount, e.currency)}</span>
          {e.currency !== 'JPY' && (
            <span className="num block text-[10.5px] text-mute">≈ {formatMoney(Math.round(toJPY(e.amount, e.currency, trip.rates)))}</span>
          )}
        </span>
      </button>

      {editing && (
        <div className="space-y-4 pb-5 pl-0 sm:pl-[5.25rem]">
          <Field label={t.item}>
            <input className="field" value={e.title} onChange={(ev) => set('title', ev.target.value)} autoFocus={!e.title} />
          </Field>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label={t.amount}>
              <input
                type="number"
                min="0"
                step={e.currency === 'JPY' ? 1 : 0.01}
                className="field num"
                value={e.amount || ''}
                onChange={(ev) => set('amount', Number(ev.target.value) || 0)}
              />
            </Field>
            <Field label={t.currency}>
              <select className="field num" value={e.currency} onChange={(ev) => set('currency', ev.target.value as Currency)}>
                {CURRENCIES.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label={t.paidBy}>
              <select className="field" value={e.payerId} onChange={(ev) => set('payerId', ev.target.value)}>
                {trip.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t.date}>
              <input type="date" className="field num" value={e.date} onChange={(ev) => set('date', ev.target.value)} />
            </Field>
          </div>

          <div>
            <span className="label">{t.split}</span>
            <div className="mt-1 flex gap-4">
              {(['equal', 'selected', 'custom'] as SplitMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() =>
                    onChange((x) => ({
                      ...x,
                      mode: m,
                      participants: x.participants.length ? x.participants : trip.members.map((p) => p.id),
                      custom:
                        m === 'custom' && Object.keys(x.custom).length === 0
                          ? Object.fromEntries(trip.members.map((p) => [p.id, 0]))
                          : x.custom,
                    }))
                  }
                  className={`text-[12px] ${e.mode === m ? 'text-ink underline decoration-1 underline-offset-4' : 'text-mute hover:text-ink'}`}
                >
                  {modeLabel[m]}
                </button>
              ))}
            </div>

            {e.mode === 'selected' && (
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                {trip.members.map((m) => {
                  const on = e.participants.includes(m.id)
                  return (
                    <label key={m.id} className="flex cursor-pointer items-center gap-2 text-[13px]">
                      <span className={`flex h-3.5 w-3.5 items-center justify-center border ${on ? 'border-ink bg-ink' : 'border-mute'}`}>
                        {on && <span className="h-1.5 w-1.5 bg-paper" />}
                      </span>
                      <input
                        type="checkbox"
                        className="sr-only"
                        checked={on}
                        onChange={() =>
                          set('participants', on ? e.participants.filter((p) => p !== m.id) : [...e.participants, m.id])
                        }
                      />
                      {m.name}
                    </label>
                  )
                })}
              </div>
            )}

            {e.mode === 'custom' && (
              <div className="mt-3 max-w-xs">
                {trip.members.map((m) => (
                  <label key={m.id} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                    <span className="text-[13px]">{m.name}</span>
                    <input
                      type="number"
                      min="0"
                      step={e.currency === 'JPY' ? 1 : 0.01}
                      value={e.custom[m.id] || ''}
                      placeholder="0"
                      onChange={(ev) => set('custom', { ...e.custom, [m.id]: Number(ev.target.value) || 0 })}
                      className="num w-24 bg-transparent text-right text-[13px] outline-none"
                    />
                  </label>
                ))}
                <div className={`num mt-2 flex justify-between text-[11.5px] ${valid ? 'text-mute' : 'text-accent'}`}>
                  <span>{valid ? t.customOk : t.customRemaining}</span>
                  <span>
                    {formatMoney(customSum(e), e.currency)} / {formatMoney(e.amount, e.currency)}
                    {!valid && ` (${formatMoney(e.amount - customSum(e), e.currency)})`}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-4">
            <button onClick={onRemove} className="text-[12px] text-mute underline decoration-line underline-offset-4 hover:text-ink">
              {t.delete}
            </button>
            <button onClick={onToggle} className="btn-line">
              {t.done}
            </button>
          </div>
        </div>
      )}
    </li>
  )
}
