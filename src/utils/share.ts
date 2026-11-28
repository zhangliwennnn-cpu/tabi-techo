import { toCanvas } from 'html-to-image'
import { buildFontEmbedCSS } from './fontEmbed'

export async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    // Fallback for non-secure contexts
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    ta.remove()
  }
}

function parseColor(css: string): [number, number, number] {
  const c = document.createElement('canvas').getContext('2d')!
  c.fillStyle = css
  const hex = c.fillStyle as string
  if (hex.startsWith('#')) return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number]
  const m = hex.match(/\d+/g) ?? ['250', '249', '246']
  return [Number(m[0]), Number(m[1]), Number(m[2])]
}

/**
 * True when every <img> in `node` actually made it into `canvas`.
 * WebKit (Safari) often rasterises the SVG before embedded images are decoded,
 * leaving the photo area filled with the background colour.
 */
function imagesPresent(node: HTMLElement, canvas: HTMLCanvasElement, ratio: number, bg: [number, number, number]): boolean {
  const ctx = canvas.getContext('2d')
  if (!ctx) return true
  const origin = node.getBoundingClientRect()
  for (const img of node.querySelectorAll('img')) {
    const r = img.getBoundingClientRect()
    if (r.width < 4 || r.height < 4) continue
    const probes = [
      [0.5, 0.5],
      [0.25, 0.3],
      [0.75, 0.7],
      [0.3, 0.8],
      [0.7, 0.2],
    ]
    const blank = probes.every(([fx, fy]) => {
      const x = Math.round((r.left - origin.left + r.width * fx) * ratio)
      const y = Math.round((r.top - origin.top + r.height * fy) * ratio)
      const [pr, pg, pb] = ctx.getImageData(x, y, 1, 1).data
      return Math.abs(pr - bg[0]) < 3 && Math.abs(pg - bg[1]) < 3 && Math.abs(pb - bg[2]) < 3
    })
    if (blank) return false
  }
  return true
}

/** Renders a DOM node to a PNG data URL, retrying until embedded photos are present. */
export async function renderNodePng(node: HTMLElement, pixelRatio = 2): Promise<string> {
  await document.fonts.ready
  // Make sure every photo is fully decoded before html-to-image clones it.
  await Promise.all([...node.querySelectorAll('img')].map((img) => img.decode().catch(() => undefined)))

  const bgCss = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim() || '#faf9f6'
  const bg = parseColor(bgCss)
  // Only the unicode-range subsets the node actually uses are embedded (Google
  // Fonts ships ~100 CJK subsets per family; embedding all of them is >100 MB).
  const fontEmbedCSS = await buildFontEmbedCSS(node)
  const opts = { pixelRatio, backgroundColor: bgCss, fontEmbedCSS }

  let canvas = await toCanvas(node, opts)
  for (let attempt = 1; attempt < 4 && !imagesPresent(node, canvas, pixelRatio, bg); attempt++) {
    await new Promise((r) => setTimeout(r, 150 * attempt))
    canvas = await toCanvas(node, opts)
  }
  return canvas.toDataURL('image/png')
}

/** Renders a DOM node to PNG and triggers a download. */
export async function downloadNodePng(node: HTMLElement, filename: string, pixelRatio = 2): Promise<void> {
  const url = await renderNodePng(node, pixelRatio)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}
