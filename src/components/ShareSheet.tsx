import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import type { Trip } from '../types'
import { useI18n } from '../i18n'
import { itineraryText, lineShareUrl, settlementText } from '../utils/exportText'
import { settle } from '../utils/settlement'
import { copyText, downloadNodePng } from '../utils/share'
import { LongImage, StoryCard } from './ShareImages'

interface Props {
  trip: Trip
  onClose: () => void
  onBooklet: () => void
}

export default function ShareSheet({ trip, onClose, onBooklet }: Props) {
  const { t, lang } = useI18n()
  const [done, setDone] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const longRef = useRef<HTMLDivElement>(null)
  const storyRef = useRef<HTMLDivElement>(null)
  const text = itineraryText(trip, t, lang)
  const slug = (trip.destination || 'trip').replace(/\s+/g, '-').toLowerCase()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const mark = (k: string) => {
    setDone(k)
    window.setTimeout(() => setDone((d) => (d === k ? null : d)), 1800)
  }

  const copy = async (k: string, s: string) => {
    await copyText(s)
    mark(k)
  }

  const png = async (k: string, node: HTMLElement | null, name: string, ratio: number) => {
    if (!node) return
    setBusy(k)
    try {
      await downloadNodePng(node, name, ratio)
    } finally {
      setBusy(null)
    }
  }

  const wechatText = `${text}\n\n${settlementText(trip, settle(trip), t)}`

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-ink/15 sm:items-stretch sm:justify-end" onClick={onClose}>
      <aside
        className="max-h-[92vh] w-full overflow-y-auto border-t border-line bg-paper sm:max-h-none sm:max-w-md sm:border-t-0 sm:border-l"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={t.exportTitle}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-paper px-6 py-4">
          <h2 className="font-serif text-[17px] font-semibold">{t.exportTitle}</h2>
          <button onClick={onClose} className="text-mute hover:text-ink" aria-label={t.close}>
            <X size={16} strokeWidth={1.25} />
          </button>
        </div>

        <Section n="01" title={t.lineTitle} desc={t.lineDesc}>
          <a href={lineShareUrl(text)} target="_blank" rel="noreferrer" className="btn-ink">
            {t.openLine}
          </a>
          <button onClick={() => copy('line', text)} className="btn-line">
            {done === 'line' ? t.copied : t.copyText}
          </button>
        </Section>

        <Section n="02" title={t.wechatTitle} desc={t.wechatDesc}>
          <button onClick={() => copy('wechat', wechatText)} className="btn-line">
            {done === 'wechat' ? t.copied : t.copyText}
          </button>
          <button onClick={() => png('long', longRef.current, `${slug}-itinerary.png`, 3)} className="btn-line" disabled={busy !== null}>
            {busy === 'long' ? t.rendering : t.savePng}
          </button>
        </Section>

        <Section n="03" title={t.storyTitle} desc={t.storyDesc}>
          <div className="w-full">
            {/* Scaled preview; the capture uses the off-screen original below */}
            <div className="mb-4 h-[384px] w-[216px] overflow-hidden border border-line">
              <div style={{ transform: 'scale(0.6)', transformOrigin: 'top left' }}>
                <StoryCard trip={trip} />
              </div>
            </div>
            <button onClick={() => png('story', storyRef.current, `${slug}-story.png`, 3)} className="btn-line" disabled={busy !== null}>
              {busy === 'story' ? t.rendering : t.saveStory}
            </button>
          </div>
        </Section>

        <Section n="04" title={t.bookletTitle} desc={t.bookletDesc}>
          <button onClick={onBooklet} className="btn-ink">
            {t.openBooklet}
          </button>
        </Section>

        {/* Off-screen render targets for html-to-image */}
        <div aria-hidden style={{ position: 'fixed', left: -10000, top: 0, pointerEvents: 'none' }}>
          <div ref={longRef} style={{ width: 'fit-content' }}>
            <LongImage trip={trip} />
          </div>
          <div ref={storyRef} style={{ width: 'fit-content' }}>
            <StoryCard trip={trip} />
          </div>
        </div>
      </aside>
    </div>
  )
}

function Section({ n, title, desc, children }: { n: string; title: string; desc: string; children: React.ReactNode }) {
  return (
    <section className="grid grid-cols-[2.25rem_1fr] gap-x-3 border-b border-line px-6 py-6">
      <span className="num pt-0.5 text-[11px] text-mute">{n}</span>
      <div>
        <h3 className="font-serif text-[16px] font-semibold">{title}</h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-mute">{desc}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </section>
  )
}
