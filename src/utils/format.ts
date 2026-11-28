import type { Currency, Lang } from '../types'

const LOCALE: Record<Lang, string> = { ja: 'ja-JP', zh: 'zh-CN', en: 'en-US' }

export const CURRENCY_SYMBOL: Record<Currency, string> = { JPY: '¥', CNY: 'CN¥', USD: '$' }

export function formatMoney(n: number, currency: Currency = 'JPY'): string {
  const digits = currency === 'JPY' ? 0 : 2
  const abs = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return `${n < 0 ? '-' : ''}${CURRENCY_SYMBOL[currency]}${abs}`
}

/** Signed amount: "+¥1,200" / "-CN¥38.10" / "¥0". */
export function formatSigned(n: number, currency: Currency = 'JPY'): string {
  const body = formatMoney(Math.abs(n), currency)
  if (Math.abs(n) < (currency === 'JPY' ? 0.5 : 0.005)) return body
  return `${n > 0 ? '+' : '-'}${body}`
}

function parseISO(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1))
}

/** "4月8日(水)" / "4月8日 周三" / "Wed, Apr 8" */
export function formatDate(iso: string, lang: Lang): string {
  if (!iso) return ''
  const date = parseISO(iso)
  const wd = new Intl.DateTimeFormat(LOCALE[lang], { weekday: 'short', timeZone: 'UTC' }).format(date)
  const m = date.getUTCMonth() + 1
  const d = date.getUTCDate()
  if (lang === 'ja') return `${m}月${d}日(${wd})`
  if (lang === 'zh') return `${m}月${d}日 ${wd}`
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date)
}

/** "2026.04.08" */
export function formatDotDate(iso: string): string {
  return iso ? iso.replaceAll('-', '.') : ''
}

export function addDays(iso: string, n: number): string {
  const d = parseISO(iso)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Adds minutes to "HH:MM", clamped to 23:59. */
export function addMinutes(hhmm: string, mins: number): string {
  const [h, m] = (hhmm || '09:00').split(':').map(Number)
  const t = Math.min(23 * 60 + 59, Math.max(0, (h || 0) * 60 + (m || 0) + mins))
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
}

const WIDE = /[ᄀ-ᅟ⺀-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦]/

/** Monospace display width, counting CJK characters as width 2. */
export function displayWidth(s: string): number {
  let w = 0
  for (const ch of s) w += WIDE.test(ch) ? 2 : 1
  return w
}

/** Pads a string to a display width, counting CJK characters as width 2. */
export function padEnd(s: string, width: number): string {
  return s + ' '.repeat(Math.max(0, width - displayWidth(s)))
}

export function uid(prefix = 'id'): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}
