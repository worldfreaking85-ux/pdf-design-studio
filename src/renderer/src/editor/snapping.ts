import { findPage } from '@/editor/model/docOps'
import { blockBounds } from '@/editor/measure'
import { useDocument } from '@/store/documentStore'
import { useView } from '@/store/viewStore'

/** Snap distance in screen pixels. */
const SNAP_PX = 6

export interface Snapper {
  /**
   * Returns the top-left for a moving box of size w×h: exactly on a snap target when one is
   * within reach, otherwise rounded to whole pixels. `free` disables snapping (Alt held).
   */
  snap(x: number, y: number, w: number, h: number, free: boolean): { x: number; y: number }
  hide(): void
}

/** Collects snap targets once per drag so every pointermove is O(targets). */
export function createSnapper(pageId: string, exclude: ReadonlySet<string>, pageEl: HTMLElement | null): Snapper {
  const { doc } = useDocument.getState()
  const { guides, zoom } = useView.getState()
  const { width, height, margins: m, columns, gutter } = doc.setup
  const xs: number[] = []
  const ys: number[] = []

  if (guides.snapGuides) {
    xs.push(0, width / 2, width, m.left, width - m.right)
    ys.push(0, height / 2, height, m.top, height - m.bottom)
    const colW = (width - m.left - m.right - gutter * (columns - 1)) / columns
    for (let i = 0; i < columns; i++) {
      const left = m.left + i * (colW + gutter)
      xs.push(left, left + colW)
    }
  }
  if (guides.snapObjects) {
    const hidden = new Set(doc.layers.filter((l) => !l.visible).map((l) => l.id))
    for (const b of findPage(doc, pageId)?.blocks ?? []) {
      if (exclude.has(b.id) || hidden.has(b.layerId)) continue
      const r = blockBounds(b)
      xs.push(r.x, r.x + r.w / 2, r.x + r.w)
      ys.push(r.y, r.y + r.h / 2, r.y + r.h)
    }
  }

  const threshold = SNAP_PX / zoom
  const lineV = pageEl?.querySelector<HTMLElement>('.snap-line.v') ?? null
  const lineH = pageEl?.querySelector<HTMLElement>('.snap-line.h') ?? null
  const grid = guides.snapGrid ? guides.gridSize : 0

  function nearest(pos: number, size: number, targets: readonly number[]): { delta: number; at: number } | null {
    let best: { delta: number; at: number } | null = null
    for (const offset of [0, size / 2, size]) {
      for (const t of targets) {
        const d = t - (pos + offset)
        if (Math.abs(d) <= threshold && (!best || Math.abs(d) < Math.abs(best.delta))) best = { delta: d, at: t }
      }
    }
    return best
  }

  const show = (el: HTMLElement | null, prop: 'left' | 'top', at: number | null): void => {
    if (!el) return
    if (at === null) el.style.display = 'none'
    else {
      el.style.display = 'block'
      el.style[prop] = `${at}px`
    }
  }

  return {
    snap(x, y, w, h, free) {
      if (free) {
        show(lineV, 'left', null)
        show(lineH, 'top', null)
        return { x: Math.round(x), y: Math.round(y) }
      }
      const sx = nearest(x, w, xs)
      const sy = nearest(y, h, ys)
      const step = grid || 1
      const nx = sx ? x + sx.delta : Math.round(x / step) * step
      const ny = sy ? y + sy.delta : Math.round(y / step) * step
      show(lineV, 'left', sx ? sx.at : null)
      show(lineH, 'top', sy ? sy.at : null)
      return { x: nx, y: ny }
    },
    hide() {
      show(lineV, 'left', null)
      show(lineH, 'top', null)
    }
  }
}
