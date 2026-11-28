/**
 * Reads a local image file and returns a compressed JPEG data URL.
 * Nothing leaves the browser: decoding and resizing happen on a canvas.
 */
export async function compressImage(file: File, maxEdge = 1200, quality = 0.8): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
  const w = Math.round(bitmap.width * scale)
  const h = Math.round(bitmap.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not available')
  ctx.drawImage(bitmap, 0, 0, w, h)
  bitmap.close()
  return canvas.toDataURL('image/jpeg', quality)
}

/** CSS filter for the "faded film" tone: slightly desaturated, lifted, warm. */
export const FILM_FILTER = 'saturate(0.7) contrast(0.92) brightness(1.04) sepia(0.1)'
