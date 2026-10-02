/**
 * Pure document operations. Each returns a new Doc (or the same object when
 * nothing changed), which keeps undo/redo cheap and React re-renders minimal.
 */
import { uid } from '@/lib/ids'
import { cloneBlock, newLayer, newPage } from './defaults'
import type { Block, Doc, Layer, Page } from './types'

export type IdSet = ReadonlySet<string>
export type ZOrder = 'front' | 'forward' | 'backward' | 'back'

export const findPage = (doc: Doc, pageId: string | null): Page | undefined =>
  pageId ? doc.pages.find((p) => p.id === pageId) : undefined

export function updatePage(doc: Doc, pageId: string, fn: (blocks: Block[]) => Block[]): Doc {
  let changed = false
  const pages = doc.pages.map((p) => {
    if (p.id !== pageId) return p
    const blocks = fn(p.blocks)
    if (blocks === p.blocks) return p
    changed = true
    return { ...p, blocks }
  })
  return changed ? { ...doc, pages } : doc
}

export function updateBlocks(doc: Doc, pageId: string, ids: IdSet, fn: (b: Block) => Block): Doc {
  return updatePage(doc, pageId, (blocks) => {
    let changed = false
    const next = blocks.map((b) => {
      if (!ids.has(b.id)) return b
      const n = fn(b)
      if (n !== b) changed = true
      return n
    })
    return changed ? next : blocks
  })
}

export const addBlocks = (doc: Doc, pageId: string, add: readonly Block[]): Doc =>
  add.length ? updatePage(doc, pageId, (blocks) => [...blocks, ...add]) : doc

export const removeBlocks = (doc: Doc, pageId: string, ids: IdSet): Doc =>
  updatePage(doc, pageId, (blocks) => {
    const next = blocks.filter((b) => !ids.has(b.id))
    return next.length === blocks.length ? blocks : next
  })

export function reorderBlocks(doc: Doc, pageId: string, ids: IdSet, to: ZOrder): Doc {
  return updatePage(doc, pageId, (blocks) => {
    if (!blocks.some((b) => ids.has(b.id))) return blocks
    if (to === 'front') return [...blocks.filter((b) => !ids.has(b.id)), ...blocks.filter((b) => ids.has(b.id))]
    if (to === 'back') return [...blocks.filter((b) => ids.has(b.id)), ...blocks.filter((b) => !ids.has(b.id))]
    const arr = [...blocks]
    const swap = (i: number, j: number): void => {
      const t = arr[i]!
      arr[i] = arr[j]!
      arr[j] = t
    }
    if (to === 'forward') {
      for (let i = arr.length - 2; i >= 0; i--) if (ids.has(arr[i]!.id) && !ids.has(arr[i + 1]!.id)) swap(i, i + 1)
    } else {
      for (let i = 1; i < arr.length; i++) if (ids.has(arr[i]!.id) && !ids.has(arr[i - 1]!.id)) swap(i, i - 1)
    }
    return arr.every((b, i) => b === blocks[i]) ? blocks : arr
  })
}

/** Adds every member of any group touched by `ids`. */
export function expandGroups(blocks: readonly Block[], ids: Iterable<string>): string[] {
  const set = new Set(ids)
  const groups = new Set<string>()
  for (const b of blocks) if (set.has(b.id) && b.groupId) groups.add(b.groupId)
  if (groups.size === 0) return blocks.filter((b) => set.has(b.id)).map((b) => b.id)
  return blocks.filter((b) => set.has(b.id) || (b.groupId !== null && groups.has(b.groupId))).map((b) => b.id)
}

/** Clones blocks with fresh ids, keeping group membership consistent among the copies. */
export function cloneBlocks(blocks: readonly Block[], dx = 0, dy = 0): Block[] {
  const groupMap = new Map<string, string>()
  return blocks.map((b) => {
    let groupId: string | null = null
    if (b.groupId) {
      groupId = groupMap.get(b.groupId) ?? uid('g')
      groupMap.set(b.groupId, groupId)
    }
    return cloneBlock(b, { x: b.x + dx, y: b.y + dy, groupId })
  })
}

/* ---------- Pages ---------- */

export function insertPage(doc: Doc, index: number, page: Page = newPage()): Doc {
  const pages = [...doc.pages]
  pages.splice(index, 0, page)
  return { ...doc, pages }
}

export function duplicatePage(doc: Doc, pageId: string): { doc: Doc; pageId: string | null } {
  const index = doc.pages.findIndex((p) => p.id === pageId)
  const src = doc.pages[index]
  if (!src) return { doc, pageId: null }
  const copy: Page = { id: uid('p'), blocks: cloneBlocks(src.blocks) }
  return { doc: insertPage(doc, index + 1, copy), pageId: copy.id }
}

export function deletePage(doc: Doc, pageId: string): Doc {
  if (doc.pages.length < 2) return doc
  return { ...doc, pages: doc.pages.filter((p) => p.id !== pageId) }
}

export function movePage(doc: Doc, pageId: string, delta: number): Doc {
  const from = doc.pages.findIndex((p) => p.id === pageId)
  const to = from + delta
  if (from < 0 || to < 0 || to >= doc.pages.length) return doc
  const pages = [...doc.pages]
  const [page] = pages.splice(from, 1)
  pages.splice(to, 0, page!)
  return { ...doc, pages }
}

/* ---------- Layers (index 0 = bottom) ---------- */

export function addLayer(doc: Doc): { doc: Doc; layer: Layer } {
  const used = new Set(doc.layers.map((l) => l.name))
  let n = doc.layers.length + 1
  while (used.has(`Layer ${n}`)) n++
  const layer = newLayer(`Layer ${n}`)
  return { doc: { ...doc, layers: [...doc.layers, layer] }, layer }
}

export function patchLayer(doc: Doc, layerId: string, patch: Partial<Omit<Layer, 'id'>>): Doc {
  return { ...doc, layers: doc.layers.map((l) => (l.id === layerId ? { ...l, ...patch } : l)) }
}

/** Deletes a layer and moves its objects to the neighbouring layer, so nothing is lost. */
export function deleteLayer(doc: Doc, layerId: string): Doc {
  const index = doc.layers.findIndex((l) => l.id === layerId)
  if (index < 0 || doc.layers.length < 2) return doc
  const target = (doc.layers[index - 1] ?? doc.layers[index + 1])!.id
  return {
    ...doc,
    layers: doc.layers.filter((l) => l.id !== layerId),
    pages: doc.pages.map((p) =>
      p.blocks.some((b) => b.layerId === layerId)
        ? { ...p, blocks: p.blocks.map((b) => (b.layerId === layerId ? { ...b, layerId: target } : b)) }
        : p
    )
  }
}

export function moveLayer(doc: Doc, layerId: string, delta: number): Doc {
  const from = doc.layers.findIndex((l) => l.id === layerId)
  const to = from + delta
  if (from < 0 || to < 0 || to >= doc.layers.length) return doc
  const layers = [...doc.layers]
  const [layer] = layers.splice(from, 1)
  layers.splice(to, 0, layer!)
  return { ...doc, layers }
}
