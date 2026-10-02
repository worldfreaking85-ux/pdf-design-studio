import { rotatedBounds } from '@/editor/model/geometry'
import type { Block, Rect } from '@/editor/model/types'

export const blockElement = (id: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-block-id="${CSS.escape(id)}"]`)

/** Unrotated frame of a block; auto-height text is measured from the DOM. */
export function blockRect(b: Block): Rect {
  let h = b.h
  if (b.type === 'text' && b.autoHeight) {
    const el = blockElement(b.id)
    if (el) h = el.offsetHeight
  }
  return { x: b.x, y: b.y, w: b.w, h }
}

/** Axis-aligned bounds including rotation. */
export const blockBounds = (b: Block): Rect => rotatedBounds(blockRect(b), b.rotation)
