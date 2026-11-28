import { createContext, useContext } from 'react'
import type { Category, Lang, Leg, LegMode } from './types'
import { en, type Dict } from './i18n.en'
import { ja, zh } from './i18n.locales'

export type { Dict }
export const dicts: Record<Lang, Dict> = { ja, zh, en }

export const LANG_LABEL: Record<Lang, string> = { ja: 'JP', zh: '中', en: 'EN' }
export const HTML_LANG: Record<Lang, string> = { ja: 'ja', zh: 'zh-CN', en: 'en' }

export const I18nContext = createContext<{ t: Dict; lang: Lang }>({ t: en, lang: 'en' })
export const useI18n = () => useContext(I18nContext)

export function categoryLabel(t: Dict, c: Category): string {
  return { sight: t.catSight, food: t.catFood, transit: t.catTransit, stay: t.catStay }[c]
}

export function legModeLabel(t: Dict, m: LegMode): string {
  return { walk: t.modeWalk, train: t.modeTrain, bus: t.modeBus, taxi: t.modeTaxi }[m]
}

export function formatMeters(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${m} m`
}

/** "Walk 12 min · 900 m" / "徒歩 12分 · 900 m" / "Train 15 min · ¥220" */
export function legSummary(t: Dict, leg: Leg): string {
  const parts = [`${legModeLabel(t, leg.mode)} ${leg.minutes}${t.minutesUnit === 'min' ? ' min' : t.minutesUnit}`]
  if (leg.meters > 0) parts.push(formatMeters(leg.meters))
  if (leg.fare) parts.push(leg.fare)
  return parts.join(' · ')
}

/** Display a fee, translating the canonical "Free". */
export function feeLabel(t: Dict, fee: string): string {
  return /^(free|無料|免费)$/i.test(fee.trim()) ? t.free : fee
}
