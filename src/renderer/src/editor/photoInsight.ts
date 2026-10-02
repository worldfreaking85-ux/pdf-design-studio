/**
 * What the server sees in each photo (faces, the point to keep in view, sharpness) and the crop
 * maths built on it. A frame filled with a photo ("cover") shows a window of it; the window is
 * centred on the focus point and the frame's shape is kept wide or tall enough for the faces.
 * Without the server the photos are simply centred, as before.
 */
import type { ImageBlock } from '@/editor/model/types'
import type { AiImageInfo } from '@shared/desktop'
import { useDocument } from '@/store/documentStore'

/** Below this sharpness (Laplacian variance) a photo looks soft in print. */
export const SOFT = 60
/** Room kept around the faces inside the frame: above the head and at the sides, as a share of the faces' size. */
const HEADROOM = 0.35
const SIDE_ROOM = 0.15

const found = new Map<string, AiImageInfo>()

/** Asks the server about the photos not seen yet (best effort: a photo it can't read, or no server, leaves it centred). */
export async function analyzePhotos(assetIds: readonly string[]): Promise<void> {
  const ai = window.desktop?.ai
  if (!ai) return
  const assets = useDocument.getState().assets
  await Promise.all(
    [...new Set(assetIds)]
      .filter((id) => !found.has(id) && assets[id]?.url.startsWith('data:image/'))
      .map(async (id) => {
        const info = await ai.analyzeImage(assets[id]!.url).catch(() => null)
        if (info) found.set(id, info)
      })
  )
}

export const photoInfo = (assetId: string): AiImageInfo | null => found.get(assetId) ?? null

/** True when the server found the photo soft (blurry, over-compressed). */
export const isSoft = (assetId: string): boolean => (photoInfo(assetId)?.sharpness ?? Infinity) < SOFT

/** The faces together with room around them, as [left, top, right, bottom] fractions; null when there are none. */
function faceArea(assetId: string): [number, number, number, number] | null {
  const faces = photoInfo(assetId)?.faces
  if (!faces?.length) return null
  const x0 = Math.min(...faces.map((f) => f[0]))
  const y0 = Math.min(...faces.map((f) => f[1]))
  const x1 = Math.max(...faces.map((f) => f[2]))
  const y1 = Math.max(...faces.map((f) => f[3]))
  const w = x1 - x0
  const h = y1 - y0
  return [Math.max(0, x0 - w * SIDE_ROOM), Math.max(0, y0 - h * HEADROOM), Math.min(1, x1 + w * SIDE_ROOM), Math.min(1, y1 + h * 0.1)]
}

/**
 * Frame shapes (height ÷ width) that keep every face whole, for a photo `aspect` (its height ÷
 * width): a wider frame crops top and bottom, a taller one the sides. Any shape fits without faces.
 */
export function faceSafeRatios(assetId: string, aspect: number): [number, number] {
  const area = faceArea(assetId)
  if (!area || !aspect) return [0, Infinity]
  return [aspect * (area[3] - area[1]), aspect / Math.max(1e-3, area[2] - area[0])]
}

/** The frame shape closest to `ratio` that keeps the faces whole. */
export function faceSafeRatio(assetId: string, aspect: number, ratio: number): number {
  const [lo, hi] = faceSafeRatios(assetId, aspect)
  return Math.min(hi, Math.max(lo, ratio))
}

/** Where a photo filling a `w`×`h` frame sits so its focus point is as close to the centre as the edges allow (CSS object-position, %). */
export function coverPosition(naturalW: number, naturalH: number, w: number, h: number, fx = 0.5, fy = 0.5): [number, number] {
  if (!naturalW || !naturalH || !w || !h) return [50, 50]
  const scale = Math.max(w / naturalW, h / naturalH)
  const axis = (frame: number, shown: number, f: number, dampHorizontal = false): number => {
    if (shown - frame < 0.5) return 50
    const raw = ((frame / 2 - f * shown) / (frame - shown)) * 100
    return dampHorizontal ? Math.min(75, Math.max(25, raw)) : Math.min(100, Math.max(0, raw))
  }
  return [axis(w, naturalW * scale, fx, true), axis(h, naturalH * scale, fy, false)]
}

/** Part of the photo a filled frame shows, as [left, top, right, bottom] fractions. */
export function visibleWindow(b: Pick<ImageBlock, 'naturalW' | 'naturalH' | 'w' | 'h' | 'focusX' | 'focusY'>): [number, number, number, number] {
  if (!b.naturalW || !b.naturalH) return [0, 0, 1, 1]
  const scale = Math.max(b.w / b.naturalW, b.h / b.naturalH)
  const sw = b.naturalW * scale
  const sh = b.naturalH * scale
  const [px, py] = coverPosition(b.naturalW, b.naturalH, b.w, b.h, b.focusX, b.focusY)
  const left = ((sw - b.w) * px) / 100 / sw
  const top = ((sh - b.h) * py) / 100 / sh
  return [left, top, left + b.w / sw, top + b.h / sh]
}

/** True when a face of the photo is cut by its frame (more than a sliver of it outside the window). */
export function cutsFace(b: ImageBlock): boolean {
  const faces = b.assetId ? photoInfo(b.assetId)?.faces : undefined
  if (!faces?.length || b.fit !== 'cover') return false
  const [l, t, r, bt] = visibleWindow(b)
  const slack = 0.02
  return faces.some((f) => f[0] < l - slack || f[1] < t - slack || f[2] > r + slack || f[3] > bt + slack)
}
