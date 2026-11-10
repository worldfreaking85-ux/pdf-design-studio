import { cloneBlocks, expandGroups, findPage, updateBlocks, addBlocks } from '@/editor/model/docOps'
import { columnSpan, makeImage, makeText } from '@/editor/model/defaults'
import type { Block, ImageBlock, ImageShape, ShapeBlock, ShapeKind, TextBlock, TextStyle } from '@/editor/model/types'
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

function ensureImageFile(file: File): File {
  if (file.type && file.type.startsWith('image/')) return file
  const ext = file.name.split('.').pop()?.toLowerCase()
  const mimeMap: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    svg: 'image/svg+xml',
    bmp: 'image/bmp',
    avif: 'image/avif'
  }
  const mime = ext ? mimeMap[ext] : undefined
  if (mime) {
    return new File([file], file.name, { type: mime })
  }
  return file
}

export function mapShapeKindToImageShape(kind: ShapeKind): ImageShape {
  switch (kind) {
    case 'ellipse':
      return 'circle'
    case 'rounded':
      return 'rounded'
    case 'polygon':
      return 'hexagon'
    case 'rect':
    case 'line':
    case 'arrow':
    case 'divider':
    default:
      return 'rectangle'
  }
}

/**
 * Fills a ShapeBlock (e.g. circle, rounded rectangle, polygon) with an image,
 * converting it into an ImageBlock that fits the exact shape geometry and position.
 */
export function fillShapeWithImage(
  shape: ShapeBlock,
  assetId: string,
  naturalW: number,
  naturalH: number,
  pageId = activePageId()
): void {
  const imgShape = mapShapeKindToImageShape(shape.shape)
  const borderWidth = shape.stroke ? Math.max(1, shape.strokeWidth) : 0
  const borderColor = shape.stroke || '#000000'

  const imageBlock: ImageBlock = {
    id: shape.id,
    type: 'image',
    x: shape.x,
    y: shape.y,
    w: shape.w,
    h: shape.h,
    rotation: shape.rotation,
    opacity: shape.opacity,
    locked: shape.locked,
    layerId: shape.layerId,
    groupId: shape.groupId,
    story: shape.story,
    assetId,
    naturalW,
    naturalH,
    fit: 'cover',
    zoom: 1,
    panX: 0,
    panY: 0,
    borderWidth,
    borderColor,
    shape: imgShape
  }

  commit((d) => updateBlocks(d, pageId, new Set([shape.id]), () => imageBlock))
  useSelection.getState().select(pageId, [shape.id])
  toast(`Image fitted to ${shape.shape === 'ellipse' ? 'Circle' : shape.shape}`)
}

export async function insertImageFile(
  rawFile: File,
  atPoint?: { x: number; y: number },
  targetBlockId?: string
): Promise<void> {
  const file = ensureImageFile(rawFile)
  const asset = await readImageFile(file)
  if (!asset) return toast('That file is not a supported image')
  const assetId = useDocument.getState().addAsset(asset)

  // 1. If targetBlockId is provided (e.g. dropped on a specific block)
  if (targetBlockId) {
    const pageId = activePageId()
    const page = findPage(doc(), pageId)
    const target = page?.blocks.find((b) => b.id === targetBlockId)
    if (target && !target.locked) {
      if (target.type === 'shape') {
        fillShapeWithImage(target, assetId, asset.w, asset.h, pageId)
        return
      }
      if (target.type === 'image') {
        commit((d) =>
          updateBlocks(d, pageId, new Set([target.id]), (b) =>
            b.type === 'image'
              ? { ...b, assetId, naturalW: asset.w, naturalH: asset.h, zoom: 1, panX: 0, panY: 0 }
              : b
          )
        )
        useSelection.getState().select(pageId, [target.id])
        toast('Image updated')
        return
      }
    }
  }

  // 2. If a single editable block is currently selected on the active page
  const sel = getSelection()
  const target = sel?.blocks[0]
  if (sel && sel.blocks.length === 1 && target && !target.locked) {
    if (target.type === 'shape') {
      fillShapeWithImage(target, assetId, asset.w, asset.h, sel.pageId)
      return
    }
    if (target.type === 'image') {
      setImageProps({ assetId, naturalW: asset.w, naturalH: asset.h, zoom: 1, panX: 0, panY: 0 })
      toast('Image updated')
      return
    }
  }

  // 3. Otherwise, insert a new image block on the page
  const pageId = activePageId()
  const block = makeImage(doc().setup, { x: 0, y: 0, layerId: activeLayerId() }, assetId, asset.w, asset.h)
  const pos = atPoint
    ? {
        x: Math.round(clamp(atPoint.x - block.w / 2, 0, doc().setup.width - block.w)),
        y: Math.round(clamp(atPoint.y - block.h / 2, 0, doc().setup.height - block.h)),
        layerId: activeLayerId()
      }
    : placement(block.w, block.h, pageId)

  insertBlocks([{ ...block, ...pos }], pageId)
}

/** Swaps the picture of the selected image frame, keeping its frame. */
export async function replaceImageFile(file: File): Promise<void> {
  const asset = await readImageFile(ensureImageFile(file))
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
