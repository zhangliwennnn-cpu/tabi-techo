import type { Stop, Trip } from '../types'

export type BookletPage =
  | { kind: 'cover' }
  | { kind: 'day'; dayIndex: number; stops: Stop[]; part: number; parts: number }
  | { kind: 'ledger' }
  | { kind: 'packing' }
  | { kind: 'memo' }
  | { kind: 'back' }

/** Rough vertical cost of a stop on an A5 page, in "rows". */
function stopWeight(s: Stop): number {
  const notes = s.notes.split('\n').filter((l) => l.trim()).length
  return 1 + notes * 0.3 + (s.food.length ? 0.25 : 0) + (s.leg ? 0.3 : 0)
}

/** ~158mm of usable height on A5 divided by a ~13mm base row. */
const PAGE_CAPACITY = 11

/** Height of a 3:1 day photo strip (~41mm) expressed in rows. */
const PHOTO_ROWS = 3.3

function chunkStops(stops: Stop[], hasPhoto: boolean): Stop[][] {
  const out: Stop[][] = []
  let cur: Stop[] = []
  let w = hasPhoto ? PHOTO_ROWS : 0
  for (const s of stops) {
    const sw = stopWeight(s)
    if (cur.length && w + sw > PAGE_CAPACITY) {
      out.push(cur)
      cur = []
      w = 0
    }
    cur.push(s)
    w += sw
  }
  if (cur.length || out.length === 0) out.push(cur)
  return out
}

/**
 * Lays out the booklet and pads it to a multiple of 4 pages (saddle-stitch
 * signatures). Filler pages (packing checklist, then memo/stamp pages) are
 * inserted right before the back cover so the back cover stays last.
 */
export function paginate(trip: Trip): BookletPage[] {
  const body: BookletPage[] = [{ kind: 'cover' }]
  trip.days.forEach((d, dayIndex) => {
    const chunks = chunkStops(d.stops, !!d.photo)
    chunks.forEach((stops, part) => body.push({ kind: 'day', dayIndex, stops, part, parts: chunks.length }))
  })
  if (trip.expenses.length) body.push({ kind: 'ledger' })

  const total = body.length + 1 // + back cover
  const pad = (4 - (total % 4)) % 4
  const fillers: BookletPage[] = []
  for (let i = 0; i < pad; i++) fillers.push(i === 0 ? { kind: 'packing' } : { kind: 'memo' })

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
