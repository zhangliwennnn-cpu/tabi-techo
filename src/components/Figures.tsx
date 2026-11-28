import type { LegMode } from '../types'

/*
 * Minimal line-drawn stick figures for each way of getting around.
 * 24 x 24 viewBox, single stroke colour (currentColor), hairline weight.
 */

interface Props {
  mode: LegMode
  size?: number
  className?: string
}

const STROKE = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.1,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
}

export default function Figure({ mode, size = 22, className }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden {...STROKE}>
      {mode === 'walk' && <Walker />}
      {mode === 'train' && <Train />}
      {mode === 'bus' && <Bus />}
      {mode === 'taxi' && <Taxi />}
    </svg>
  )
}

/** A figure mid-stride. */
function Walker() {
  return (
    <>
      <circle cx="12.5" cy="4" r="1.7" />
      <path d="M12.2 6.2 L11.2 13" />
      <path d="M11.9 8 L14.6 10.6 M11.9 8 L9 10.4" />
      <path d="M11.2 13 L13.8 16.6 L13.6 20.6" />
      <path d="M11.2 13 L9.4 16.8 L7.6 20" />
    </>
  )
}

/** A standing figure holding a strap inside a train car. */
function Train() {
  return (
    <>
      <rect x="2.5" y="3" width="19" height="15.5" rx="1.5" />
      <path d="M2.5 16.5 H21.5" />
      <path d="M5.5 21 L7 18.5 M18.5 21 L17 18.5 M3.5 21 H20.5" />
      {/* strap */}
      <path d="M13.5 3 V5.8" />
      <circle cx="13.5" cy="6.6" r="0.8" />
      {/* figure */}
      <circle cx="10" cy="7.4" r="1.3" />
      <path d="M10 8.8 V12.8" />
      <path d="M10 9.6 L13.2 7.2" />
      <path d="M10 9.8 L8.4 12" />
      <path d="M10 12.8 L9 16.5 M10 12.8 L11.2 16.5" />
    </>
  )
}

/** A seated figure inside a bus. */
function Bus() {
  return (
    <>
      <path d="M3 17.5 V6 Q3 4 5 4 H19 Q21 4 21 6 V17.5 Z" />
      <path d="M17 4 V11 H21" />
      <circle cx="7" cy="19" r="1.4" />
      <circle cx="17" cy="19" r="1.4" />
      {/* seat */}
      <path d="M6 8.5 V14.5 H10.5" />
      {/* figure */}
      <circle cx="8.2" cy="7.2" r="1.3" />
      <path d="M8 8.6 L7.6 12.4 H10.8 V15.2" />
      <path d="M7.9 9.6 L10.2 10.8" />
    </>
  )
}

/** A car with a figure behind the window. */
function Taxi() {
  return (
    <>
      <path d="M2.5 16.5 V13 L5.5 8.5 H16 L20 12.5 H21.5 V16.5 Z" />
      <path d="M10.5 6.5 H13" />
      <circle cx="7" cy="17" r="1.6" />
      <circle cx="17.5" cy="17" r="1.6" />
      <path d="M6.5 12.5 L8 9.8 H15 L17.3 12.5 Z" />
      <circle cx="11.5" cy="10.9" r="0.9" />
    </>
  )
}
