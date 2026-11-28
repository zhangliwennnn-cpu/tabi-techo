import type { Currency, Expense, Member, Trip } from '../types'
import { formatMoney, formatSigned } from './format'

/** Currency the settlement is shown in (defaults to JPY). */
export function settleCurrency(trip: Trip): Currency {
  return trip.settleCurrency ?? 'JPY'
}

/** Formats a pooled JPY amount in the trip's settlement currency. */
export function settleMoney(trip: Trip, jpy: number): string {
  const c = settleCurrency(trip)
  return formatMoney(c === 'JPY' ? jpy : jpy / (trip.rates[c] || 1), c)
}

export function settleSigned(trip: Trip, jpy: number): string {
  const c = settleCurrency(trip)
  return formatSigned(c === 'JPY' ? jpy : jpy / (trip.rates[c] || 1), c)
}

export interface Transfer {
  from: string
  to: string
  /** JPY, integer */
  amount: number
}

export interface MemberBalance {
  memberId: string
  paid: number
  owed: number
  /** paid - owed (JPY). Positive: should receive. Negative: should pay. */
  net: number
}

export interface Settlement {
  total: number
  perHead: number
  balances: MemberBalance[]
  transfers: Transfer[]
}

export function toJPY(amount: number, currency: Currency, rates: Record<Currency, number>): number {
  return amount * (currency === 'JPY' ? 1 : rates[currency] || 0)
}

/** Sum of custom shares in the expense's own currency. */
export function customSum(e: Expense): number {
  return Object.values(e.custom).reduce((a, b) => a + (Number(b) || 0), 0)
}

/** True when a custom split is internally consistent (within half a minor unit). */
export function isCustomValid(e: Expense): boolean {
  if (e.mode !== 'custom') return true
  const tolerance = e.currency === 'JPY' ? 0.5 : 0.005
  return Math.abs(customSum(e) - e.amount) <= tolerance
}

/** Returns memberId -> share in the expense's own currency. */
export function expenseShares(e: Expense, members: Member[]): Record<string, number> {
  const ids = new Set(members.map((m) => m.id))
  const out: Record<string, number> = {}
  if (e.mode === 'custom') {
    for (const [id, v] of Object.entries(e.custom)) if (ids.has(id) && v) out[id] = Number(v) || 0
    return out
  }
  const people = e.mode === 'equal' ? members.map((m) => m.id) : e.participants.filter((id) => ids.has(id))
  if (people.length === 0) return out
  const each = e.amount / people.length
  for (const id of people) out[id] = each
  return out
}

/**
 * Computes balances and a minimal-ish transfer plan using the classic greedy
 * approach: repeatedly match the largest creditor with the largest debtor.
 * Amounts are settled in whole yen; rounding residue is absorbed by the last match.
 */
export function settle(trip: Trip): Settlement {
  const { members, expenses, rates } = trip
  const paid: Record<string, number> = {}
  const owed: Record<string, number> = {}
  for (const m of members) {
    paid[m.id] = 0
    owed[m.id] = 0
  }
  let total = 0
  for (const e of expenses) {
    const amountJPY = toJPY(e.amount, e.currency, rates)
    if (!(e.payerId in paid)) continue
    total += amountJPY
    paid[e.payerId] += amountJPY
    const shares = expenseShares(e, members)
    for (const [id, share] of Object.entries(shares)) owed[id] += toJPY(share, e.currency, rates)
  }

  const balances: MemberBalance[] = members.map((m) => ({
    memberId: m.id,
    paid: Math.round(paid[m.id]),
    owed: Math.round(owed[m.id]),
    net: Math.round(paid[m.id] - owed[m.id]),
  }))
  // Independent rounding can leave a yen or two of residue; give it to the
  // largest balance so nets always sum to exactly zero.
  const residue = balances.reduce((a, b) => a + b.net, 0)
  if (residue !== 0 && balances.length) {
    const target = balances.reduce((a, b) => (Math.abs(b.net) > Math.abs(a.net) ? b : a))
    target.net -= residue
    target.owed += residue
  }

  const creditors = balances.filter((b) => b.net > 0).map((b) => ({ id: b.memberId, v: b.net }))
  const debtors = balances.filter((b) => b.net < 0).map((b) => ({ id: b.memberId, v: -b.net }))
  const transfers: Transfer[] = []

  while (creditors.length && debtors.length) {
    creditors.sort((a, b) => b.v - a.v)
    debtors.sort((a, b) => b.v - a.v)
    const c = creditors[0]
    const d = debtors[0]
    const amt = Math.min(c.v, d.v)
    if (amt >= 1) transfers.push({ from: d.id, to: c.id, amount: amt })
    c.v -= amt
    d.v -= amt
    if (c.v < 1) creditors.shift()
    if (d.v < 1) debtors.shift()
  }

  return {
    total: Math.round(total),
    perHead: members.length ? Math.round(total / members.length) : 0,
    balances,
    transfers,
  }
}
