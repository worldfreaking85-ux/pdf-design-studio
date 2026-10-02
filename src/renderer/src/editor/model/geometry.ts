import type { Rect } from './types'

const RAD = Math.PI / 180

export function rotateVec(x: number, y: number, deg: number): [number, number] {
  if (!deg) return [x, y]
  const c = Math.cos(deg * RAD)
  const s = Math.sin(deg * RAD)
  return [x * c - y * s, x * s + y * c]
}

/** Axis-aligned bounds of a rect rotated around its centre. */
export function rotatedBounds(r: Rect, deg: number): Rect {
  if (!deg) return r
  const cx = r.x + r.w / 2
  const cy = r.y + r.h / 2
  const [ax, ay] = rotateVec(r.w / 2, r.h / 2, deg)
  const [bx, by] = rotateVec(r.w / 2, -r.h / 2, deg)
  const hw = Math.max(Math.abs(ax), Math.abs(bx))
  const hh = Math.max(Math.abs(ay), Math.abs(by))
  return { x: cx - hw, y: cy - hh, w: hw * 2, h: hh * 2 }
}

export function unionRects(rects: readonly Rect[]): Rect | null {
  if (rects.length === 0) return null
  let x1 = Infinity
  let y1 = Infinity
  let x2 = -Infinity
  let y2 = -Infinity
  for (const r of rects) {
    x1 = Math.min(x1, r.x)
    y1 = Math.min(y1, r.y)
    x2 = Math.max(x2, r.x + r.w)
    y2 = Math.max(y2, r.y + r.h)
  }
  return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 }
}

export const rectsIntersect = (a: Rect, b: Rect): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y

/** Normalises an angle to (-180, 180]. */
export function normalizeAngle(deg: number): number {
  const a = ((((deg + 180) % 360) + 360) % 360) - 180
  return a === -180 ? 180 : Math.round(a * 10) / 10
}
