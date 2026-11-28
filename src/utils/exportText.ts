import type { Lang, Trip } from '../types'
import type { Dict } from '../i18n'
import { feeLabel } from '../i18n'
import { displayWidth, formatDate, formatDotDate, padEnd } from './format'
import { settleMoney, settleSigned, type Settlement } from './settlement'
import { legSummary } from '../i18n'

const SEP = '─'.repeat(12)

/** Builds a plain-text itinerary suitable for LINE / WeChat group chats. */
export function itineraryText(trip: Trip, t: Dict, lang: Lang): string {
  const lines: string[] = [trip.title]

  const dateLineParts: string[] = []
  if (trip.days.length > 0) {
    const first = trip.days[0]
    const last = trip.days[trip.days.length - 1]
    dateLineParts.push(`${formatDotDate(first.date)} – ${formatDotDate(last.date)}`)
  }
  if (trip.destination.trim()) dateLineParts.push(trip.destination)
  const dateLine = dateLineParts.join(' · ')
  if (dateLine) lines.push(dateLine)

  lines.push(SEP)

  const dayBlocks = trip.days.map((day, index) => {
    const dayLines: string[] = []
    const headingParts = [`DAY ${index + 1}`]
    const date = formatDate(day.date, lang)
    if (date) headingParts.push(date)
    if (day.title.trim()) headingParts.push(day.title)
    dayLines.push(headingParts.join('  '))

    for (const stop of day.stops) {
      if (stop.leg) dayLines.push(`  ↓ ${legSummary(t, stop.leg)}${stop.leg.route ? `  ${stop.leg.route}` : ''}`)
      const meta: string[] = []
      if (stop.hours.trim()) meta.push(stop.hours)
      if (stop.fee.trim()) meta.push(feeLabel(t, stop.fee))
      const suffix = meta.length > 0 ? `  [${meta.join(' / ')}]` : ''
      dayLines.push(`${stop.start}  ${stop.title}${suffix}`)
    }

    return dayLines.join('\n')
  })

  if (dayBlocks.length > 0) {
    lines.push(dayBlocks.join('\n\n'))
    lines.push(SEP)
  }

  lines.push(t.generatedWith)

  return lines.join('\n')
}

/** Builds a plain-text settlement summary with aligned columns. */
export function settlementText(trip: Trip, s: Settlement, t: Dict): string {
  const lines: string[] = [`${trip.title} — ${t.settlementHeader}`, SEP]

  const summaryLabels = [t.total, t.perHead]
  const labelWidth = Math.max(...summaryLabels.map(displayWidth)) + 2

  lines.push(`${padEnd(t.total, labelWidth)}${settleMoney(trip, s.total)}`)
  lines.push(`${padEnd(t.perHead, labelWidth)}${settleMoney(trip, s.perHead)}`)
  lines.push(SEP)

  const nameById = new Map(trip.members.map((member) => [member.id, member.name]))
  const names = s.balances.map((balance) => nameById.get(balance.memberId) ?? '?')
  const paidAmounts = s.balances.map((balance) => settleMoney(trip, balance.paid))
  const netAmounts = s.balances.map((balance) => settleSigned(trip, balance.net))

  const nameWidth = Math.max(0, ...names.map(displayWidth)) + 2
  const paidWidth = Math.max(0, ...paidAmounts.map((amount) => amount.length))
  const netWidth = Math.max(0, ...netAmounts.map((amount) => amount.length))

  s.balances.forEach((_, index) => {
    const name = names[index]
    const paid = paidAmounts[index].padStart(paidWidth)
    const net = netAmounts[index].padStart(netWidth)
    lines.push(`${padEnd(name, nameWidth)}${t.paid} ${paid}   ${t.net} ${net}`)
  })

  lines.push(SEP)
  lines.push(`${t.transfers} (${s.transfers.length})`)

  if (s.transfers.length === 0) {
    lines.push(t.allSettled)
  } else {
    for (const transfer of s.transfers) {
      const from = nameById.get(transfer.from) ?? '?'
      const to = nameById.get(transfer.to) ?? '?'
      lines.push(`${padEnd(from, nameWidth)}→  ${padEnd(to, nameWidth)}${settleMoney(trip, transfer.amount)}`)
    }
  }

  return lines.join('\n')
}

/** Returns a LINE share URL containing the given text. */
export function lineShareUrl(text: string): string {
  return `https://line.me/R/msg/text/?${encodeURIComponent(text)}`
}
