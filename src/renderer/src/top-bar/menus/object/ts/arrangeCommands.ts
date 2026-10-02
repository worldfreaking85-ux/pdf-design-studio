import type { IconName } from '@/components/ui/Icon'
import { updateBlocks } from '@/editor/model/docOps'
import { unionRects } from '@/editor/model/geometry'
import type { Block, Rect } from '@/editor/model/types'
import { blockBounds, blockRect } from '@/editor/measure'
import { getSelection } from '@/editor/state'
import { round2 } from '@/lib/math'
import { useDocument } from '@/store/documentStore'
import { toast } from '@/store/uiStore'
import { editableCount, hasEditable } from '@/editor/commands/helpers'
import { defineCommands } from '@/editor/commands/registry'
import type { AlignmentUnit, ArrangeAlignMode, ArrangeAxis } from '../types/objectTypes'

function units(blocks: readonly Block[]): AlignmentUnit[] {
  const map = new Map<string, { ids: string[]; rects: Rect[] }>()
  for (const b of blocks) {
    const key = b.groupId ?? b.id
    const u = map.get(key) ?? { ids: [], rects: [] }
    u.ids.push(b.id)
    u.rects.push(blockBounds(b))
    map.set(key, u)
  }
  return [...map.values()].map((u) => ({ ids: u.ids, r: unionRects(u.rects)! }))
}

/** Moves each unit by its own delta in a single undo step. */
function applyDeltas(pageId: string, deltas: Map<string, { dx: number; dy: number }>): void {
  const ids = new Set(deltas.keys())
  useDocument.getState().commit((d) =>
    updateBlocks(d, pageId, ids, (b) => {
      const m = deltas.get(b.id)
      if (!m || (Math.abs(m.dx) < 0.01 && Math.abs(m.dy) < 0.01)) return b
      return { ...b, x: round2(b.x + m.dx), y: round2(b.y + m.dy) }
    })
  )
}

export function alignObjects(mode: ArrangeAlignMode): void {
  const sel = getSelection()
  if (!sel || sel.editable.length === 0) return
  const list = units(sel.editable)
  let target: Rect
  if (list.length === 1) {
    const { width, height, margins: m } = useDocument.getState().doc.setup
    target = { x: m.left, y: m.top, w: width - m.left - m.right, h: height - m.top - m.bottom }
  } else {
    target = unionRects(list.map((u) => u.r))!
  }
  const deltas = new Map<string, { dx: number; dy: number }>()
  for (const { ids, r } of list) {
    let dx = 0
    let dy = 0
    if (mode === 'left') dx = target.x - r.x
    else if (mode === 'center') dx = target.x + target.w / 2 - (r.x + r.w / 2)
    else if (mode === 'right') dx = target.x + target.w - (r.x + r.w)
    else if (mode === 'top') dy = target.y - r.y
    else if (mode === 'middle') dy = target.y + target.h / 2 - (r.y + r.h / 2)
    else dy = target.y + target.h - (r.y + r.h)
    for (const id of ids) deltas.set(id, { dx, dy })
  }
  applyDeltas(sel.pageId, deltas)
}

const start = (r: Rect, a: ArrangeAxis) => (a === 'x' ? r.x : r.y)
const size = (r: Rect, a: ArrangeAxis) => (a === 'x' ? r.w : r.h)
const delta = (a: ArrangeAxis, v: number) => (a === 'x' ? { dx: v, dy: 0 } : { dx: 0, dy: v })

export function distributeObjects(axis: ArrangeAxis): void {
  const sel = getSelection()
  const list = sel ? units(sel.editable) : []
  if (!sel || list.length < 3) return toast('Select at least 3 objects to distribute')
  const center = (r: Rect) => start(r, axis) + size(r, axis) / 2
  list.sort((a, b) => center(a.r) - center(b.r))
  const first = center(list[0]!.r)
  const step = (center(list[list.length - 1]!.r) - first) / (list.length - 1)
  const deltas = new Map<string, { dx: number; dy: number }>()
  list.forEach((u, i) => {
    for (const id of u.ids) deltas.set(id, delta(axis, first + step * i - center(u.r)))
  })
  applyDeltas(sel.pageId, deltas)
}

export function equalSpacing(): void {
  const sel = getSelection()
  const list = sel ? units(sel.editable) : []
  if (!sel || list.length < 3) return toast('Select at least 3 objects to space evenly')
  const all = unionRects(list.map((u) => u.r))!
  const axis: ArrangeAxis = all.w >= all.h ? 'x' : 'y'
  list.sort((a, b) => start(a.r, axis) - start(b.r, axis))
  const total = list.reduce((sum, u) => sum + size(u.r, axis), 0)
  const gap = (size(all, axis) - total) / (list.length - 1)
  let pos = start(all, axis)
  const deltas = new Map<string, { dx: number; dy: number }>()
  for (const u of list) {
    for (const id of u.ids) deltas.set(id, delta(axis, pos - start(u.r, axis)))
    pos += size(u.r, axis) + gap
  }
  applyDeltas(sel.pageId, deltas)
}

export function equalSize(dim: 'w' | 'h'): void {
  const sel = getSelection()
  if (!sel || sel.editable.length < 2) return toast('Select at least 2 objects')
  const value = Math.max(...sel.editable.map((b) => blockRect(b)[dim]))
  useDocument.getState().commit((d) =>
    updateBlocks(d, sel.pageId, sel.editableIds, (b) => {
      if (dim === 'w') return { ...b, w: value }
      return b.type === 'text' ? { ...b, h: value, autoHeight: false } : { ...b, h: value }
    })
  )
}

const ALIGNS: [ArrangeAlignMode, string, IconName, string][] = [
  ['left', 'Align left edges', 'alignObjLeft', 'Alt+Shift+L'],
  ['center', 'Align horizontal centres', 'alignObjCenter', 'Alt+Shift+C'],
  ['right', 'Align right edges', 'alignObjRight', 'Alt+Shift+R'],
  ['top', 'Align top edges', 'alignObjTop', 'Alt+Shift+T'],
  ['middle', 'Align vertical centres', 'alignObjMiddle', 'Alt+Shift+M'],
  ['bottom', 'Align bottom edges', 'alignObjBottom', 'Alt+Shift+B']
]

const atLeast = (n: number) => () => editableCount() >= n

export function registerArrangeCommands(): void {
  defineCommands([
    ...ALIGNS.map(([mode, label, icon, keys]) => ({
      id: `arrange.${mode}`,
      label,
      icon,
      keys,
      enabled: hasEditable,
      run: () => alignObjects(mode)
    })),
    { id: 'arrange.distributeH', label: 'Distribute horizontally', icon: 'distributeH', enabled: atLeast(3), run: () => distributeObjects('x') },
    { id: 'arrange.distributeV', label: 'Distribute vertically', icon: 'distributeV', enabled: atLeast(3), run: () => distributeObjects('y') },
    { id: 'arrange.equalSpacing', label: 'Equal spacing', icon: 'equalSpacing', enabled: atLeast(3), run: equalSpacing },
    { id: 'arrange.equalWidth', label: 'Equal width', icon: 'equalWidth', enabled: atLeast(2), run: () => equalSize('w') },
    { id: 'arrange.equalHeight', label: 'Equal height', icon: 'equalHeight', enabled: atLeast(2), run: () => equalSize('h') }
  ])
}

// Auto-register on import
registerArrangeCommands()
