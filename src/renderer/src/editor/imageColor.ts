/**
 * How colourful a photo is (Hasler & Süsstrunk's colourfulness metric), so the designer can
 * keep colour around a colourful photo low. Scale: ~0 grey, 33 moderately, 59 quite, 82+ highly colourful.
 */
import { useDocument } from '@/store/documentStore'

/** From this score a photo already brings strong colour to the page. */
export const COLORFUL = 59
const SAMPLE = 48

const scores = new Map<string, number>()

async function measure(url: string): Promise<number> {
  const img = new Image()
  img.src = url
  await img.decode()
  const canvas = document.createElement('canvas')
  canvas.width = SAMPLE
  canvas.height = SAMPLE
  const g = canvas.getContext('2d', { willReadFrequently: true })
  if (!g) return 0
  g.drawImage(img, 0, 0, SAMPLE, SAMPLE)
  const px = g.getImageData(0, 0, SAMPLE, SAMPLE).data
  let n = 0
  let sumRg = 0
  let sumYb = 0
  let sqRg = 0
  let sqYb = 0
  for (let i = 0; i < px.length; i += 4) {
    const rg = px[i]! - px[i + 1]!
    const yb = 0.5 * (px[i]! + px[i + 1]!) - px[i + 2]!
    sumRg += rg
    sumYb += yb
    sqRg += rg * rg
    sqYb += yb * yb
    n++
  }
  const meanRg = sumRg / n
  const meanYb = sumYb / n
  const sdRg = Math.sqrt(Math.max(0, sqRg / n - meanRg * meanRg))
  const sdYb = Math.sqrt(Math.max(0, sqYb / n - meanYb * meanYb))
  return Math.hypot(sdRg, sdYb) + 0.3 * Math.hypot(meanRg, meanYb)
}

/** Measures the photos not measured yet (best effort: an unreadable photo counts as not colourful). */
export async function measureColorfulness(assetIds: readonly string[]): Promise<void> {
  const assets = useDocument.getState().assets
  await Promise.all(
    [...new Set(assetIds)]
      .filter((id) => !scores.has(id) && assets[id]?.url)
      .map(async (id) => scores.set(id, await measure(assets[id]!.url).catch(() => 0)))
  )
}

export const colorfulness = (assetId: string): number => scores.get(assetId) ?? 0
