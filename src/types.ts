export type Lang = 'ja' | 'zh' | 'en'
export type ThemeId = 'sumi' | 'washi' | 'aiiro'
export type Category = 'sight' | 'food' | 'transit' | 'stay'
export type Currency = 'JPY' | 'CNY' | 'USD'
export type SplitMode = 'equal' | 'selected' | 'custom'

/** A restaurant the travellers want to try near a stop. */
export interface FoodNote {
  id: string
  name: string
  /** Free-form per-person budget, e.g. "¥1,500". */
  price: string
  /** Signature dish. */
  dish: string
}

export type LegMode = 'walk' | 'train' | 'bus' | 'taxi'

/** How the travellers get to a stop from the previous one. */
export interface Leg {
  mode: LegMode
  minutes: number
  /** Approximate distance in metres (0 = unknown). */
  meters: number
  /** Line / route, e.g. "Keihan Line  Gion-Shijo → Fushimi-Inari". */
  route: string
  /** Fare per person, e.g. "¥220" ("" = none / unknown). */
  fare: string
}

export interface Stop {
  id: string
  /** Leg from the previous stop; absent for the first stop or when unknown. */
  leg?: Leg
  category: Category
  title: string
  /** "HH:MM" */
  start: string
  /** "HH:MM" or "" */
  end: string
  mapUrl: string
  /** Opening hours, e.g. "06:00–18:00" or "24h". */
  hours: string
  /** Admission fee, e.g. "¥400" or "Free". */
  fee: string
  /** Rules & reminders, one per line. */
  notes: string
  food: FoodNote[]
}

export interface Day {
  id: string
  /** ISO date "YYYY-MM-DD" */
  date: string
  /** Short headline for the day, e.g. "Higashiyama". */
  title: string
  stops: Stop[]
  /** Optional representative photo (compressed JPEG data URL). */
  photo?: string
}

export interface Member {
  id: string
  name: string
}

export interface Expense {
  id: string
  title: string
  /** Amount in `currency`, may have decimals for CNY/USD. */
  amount: number
  currency: Currency
  payerId: string
  /** ISO date "YYYY-MM-DD" */
  date: string
  mode: SplitMode
  /** Member ids sharing the cost (used by `selected`). */
  participants: string[]
  /** memberId -> share amount in `currency` (used by `custom`). */
  custom: Record<string, number>
}

export interface Trip {
  title: string
  destination: string
  days: Day[]
  members: Member[]
  expenses: Expense[]
  /** How many JPY one unit of each currency is worth. JPY is always 1. */
  rates: Record<Currency, number>
  /** Optional cover photo (compressed JPEG data URL). */
  cover?: string
  /** Photo rendering: natural colour or a slightly faded film look. */
  photoTone?: 'natural' | 'film'
  /** Currency the settlement is displayed in (expenses are always pooled in JPY). */
  settleCurrency?: Currency
  /** Packing checklist items shown in the printed booklet. */
  packing: string[]
}

export interface AppState {
  lang: Lang
  theme: ThemeId
  trip: Trip
  /** True while the trip is untouched demo data; language switches then swap the demo copy. */
  isDemo: boolean
}
