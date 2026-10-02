import { flushSync } from 'react-dom'
import type { Rect } from '@/editor/model/types'
import { clamp } from '@/lib/math'
import { useDocument } from '@/store/documentStore'
import { useView, ZOOM_MAX, ZOOM_MIN } from '@/store/viewStore'

let canvasEl: HTMLElement | null = null

export const registerCanvas = (el: HTMLElement | null): void => {
  canvasEl = el
}

/** Padding of `.canvas` + room for the page label. Keep in sync with Canvas.css. */
const PAD_X = 48
const PAD_Y = 80

export const ZOOM_PRESETS = [0.25, 0.5, 0.75, 1, 2, 4, 8] as const
const ZOOM_LADDER = [0.1, 0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4, 6, 8]

export const clampZoom = (z: number): number => Math.round(clamp(z, ZOOM_MIN, ZOOM_MAX) * 1000) / 1000

export function stepZoom(dir: 1 | -1): number {
  const z = useView.getState().zoom
  const next = dir > 0 ? ZOOM_LADDER.find((v) => v > z + 0.001) : [...ZOOM_LADDER].reverse().find((v) => v < z - 0.001)
  return next ?? z
}

export function fitZoom(mode: 'page' | 'width'): number {
  if (!canvasEl) return useView.getState().zoom
  const { width, height } = useDocument.getState().doc.setup
  const zw = (canvasEl.clientWidth - PAD_X) / width
  const zh = (canvasEl.clientHeight - PAD_Y) / height
  return clampZoom(mode === 'width' ? zw : Math.min(zw, zh))
}

export function scrollPageIntoView(pageId: string, behavior: ScrollBehavior = 'smooth'): void {
  const el = canvasEl?.querySelector<HTMLElement>(`[data-page-id="${CSS.escape(pageId)}"]`)
  el?.closest('.page-col')?.scrollIntoView({ behavior, block: 'start', inline: 'nearest' })
}

/** Zooms so `r` (page coordinates) fills most of the canvas, at most 150%, and scrolls it to the centre. */
export function zoomToRect(pageId: string, r: Rect): void {
  if (!canvasEl) return
  const zoom = clampZoom(Math.min(1.5, (canvasEl.clientWidth * 0.85) / r.w, (canvasEl.clientHeight * 0.85) / r.h))
  flushSync(() => useView.getState().set({ zoom }))
  const pageEl = canvasEl.querySelector<HTMLElement>(`[data-page-id="${CSS.escape(pageId)}"]`)
  if (!pageEl) return
  const c = canvasEl.getBoundingClientRect()
  const p = pageEl.getBoundingClientRect()
  const left = canvasEl.scrollLeft + p.left - c.left + r.x * zoom
  const top = canvasEl.scrollTop + p.top - c.top + r.y * zoom
  canvasEl.scrollTo({
    left: left - Math.max(16, (canvasEl.clientWidth - r.w * zoom) / 2),
    top: top - Math.max(16, (canvasEl.clientHeight - r.h * zoom) / 2)
  })
}

const nextFrame = (): Promise<void> => new Promise((resolve) => requestAnimationFrame(() => resolve()))
/** Time for photos to paint after the zoom changes. */
const PAINT_MS = 150

/** Screenshot of the whole page (base64 JPEG): zooms it to fit, captures, then puts the view back. Null outside the desktop app. */
export async function capturePage(pageId: string): Promise<string | null> {
  const desktop = window.desktop
  const canvas = canvasEl
  if (!desktop || !canvas) return null
  const { zoom } = useView.getState()
  const { scrollLeft, scrollTop } = canvas
  try {
    flushSync(() => useView.getState().set({ zoom: fitZoom('page') }))
    const pageEl = canvas.querySelector<HTMLElement>(`[data-page-id="${CSS.escape(pageId)}"]`)
    if (!pageEl) return null
    pageEl.closest('.page-col')?.scrollIntoView({ block: 'center', inline: 'center' })
    await nextFrame()
    await nextFrame()
    await new Promise((resolve) => setTimeout(resolve, PAINT_MS))
    const p = pageEl.getBoundingClientRect()
    const c = canvas.getBoundingClientRect()
    const x = Math.max(p.left, c.left)
    const y = Math.max(p.top, c.top)
    const width = Math.min(p.right, c.right) - x
    const height = Math.min(p.bottom, c.bottom) - y
    return await desktop.capture({ x, y, width, height })
  } catch (err) {
    console.warn('Page capture failed:', err)
    return null
  } finally {
    flushSync(() => useView.getState().set({ zoom }))
    canvas.scrollTo({ left: scrollLeft, top: scrollTop })
  }
}

/** Centre of the visible part of a page, in page coordinates. Falls back to the page centre. */
export function visibleCenter(pageId: string): { x: number; y: number } {
  const { width, height } = useDocument.getState().doc.setup
  const pageEl = canvasEl?.querySelector<HTMLElement>(`[data-page-id="${CSS.escape(pageId)}"]`)
  if (!canvasEl || !pageEl) return { x: width / 2, y: height / 2 }
  const zoom = useView.getState().zoom
  const c = canvasEl.getBoundingClientRect()
  const p = pageEl.getBoundingClientRect()
  const left = Math.max(c.left, p.left)
  const right = Math.min(c.right, p.right)
  const top = Math.max(c.top, p.top)
  const bottom = Math.min(c.bottom, p.bottom)
  if (right <= left || bottom <= top) return { x: width / 2, y: height / 2 }
  return { x: ((left + right) / 2 - p.left) / zoom, y: ((top + bottom) / 2 - p.top) / zoom }
}
