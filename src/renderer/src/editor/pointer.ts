import type { PointerEvent as ReactPointerEvent } from 'react'

const END_EVENTS = ['pointerup', 'pointercancel', 'lostpointercapture'] as const

/**
 * Tracks one pointer drag on the pressed element (with pointer capture).
 * `onMove` receives screen-pixel deltas; `onEnd` runs exactly once.
 */
export function trackPointer(
  e: ReactPointerEvent<Element>,
  onMove: (dx: number, dy: number, ev: PointerEvent) => void,
  onEnd: (moved: boolean, ev: PointerEvent | null) => void,
  threshold = 3
): void {
  const target = e.currentTarget
  const startX = e.clientX
  const startY = e.clientY
  const pointerId = e.pointerId
  let moved = false
  let ended = false

  const move = (ev: Event): void => {
    const pe = ev as PointerEvent
    const dx = pe.clientX - startX
    const dy = pe.clientY - startY
    if (!moved && Math.hypot(dx, dy) < threshold) return
    moved = true
    onMove(dx, dy, pe)
  }

  const end = (ev: Event): void => {
    if (ended) return
    ended = true
    target.removeEventListener('pointermove', move)
    for (const type of END_EVENTS) target.removeEventListener(type, end)
    if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId)
    onEnd(moved, ev instanceof PointerEvent ? ev : null)
  }

  try {
    target.setPointerCapture(pointerId)
  } catch {
    /* pointer already released; pointerup/pointercancel still end the drag */
  }
  target.addEventListener('pointermove', move)
  for (const type of END_EVENTS) target.addEventListener(type, end)
}
