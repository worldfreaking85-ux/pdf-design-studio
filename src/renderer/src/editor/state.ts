import { useMemo } from 'react'
import { findPage } from '@/editor/model/docOps'
import type { Block, Doc } from '@/editor/model/types'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useView } from '@/store/viewStore'

export function activePageId(): string {
  const { pages } = useDocument.getState().doc
  const id = useView.getState().activePageId
  return pages.some((p) => p.id === id) ? id! : pages[0]!.id
}

/** The layer new objects go to: the chosen one, else the top-most unlocked visible layer. */
export function activeLayerId(): string {
  const { layers } = useDocument.getState().doc
  const chosen = layers.find((l) => l.id === useView.getState().activeLayerId)
  if (chosen) return chosen.id
  const usable = [...layers].reverse().find((l) => l.visible && !l.locked)
  return (usable ?? layers[layers.length - 1]!).id
}

export const isLocked = (doc: Doc, b: Block): boolean =>
  b.locked || doc.layers.some((l) => l.id === b.layerId && l.locked)

export interface SelectionInfo {
  pageId: string
  blocks: Block[]
  /** Selected blocks that may be modified (not locked, not on a locked layer). */
  editable: Block[]
  ids: Set<string>
  editableIds: Set<string>
}

export function getSelection(): SelectionInfo | null {
  const { pageId, ids } = useSelection.getState()
  if (!pageId || ids.length === 0) return null
  const doc = useDocument.getState().doc
  const page = findPage(doc, pageId)
  if (!page) return null
  const idSet = new Set(ids)
  const blocks = page.blocks.filter((b) => idSet.has(b.id))
  if (blocks.length === 0) return null
  const editable = blocks.filter((b) => !isLocked(doc, b))
  return { pageId, blocks, editable, ids: new Set(blocks.map((b) => b.id)), editableIds: new Set(editable.map((b) => b.id)) }
}

export function useSelectedBlocks(): Block[] {
  const pageId = useSelection((s) => s.pageId)
  const ids = useSelection((s) => s.ids)
  const page = useDocument((s) => findPage(s.doc, pageId))
  return useMemo(() => {
    if (!page || ids.length === 0) return []
    const set = new Set(ids)
    return page.blocks.filter((b) => set.has(b.id))
  }, [page, ids])
}

/**
 * Re-renders the caller whenever `fn()` changes after any editor store update.
 * `fn` must return a primitive.
 */
export function useLive<T extends string | number | boolean | null>(fn: () => T): T {
  useDocument(fn)
  useSelection(fn)
  useView(fn)
  return fn()
}
