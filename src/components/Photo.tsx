import { useRef, useState } from 'react'
import type { Trip } from '../types'
import { useI18n } from '../i18n'
import { FILM_FILTER, compressImage } from '../utils/image'

/** Picture with the trip's tone applied. Used on screen and in all exports. */
export function TonedImage({
  src,
  tone,
  ratio,
  className = '',
  style,
}: {
  src: string
  tone: Trip['photoTone']
  ratio: string
  className?: string
  style?: React.CSSProperties
}) {
  return (
    <img
      src={src}
      alt=""
      className={`block w-full object-cover ${className}`}
      style={{ aspectRatio: ratio, filter: tone === 'film' ? FILM_FILTER : undefined, ...style }}
    />
  )
}

/** Text-only "add photo" trigger with a hidden file input. */
export function PhotoPicker({ label, onPick, maxEdge = 1200 }: { label: string; onPick: (dataUrl: string) => void; maxEdge?: number }) {
  const { t } = useI18n()
  const ref = useRef<HTMLInputElement>(null)
  const [error, setError] = useState(false)
  return (
    <>
      <button onClick={() => ref.current?.click()} className="text-[12px] text-mute hover:text-ink">
        {label}
      </button>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0]
          e.target.value = ''
          if (!file) return
          try {
            setError(false)
            onPick(await compressImage(file, maxEdge))
          } catch {
            setError(true)
          }
        }}
      />
      {error && <span className="text-[12px] text-accent">{t.photoError}</span>}
    </>
  )
}

/** Photo block with tone toggle, replace and remove controls. */
export function PhotoBlock({
  src,
  ratio,
  trip,
  onTrip,
  onChange,
}: {
  src: string
  ratio: string
  trip: Trip
  onTrip: (fn: (t: Trip) => Trip) => void
  onChange: (dataUrl: string | undefined) => void
}) {
  const { t } = useI18n()
  const tone = trip.photoTone ?? 'natural'
  return (
    <figure>
      <TonedImage src={src} tone={tone} ratio={ratio} className="rounded-[2px]" />
      <figcaption className="mt-2 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-[12px]">
        {(['natural', 'film'] as const).map((v) => (
          <button
            key={v}
            onClick={() => onTrip((tr) => ({ ...tr, photoTone: v }))}
            className={tone === v ? 'text-ink underline decoration-1 underline-offset-4' : 'text-mute hover:text-ink'}
          >
            {v === 'natural' ? t.toneNatural : t.toneFilm}
          </button>
        ))}
        <span className="h-3 w-px bg-line" />
        <PhotoPicker label={t.replacePhoto} onPick={onChange} />
        <button onClick={() => onChange(undefined)} className="text-mute hover:text-ink">
          {t.removePhoto}
        </button>
      </figcaption>
    </figure>
  )
}
