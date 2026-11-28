import type { Expense, Stop, Trip } from '../types'

export type BookletPage =
  | { kind: 'cover' }
  | { kind: 'day'; dayIndex: number; stops: Stop[]; part: number; parts: number }
  | { kind: 'ledger'; expenses: Expense[]; summary: boolean; part: number; parts: number }
  | { kind: 'packing'; items: string[]; part: number; parts: number }
  | { kind: 'memo' }
  | { kind: 'back' }

/**
 * Rendered heights (px) of every block that can land on a page, measured
 * off-screen at print size. Pagination packs blocks by these numbers, so a
 * page never runs into its footer whatever the language or text length.
 */
export interface Metrics {
  /** Usable body height of a page, below the running header. */
  avail: number
  /** Day heading block (incl. photo strip on the first part), per day. */
  dayHead: number[]
  /** Day heading block on continuation pages, per day. */
  dayHeadCont: number[]
  stop: Record<string, number>
  /** Title + rule of the ledger / packing pages. */
  listHead: number
  expense: Record<string, number>
  /** Totals, balances and transfers under the ledger. */
  summary: number
  packRow: number
}

/** Packs item heights into pages; returns index groups and the space left on the last page. */
function fill(heights: number[], head: (part: number) => number, avail: number) {
  const pages: number[][] = []
  let cur: number[] = []
  let used = head(0)
  heights.forEach((h, i) => {
    if (cur.length && used + h > avail) {
      pages.push(cur)
      cur = []
      used = head(pages.length)
    }
    cur.push(i)
    used += h
  })
  pages.push(cur)
  return { pages, rest: avail - used }
}

export function sortedExpenses(trip: Trip): Expense[] {
  return [...trip.expenses].sort((a, b) => a.date.localeCompare(b.date))
}

/**
 * Lays out the booklet and pads it to a multiple of 4 pages (saddle-stitch
 * signatures). Filler pages (a blank packing checklist when the trip has none,
 * then memo/stamp pages) go right before the back cover so it stays last.
 */
export function paginate(trip: Trip, m: Metrics): BookletPage[] {
  const body: BookletPage[] = [{ kind: 'cover' }]

  trip.days.forEach((d, dayIndex) => {
    const { pages } = fill(
      d.stops.map((s) => m.stop[s.id] ?? 0),
      (part) => (part === 0 ? m.dayHead[dayIndex] : m.dayHeadCont[dayIndex]) ?? 0,
      m.avail,
    )
    pages.forEach((idx, part) =>
      body.push({ kind: 'day', dayIndex, stops: idx.map((i) => d.stops[i]), part, parts: pages.length }),
    )
  })

  if (trip.expenses.length) {
    const list = sortedExpenses(trip)
    const { pages, rest } = fill(
      list.map((e) => m.expense[e.id] ?? 0),
      () => m.listHead,
      m.avail,
    )
    const groups = pages.map((idx) => idx.map((i) => list[i]))
    if (m.summary > rest) groups.push([])
    groups.forEach((expenses, part) =>
      body.push({ kind: 'ledger', expenses, summary: part === groups.length - 1, part, parts: groups.length }),
    )
  }

  const rowsPerPage = Math.max(1, Math.floor((m.avail - m.listHead) / Math.max(1, m.packRow)))
  if (trip.packing.length) {
    const { pages, rest } = fill(
      trip.packing.map(() => m.packRow),
      () => m.listHead,
      m.avail,
    )
    const blanks = Math.max(0, Math.floor(rest / Math.max(1, m.packRow)))
    pages.forEach((idx, part) => {
      const items = idx.map((i) => trip.packing[i])
      if (part === pages.length - 1) items.push(...Array<string>(blanks).fill(''))
      body.push({ kind: 'packing', items, part, parts: pages.length })
    })
  }

  const total = body.length + 1 // + back cover
  const pad = (4 - (total % 4)) % 4
  const fillers: BookletPage[] = []
  for (let i = 0; i < pad; i++) {
    fillers.push(
      i === 0 && !trip.packing.length
        ? { kind: 'packing', items: Array<string>(rowsPerPage).fill(''), part: 0, parts: 1 }
        : { kind: 'memo' },
    )
  }

  return [...body, ...fillers, { kind: 'back' }]
}

/** Groups pages into reader spreads: [1], [2,3], [4,5], ..., [n]. */
export function spreads<T>(pages: T[]): T[][] {
  if (pages.length === 0) return []
  const out: T[][] = [[pages[0]]]
  for (let i = 1; i < pages.length - 1; i += 2) out.push(pages.slice(i, Math.min(i + 2, pages.length - 1)))
  if (pages.length > 1) out.push([pages[pages.length - 1]])
  return out
}
