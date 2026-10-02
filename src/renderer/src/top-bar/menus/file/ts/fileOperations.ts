import { createDoc } from '@/editor/model/defaults'
import { deserialize, serialize } from '@/editor/fileFormat'
import { fitZoom } from '@/editor/viewport'
import { isDirty, useDocument, type DocumentSnapshot } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { toast } from '@/store/uiStore'
import { useView } from '@/store/viewStore'
import { finishEditing, nextFrame } from '@/editor/commands/helpers'

export function editionName(path = useDocument.getState().filePath): string {
  return path?.split(/[\\/]/).pop()?.replace(/\.newsdesk$/i, '') ?? 'Untitled edition'
}

export const confirmDiscard = (): boolean => !isDirty() || window.confirm('You have unsaved changes. Discard them?')

export function desktopOrWarn() {
  if (!window.desktop) toast('This action is available in the desktop app')
  return window.desktop
}

export function loadSnapshot(snapshot: DocumentSnapshot): void {
  useDocument.getState().load(snapshot)
  useSelection.getState().clear()
  useView.getState().set({ activePageId: null, activeLayerId: null, editingId: null })
  requestAnimationFrame(() => useView.getState().set({ zoom: fitZoom('width') }))
}

export async function saveDocument(saveAs: boolean): Promise<void> {
  const desktop = desktopOrWarn()
  if (!desktop) return
  finishEditing()
  const s = useDocument.getState()
  const docAtSave = s.doc
  try {
    const path = await desktop.saveFile({
      path: saveAs ? null : s.filePath,
      content: serialize(s),
      suggestedName: editionName()
    })
    if (!path) return
    useDocument.getState().markSaved(path, docAtSave)
    toast(`Saved “${editionName(path)}”`)
  } catch (e) {
    toast(`Could not save: ${e instanceof Error ? e.message : String(e)}`)
  }
}

export async function openDocument(): Promise<void> {
  const desktop = desktopOrWarn()
  if (!desktop || !confirmDiscard()) return
  try {
    const file = await desktop.openFile()
    if (!file) return
    loadSnapshot({ ...deserialize(file.content), filePath: file.path })
    toast(`Opened “${editionName(file.path)}”`)
  } catch (e) {
    toast(e instanceof Error ? e.message : 'Could not open the file')
  }
}

/** Hides selection/editing chrome, sets 1:1 preview scale, waits for a clean frame, then runs `fn`. */
export async function withCleanPage(fn: () => Promise<void> | void): Promise<void> {
  finishEditing()
  useSelection.getState().clear()
  const prevPreview = useView.getState().preview
  const prevZoom = useView.getState().zoom
  useView.getState().set({ preview: true, zoom: 1 })
  await nextFrame()
  try {
    await fn()
  } finally {
    useView.getState().set({ preview: prevPreview, zoom: prevZoom })
    await nextFrame()
  }
}

export function createNewDocument(): void {
  if (!confirmDiscard()) return
  loadSnapshot({ doc: createDoc(), assets: {}, versions: [], filePath: null })
  toast('New edition created')
}

export async function exportPdfDocument(): Promise<void> {
  const desktop = desktopOrWarn()
  if (!desktop) return
  await withCleanPage(async () => {
    const { width, height } = useDocument.getState().doc.setup
    try {
      const path = await desktop.exportPdf({ width, height, suggestedName: editionName() })
      if (path) toast(`PDF exported: ${path.split(/[\\/]/).pop()}`)
    } catch (e) {
      toast(`PDF export failed: ${e instanceof Error ? e.message : String(e)}`)
    }
  })
}
