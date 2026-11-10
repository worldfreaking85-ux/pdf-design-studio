import { findPage } from '@/editor/model/docOps'
import { activePageId } from '@/editor/state'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useUi } from '@/store/uiStore'
import { useView } from '@/store/viewStore'
import { finishEditing } from '@/editor/commands/helpers'

import { scrollPageIntoView } from '@/editor/viewport'
import { toast } from '@/store/uiStore'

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
  const ok = useDocument.getState().undo()
  if (ok) {
    pruneSelection()
    const { doc } = useDocument.getState()
    const currentActive = useView.getState().activePageId
    const pageExists = doc.pages.some((p) => p.id === currentActive)
    if (!pageExists && doc.pages[0]) {
      useView.getState().set({ activePageId: doc.pages[0].id, editingId: null })
      scrollPageIntoView(doc.pages[0].id)
    }
    toast('Undo')
  } else {
    toast('Nothing to undo')
  }
}

export function performRedo(): void {
  finishEditing()
  const ok = useDocument.getState().redo()
  if (ok) {
    pruneSelection()
    const { doc } = useDocument.getState()
    const currentActive = useView.getState().activePageId
    const pageExists = doc.pages.some((p) => p.id === currentActive)
    if (!pageExists && doc.pages[0]) {
      useView.getState().set({ activePageId: doc.pages[0].id, editingId: null })
      scrollPageIntoView(doc.pages[0].id)
    }
    toast('Redo')
  } else {
    toast('Nothing to redo')
  }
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
