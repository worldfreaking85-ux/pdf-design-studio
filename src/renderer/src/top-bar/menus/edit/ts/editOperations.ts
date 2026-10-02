import { findPage } from '@/editor/model/docOps'
import { activePageId } from '@/editor/state'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useUi } from '@/store/uiStore'
import { useView } from '@/store/viewStore'
import { finishEditing } from '@/editor/commands/helpers'

/** Drops selected ids that no longer exist after undo/redo. */
export function pruneSelection(): void {
  const { pageId, ids, select, clear } = useSelection.getState()
  const page = findPage(useDocument.getState().doc, pageId)
  if (!page || !pageId) return clear()
  const alive = new Set(page.blocks.map((b) => b.id))
  select(
    pageId,
    ids.filter((id) => alive.has(id))
  )
}

export function performUndo(): void {
  finishEditing()
  if (useDocument.getState().undo()) pruneSelection()
}

export function performRedo(): void {
  finishEditing()
  if (useDocument.getState().redo()) pruneSelection()
}

export function selectAllOnPage(): void {
  const { doc } = useDocument.getState()
  const pageId = activePageId()
  const hidden = new Set(doc.layers.filter((l) => !l.visible).map((l) => l.id))
  const ids = findPage(doc, pageId)!.blocks.filter((b) => !hidden.has(b.layerId)).map((b) => b.id)
  useSelection.getState().select(pageId, ids)
}

export function deselectAll(): void {
  if (useView.getState().preview) useView.getState().set({ preview: false })
  else useSelection.getState().clear()
}

export function openVersionHistory(): void {
  useUi.getState().setVersionsOpen(true)
}
