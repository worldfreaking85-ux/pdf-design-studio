/** Editor operations shared by commands, panels and the canvas. */
import { cloneBlocks, expandGroups, findPage, updateBlocks, addBlocks } from '@/editor/model/docOps'
import { columnSpan, makeImage, makeText } from '@/editor/model/defaults'
import type { Block, ImageBlock, ShapeBlock, TextBlock, TextStyle } from '@/editor/model/types'
import { activeLayerId, activePageId, getSelection } from '@/editor/state'
import { visibleCenter } from '@/editor/viewport'
import { uid } from '@/lib/ids'
import { readImageFile } from '@/lib/images'
import { clamp } from '@/lib/math'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { toast } from '@/store/uiStore'
import { useView } from '@/store/viewStore'

const doc = () => useDocument.getState().doc
const commit = (...args: Parameters<ReturnType<typeof useDocument.getState>['commit']>) =>
  useDocument.getState().commit(...args)

/** Selects blocks (whole groups) on a page. `additive` toggles them in/out of the current selection. */
export function selectBlocks(pageId: string, ids: readonly string[], additive = false): void {
  const page = findPage(doc(), pageId)
  if (!page) return
  const expanded = expandGroups(page.blocks, ids)
  const sel = useSelection.getState()
  if (additive && sel.pageId === pageId) {
    const current = new Set(sel.ids)
    const allIn = expanded.every((id) => current.has(id))
    for (const id of expanded) {
      if (allIn) current.delete(id)
      else current.add(id)
    }
    sel.select(pageId, page.blocks.filter((b) => current.has(b.id)).map((b) => b.id))
  } else {
    sel.select(pageId, expanded)
  }
  useView.getState().set({ activePageId: pageId })
}

/** Adds blocks to a page (default: active page, centred in view) and selects them. */
export function insertBlocks(blocks: Block[], pageId = activePageId(), coalesceKey?: string): void {
  commit((d) => addBlocks(d, pageId, blocks), coalesceKey)
  useSelection.getState().select(
    pageId,
    blocks.map((b) => b.id)
  )
  useView.getState().set({ activePageId: pageId })
}

/** Position for a new block of size w×h: centred in the visible part of the active page. */
export function placement(w: number, h: number, pageId = activePageId()) {
  const { width, height } = doc().setup
  const c = visibleCenter(pageId)
  return {
    x: Math.round(clamp(c.x - w / 2, 0, width - w)),
    y: Math.round(clamp(c.y - h / 2, 0, height - h)),
    layerId: activeLayerId()
  }
}

/** Applies `fn` to every editable selected block. Returns false when nothing was editable. */
export function updateSelected(fn: (b: Block) => Block, coalesceKey?: string): boolean {
  const sel = getSelection()
  if (!sel || sel.editable.length === 0) {
    toast(sel ? 'Selection is locked' : 'Select an item on the page first')
    return false
  }
  commit((d) => updateBlocks(d, sel.pageId, sel.editableIds, fn), coalesceKey)
  return true
}

export const setBlockProps = (patch: Partial<Pick<Block, 'x' | 'y' | 'w' | 'h' | 'rotation' | 'opacity' | 'layerId'>>, key?: string) =>
  updateSelected((b) => ({ ...b, ...patch }), key)

export const setTextStyle = (patch: Partial<TextStyle>, key?: string) =>
  updateSelected((b) => (b.type === 'text' ? { ...b, style: { ...b.style, ...patch } } : b), key)

export const setTextProps = (patch: Partial<Pick<TextBlock, 'autoHeight' | 'text'>>, key?: string) =>
  updateSelected((b) => (b.type === 'text' ? { ...b, ...patch } : b), key)

export const setImageProps = (
  patch: Partial<Omit<ImageBlock, 'id' | 'type' | 'layerId' | 'groupId' | 'locked'>>,
  key?: string
) => updateSelected((b) => (b.type === 'image' ? { ...b, ...patch } : b), key)

export const setShapeProps = (patch: Partial<Pick<ShapeBlock, 'fill' | 'stroke' | 'strokeWidth' | 'radius' | 'sides' | 'shape'>>, key?: string) =>
  updateSelected((b) => (b.type === 'shape' ? { ...b, ...patch } : b), key)

/** DataTransfer type used when dragging a news card onto a page. */
export const NEWS_DRAG_TYPE = 'application/x-newsdesk-news'

/** Drops a news story onto a page as a grouped set of image(s) + body text. */
export function placeNews(pageId: string, newsId: string, x: number, y: number): boolean {
  const d = doc()
  const item = d.news.find((n) => n.id === newsId)
  if (!item || !findPage(d, pageId)) return false
  const { setup } = d
  const assets = useDocument.getState().assets
  const w = columnSpan(setup, 2)
  const groupId = uid('g')
  const layerId = activeLayerId()
  let cy = 0
  const blocks: Block[] = []
  for (const assetId of item.images) {
    const asset = assets[assetId]
    const block = makeImage(setup, { x: 0, y: cy, layerId }, assetId, asset?.w ?? 0, asset?.h ?? 0)
    const h = block.naturalW ? Math.round((w * block.naturalH) / block.naturalW) : Math.round(w * 0.66)
    blocks.push({ ...block, w, h, groupId })
    cy += h + 8
  }
  const text = makeText('body', setup, { x: 0, y: cy, layerId }, item.text)
  blocks.push({ ...text, w, groupId })
  const totalH = cy + text.h
  const ox = clamp(x - w / 2, 0, setup.width - w)
  const oy = clamp(y - 20, 0, Math.max(0, setup.height - totalH))
  insertBlocks(
    blocks.map((b) => ({ ...b, x: Math.round(b.x + ox), y: Math.round(b.y + oy) })),
    pageId
  )
  const pageN = d.pages.findIndex((p) => p.id === pageId) + 1
  toast(`News ${item.n} placed on Page ${pageN}`)
  return true
}

export async function insertImageFile(file: File): Promise<void> {
  const asset = await readImageFile(file)
  if (!asset) return toast('That file is not a supported image')
  const assetId = useDocument.getState().addAsset(asset)
  const block = makeImage(doc().setup, { x: 0, y: 0, layerId: activeLayerId() }, assetId, asset.w, asset.h)
  insertBlocks([{ ...block, ...placement(block.w, block.h) }])
}

/** Swaps the picture of the selected image frame, keeping its frame. */
export async function replaceImageFile(file: File): Promise<void> {
  const asset = await readImageFile(file)
  if (!asset) return toast('That file is not a supported image')
  const assetId = useDocument.getState().addAsset(asset)
  setImageProps({ assetId, naturalW: asset.w, naturalH: asset.h, zoom: 1, panX: 0, panY: 0 })
}

let filePicker: HTMLInputElement | null = null

/** Opens the OS image picker without needing an <input> in every component. */
export function pickImageFile(onFile: (file: File) => void): void {
  filePicker ??= Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' })
  filePicker.onchange = () => {
    const file = filePicker?.files?.[0]
    if (filePicker) filePicker.value = ''
    if (file) onFile(file)
  }
  filePicker.click()
}

export function duplicateSelection(): void {
  const sel = getSelection()
  if (!sel) return
  const copies = cloneBlocks(sel.blocks, 16, 16).map((b) => ({ ...b, locked: false }))
  insertBlocks(copies, sel.pageId)
}
