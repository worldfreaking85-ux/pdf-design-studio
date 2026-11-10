/**
 * Canvas drag gestures. While dragging, DOM styles are written directly
 * (no React renders); the document is committed once on release.
 */
import type { PointerEvent as ReactPointerEvent } from 'react'
import { selectBlocks } from '@/editor/actions'
import { MIN_BLOCK, columnSpan, makeText, makeShape } from '@/editor/model/defaults'
import { addBlocks, findPage, updateBlocks } from '@/editor/model/docOps'
import { normalizeAngle, rectsIntersect, rotateVec, unionRects } from '@/editor/model/geometry'
import type { Block, ImageBlock, TextBlock } from '@/editor/model/types'
import { blockBounds, blockElement, blockRect } from '@/editor/measure'
import { trackPointer } from '@/editor/pointer'
import { createSnapper } from '@/editor/snapping'
import { activeLayerId, getSelection } from '@/editor/state'
import { uid } from '@/lib/ids'
import { clamp, round2 } from '@/lib/math'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useView, type Tool } from '@/store/viewStore'

const commit = (...args: Parameters<ReturnType<typeof useDocument.getState>['commit']>) =>
  useDocument.getState().commit(...args)
const pageElement = (pageId: string) => document.querySelector<HTMLElement>(`[data-page-id="${CSS.escape(pageId)}"]`)

/** Moves every editable selected block (whole groups) with snapping and page clamping. */
export function startMove(e: ReactPointerEvent<Element>): void {
  const sel = getSelection()
  if (!sel || sel.editable.length === 0) return
  const { zoom } = useView.getState()
  const { width, height } = useDocument.getState().doc.setup
  const movers = sel.editable.map((b) => ({ b, el: blockElement(b.id) }))
  const bounds = unionRects(sel.editable.map(blockBounds))!
  const snapper = createSnapper(sel.pageId, sel.ids, pageElement(sel.pageId))
  // Keeps the selection on the page; a selection larger than the page may extend past one edge.
  const minX = Math.min(0, width - bounds.w) - bounds.x
  const maxX = Math.max(0, width - bounds.w) - bounds.x
  const minY = Math.min(0, height - bounds.h) - bounds.y
  const maxY = Math.max(0, height - bounds.h) - bounds.y
  let fdx = 0
  let fdy = 0

  trackPointer(
    e,
    (dx, dy, ev) => {
      const s = snapper.snap(bounds.x + dx / zoom, bounds.y + dy / zoom, bounds.w, bounds.h, ev.altKey)
      fdx = round2(clamp(s.x - bounds.x, minX, maxX))
      fdy = round2(clamp(s.y - bounds.y, minY, maxY))
      for (const { b, el } of movers) {
        if (!el) continue
        el.style.left = `${round2(b.x + fdx)}px`
        el.style.top = `${round2(b.y + fdy)}px`
      }
    },
    (moved) => {
      snapper.hide()
      if (!moved || (fdx === 0 && fdy === 0)) return
      commit((d) => updateBlocks(d, sel.pageId, sel.editableIds, (b) => ({ ...b, x: round2(b.x + fdx), y: round2(b.y + fdy) })))
    }
  )
}

/** Resize from a handle. dirX/dirY ∈ {-1, 0, 1}; the opposite edge/corner stays fixed, also when rotated. */
export function startResize(e: ReactPointerEvent<Element>, pageId: string, block: Block, dirX: number, dirY: number): void {
  const el = blockElement(block.id)
  if (!el) return
  const { zoom, lockAspect } = useView.getState()
  const r = blockRect(block)
  const angle = block.rotation
  const cx = r.x + r.w / 2
  const cy = r.y + r.h / 2
  const [ax, ay] = rotateVec((-dirX * r.w) / 2, (-dirY * r.h) / 2, angle)
  const anchorX = cx + ax
  const anchorY = cy + ay
  const ratio = r.w / r.h || 1
  const autoText = block.type === 'text' && block.autoHeight
  const changesHeight = dirY !== 0 || (lockAspect && dirX !== 0)
  let next = r

  trackPointer(
    e,
    (dx, dy, ev) => {
      const [lx, ly] = rotateVec(dx / zoom, dy / zoom, -angle)
      let w = dirX ? Math.max(MIN_BLOCK, r.w + dirX * lx) : r.w
      let h = dirY ? Math.max(MIN_BLOCK, r.h + dirY * ly) : r.h
      if (lockAspect || ev.shiftKey) {
        if (dirX && dirY) {
          const s = Math.max(w / r.w, h / r.h)
          w = r.w * s
          h = r.h * s
        } else if (dirX) h = w / ratio
        else w = h * ratio
      }
      w = Math.round(w)
      h = Math.round(h)
      const [ox, oy] = rotateVec((dirX * w) / 2, (dirY * h) / 2, angle)
      next = { x: round2(anchorX + ox - w / 2), y: round2(anchorY + oy - h / 2), w, h }
      el.style.left = `${next.x}px`
      el.style.top = `${next.y}px`
      el.style.width = `${next.w}px`
      if (!autoText || changesHeight || ev.shiftKey) el.style.height = `${next.h}px`
    },
    (moved, ev) => {
      if (!moved) return
      const fixHeight = !autoText || changesHeight || (ev?.shiftKey ?? false)
      commit((d) =>
        updateBlocks(d, pageId, new Set([block.id]), (b) => {
          const patch = fixHeight ? next : { x: next.x, y: next.y, w: next.w, h: b.h }
          return b.type === 'text' && fixHeight ? { ...b, ...patch, autoHeight: false } : { ...b, ...patch }
        })
      )
    },
    0
  )
}

export function startRotate(e: ReactPointerEvent<Element>, pageId: string, block: Block): void {
  const el = blockElement(block.id)
  if (!el) return
  const box = el.getBoundingClientRect()
  const cx = box.left + box.width / 2
  const cy = box.top + box.height / 2
  const a0 = Math.atan2(e.clientY - cy, e.clientX - cx)
  let rotation = block.rotation

  trackPointer(
    e,
    (_dx, _dy, ev) => {
      const a = Math.atan2(ev.clientY - cy, ev.clientX - cx)
      rotation = block.rotation + ((a - a0) * 180) / Math.PI
      if (ev.shiftKey) rotation = Math.round(rotation / 15) * 15
      el.style.transform = `rotate(${rotation}deg)`
    },
    (moved) => {
      if (!moved) return
      const value = normalizeAngle(rotation)
      commit((d) => updateBlocks(d, pageId, new Set([block.id]), (b) => ({ ...b, rotation: value })))
    },
    0
  )
}

/** Alt+drag on an image moves the picture inside its frame (crop position). */
export function startImagePan(e: ReactPointerEvent<Element>, pageId: string, block: ImageBlock): void {
  const img = blockElement(block.id)?.querySelector('img')
  if (!img) return
  const { zoom } = useView.getState()
  let panX = block.panX
  let panY = block.panY
  const apply = (): void => {
    img.style.transform = `translate(${panX}%, ${panY}%) scale(${block.zoom})`
  }

  trackPointer(
    e,
    (dx, dy) => {
      panX = clamp(block.panX + (dx / zoom / block.w) * 100, -100, 100)
      panY = clamp(block.panY + (dy / zoom / block.h) * 100, -100, 100)
      apply()
    },
    (moved) => {
      if (!moved) return
      const x = Math.round(panX * 10) / 10
      const y = Math.round(panY * 10) / 10
      commit((d) => updateBlocks(d, pageId, new Set([block.id]), (b) => ({ ...b, panX: x, panY: y })))
    }
  )
}

/** Rubber-band selection on empty page space. */
export function startMarquee(e: ReactPointerEvent<HTMLElement>, pageId: string): void {
  const pageEl = e.currentTarget
  const box = pageEl.querySelector<HTMLElement>('.marquee')
  const { zoom } = useView.getState()
  const rect = pageEl.getBoundingClientRect()
  const x0 = (e.clientX - rect.left) / zoom
  const y0 = (e.clientY - rect.top) / zoom
  const additive = e.shiftKey || e.ctrlKey || e.metaKey
  let area = { x: x0, y: y0, w: 0, h: 0 }

  trackPointer(
    e,
    (dx, dy) => {
      const x1 = x0 + dx / zoom
      const y1 = y0 + dy / zoom
      area = { x: Math.min(x0, x1), y: Math.min(y0, y1), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) }
      if (box) {
        Object.assign(box.style, {
          display: 'block',
          left: `${area.x}px`,
          top: `${area.y}px`,
          width: `${area.w}px`,
          height: `${area.h}px`
        })
      }
    },
    (moved) => {
      if (box) box.style.display = 'none'
      if (!moved) {
        if (!additive) useSelection.getState().clear()
        return
      }
      const { doc } = useDocument.getState()
      const hidden = new Set(doc.layers.filter((l) => !l.visible).map((l) => l.id))
      const hits = (findPage(doc, pageId)?.blocks ?? [])
        .filter((b) => !hidden.has(b.layerId) && rectsIntersect(area, blockBounds(b)))
        .map((b) => b.id)
      if (hits.length) selectBlocks(pageId, hits, additive)
      else if (!additive) useSelection.getState().clear()
    }
  )
}

/**
 * Flexible Draw & Tap Tool:
 * Allows user to either drag with cursor to draw a custom box or double-tap / single-click
 * to place Headline, Sub-headline, Normal Paragraph, U-shape, or L-shape layout.
 */
export function startDrawElement(
  e: ReactPointerEvent<HTMLElement>,
  pageId: string,
  tool: Tool = useView.getState().tool
): void {
  const pageEl = e.currentTarget
  const box = pageEl.querySelector<HTMLElement>('.marquee')
  const { zoom } = useView.getState()
  const rect = pageEl.getBoundingClientRect()
  const x0 = (e.clientX - rect.left) / zoom
  const y0 = (e.clientY - rect.top) / zoom
  let area = { x: x0, y: y0, w: 0, h: 0 }

  trackPointer(
    e,
    (dx, dy) => {
      const x1 = x0 + dx / zoom
      const y1 = y0 + dy / zoom
      area = {
        x: Math.round(Math.min(x0, x1)),
        y: Math.round(Math.min(y0, y1)),
        w: Math.round(Math.abs(x1 - x0)),
        h: Math.round(Math.abs(y1 - y0))
      }
      if (box) {
        Object.assign(box.style, {
          display: 'block',
          left: `${area.x}px`,
          top: `${area.y}px`,
          width: `${area.w}px`,
          height: `${area.h}px`,
          border: '2px dashed #0284c7',
          backgroundColor: 'rgba(2, 132, 199, 0.12)'
        })
      }
    },
    (moved) => {
      if (box) {
        box.style.display = 'none'
        box.style.border = ''
        box.style.backgroundColor = ''
      }
      const setup = useDocument.getState().doc.setup
      const layerId = activeLayerId()
      const isDragged = moved && (area.w >= 24 || area.h >= 24)

      let createdBlocks: Block[] = []
      let focusId: string | null = null

      if (tool === 'draw-headline') {
        const w = isDragged ? Math.max(80, area.w) : Math.round(columnSpan(setup, 3))
        const h = isDragged ? Math.max(32, area.h) : 52
        const x = isDragged ? area.x : Math.round(x0)
        const y = isDragged ? area.y : Math.round(y0)
        const base = makeText('headline', setup, { x, y, layerId }, 'శీర్షిక (Headline) ఇక్కడ రాయండి')
        const block: TextBlock = {
          ...base,
          w,
          h,
          style: {
            ...base.style,
            align: 'center'
          }
        }
        createdBlocks = [block]
        focusId = block.id
      } else if (tool === 'draw-subheadline') {
        const w = isDragged ? Math.max(80, area.w) : Math.round(columnSpan(setup, 3))
        const h = isDragged ? Math.max(26, area.h) : 38
        const x = isDragged ? area.x : Math.round(x0)
        const y = isDragged ? area.y : Math.round(y0)
        const base = makeText('subtitle', setup, { x, y, layerId }, 'ఉప శీర్షిక (Sub-headline) ఇక్కడ రాయండి')
        const block: TextBlock = {
          ...base,
          w,
          h,
          style: {
            ...base.style,
            align: 'center'
          }
        }
        createdBlocks = [block]
        focusId = block.id
      } else if (tool === 'draw-paragraph') {
        const w = isDragged ? Math.max(80, area.w) : Math.round(columnSpan(setup, 2))
        const h = isDragged ? Math.max(40, area.h) : 150
        const x = isDragged ? area.x : Math.round(x0)
        const y = isDragged ? area.y : Math.round(y0)
        const base = makeText('body', setup, { x, y, layerId }, 'ఇక్కడ మీ వార్తా కథనం లేదా పేరాగ్రాఫ్ టైప్ చేయండి లేదా పేస్ట్ చేయండి...')
        const block: TextBlock = {
          ...base,
          w,
          h,
          style: {
            ...base.style,
            align: 'justify'
          }
        }
        createdBlocks = [block]
        focusId = block.id
      } else if (tool === 'draw-u-shape') {
        // U-Shape: Left text, Middle photo, Right text, and text continuing underneath across full width
        const w = isDragged ? Math.max(160, area.w) : Math.round(columnSpan(setup, 3))
        const h = isDragged ? Math.max(120, area.h) : 220
        const x = isDragged ? area.x : Math.round(x0)
        const y = isDragged ? area.y : Math.round(y0)
        const groupId = uid('g')

        const topH = Math.round(h * 0.58)
        const bottomH = Math.max(40, h - topH - 6)
        const colW = Math.round((w - 16) / 3)
        const photoW = colW
        const photoX = x + colW + 8

        const baseLeft = makeText('body', setup, { x, y, layerId }, 'ప్రధాన వార్తా కథనం మొదటి భాగం ఇక్కడ రాయండి. సిలబుల్ సమతూకంతో అక్షరాలు సమానంగా విస్తరిస్తాయి...')
        const leftBlock: TextBlock = {
          ...baseLeft,
          w: colW,
          h: topH,
          groupId,
          style: { ...baseLeft.style, align: 'justify' }
        }
        const imgBlock: Block = {
          ...makeShape('rect', setup, { x: photoX, y, layerId }),
          w: photoW,
          h: topH,
          fill: '#e2e8f0',
          stroke: '#cbd5e1',
          strokeWidth: 1,
          groupId
        }
        const baseRight = makeText('body', setup, { x: photoX + photoW + 8, y, layerId }, 'వార్తా కథనం కొనసాగింపు కుడివైపు కాలమ్‌లో సాగుతుంది. ప్రతీ అక్షరం చక్కని అమరికతో దర్శనమిస్తుంది...')
        const rightBlock: TextBlock = {
          ...baseRight,
          w: w - (photoX + photoW + 8 - x),
          h: topH,
          groupId,
          style: { ...baseRight.style, align: 'justify' }
        }
        const baseBottom = makeText('body', setup, { x, y: y + topH + 6, layerId }, 'ఇక్కడ వార్తా కథనం పూర్తి పాఠం క్రింద మొత్తం వెడల్పున సజావుగా కొనసాగుతుంది...')
        const bottomBlock: TextBlock = {
          ...baseBottom,
          w,
          h: bottomH,
          groupId,
          style: { ...baseBottom.style, align: 'justify' }
        }
        createdBlocks = [leftBlock, imgBlock, rightBlock, bottomBlock]
        focusId = leftBlock.id
      } else if (tool === 'draw-l-shape') {
        // L-Shape: Left text, Right photo, and text continuing underneath across full width
        const w = isDragged ? Math.max(140, area.w) : Math.round(columnSpan(setup, 2))
        const h = isDragged ? Math.max(100, area.h) : 200
        const x = isDragged ? area.x : Math.round(x0)
        const y = isDragged ? area.y : Math.round(y0)
        const groupId = uid('g')

        const topH = Math.round(h * 0.58)
        const bottomH = Math.max(40, h - topH - 6)
        const textW = Math.round((w - 8) * 0.52)
        const photoW = w - textW - 8

        const baseLeft = makeText('body', setup, { x, y, layerId }, 'L-ఆకారపు పత్రికా రూపకల్పనలో ఎడమవైపు కథనం చక్కగా అమరి ఉంటుంది...')
        const leftBlock: TextBlock = {
          ...baseLeft,
          w: textW,
          h: topH,
          groupId,
          style: { ...baseLeft.style, align: 'justify' }
        }
        const imgBlock: Block = {
          ...makeShape('rect', setup, { x: x + textW + 8, y, layerId }),
          w: photoW,
          h: topH,
          fill: '#e2e8f0',
          stroke: '#cbd5e1',
          strokeWidth: 1,
          groupId
        }
        const baseBottom = makeText('body', setup, { x, y: y + topH + 6, layerId }, 'క్రింది భాగంలో మిగిలిన వార్త మొత్తం వెడల్పున సమతుల్యమైన జస్టిఫికేషన్‌తో కొనసాగుతుంది...')
        const bottomBlock: TextBlock = {
          ...baseBottom,
          w,
          h: bottomH,
          groupId,
          style: { ...baseBottom.style, align: 'justify' }
        }
        createdBlocks = [leftBlock, imgBlock, bottomBlock]
        focusId = leftBlock.id
      } else {
        // Default Pencil Draw (Headline + Paragraph box)
        const w = isDragged ? Math.max(80, area.w) : Math.round(columnSpan(setup, 2))
        const h = isDragged ? Math.max(50, area.h) : 150
        const x = isDragged ? area.x : Math.round(x0)
        const y = isDragged ? area.y : Math.round(y0)
        const groupId = uid('g')
        const headlineH = Math.round(Math.min(48, Math.max(30, h * 0.32)))
        const bodyH = Math.max(36, h - headlineH - 6)

        const headlineBlock: TextBlock = {
          ...makeText('headline', setup, { x, y, layerId }, 'శీర్షిక (Title) ఇక్కడ రాయండి'),
          w,
          h: headlineH,
          groupId,
          style: { ...makeText('headline', setup, { x, y, layerId }).style, align: 'center' }
        }
        const bodyBlock: TextBlock = {
          ...makeText('body', setup, { x, y: y + headlineH + 6, layerId }, 'ఇక్కడ మీ వార్తా కథనం లేదా పేరాగ్రాఫ్ టైప్ చేయండి లేదా పేస్ట్ చేయండి...'),
          w,
          h: bodyH,
          groupId,
          style: { ...makeText('body', setup, { x, y, layerId }).style, align: 'justify' }
        }
        createdBlocks = [headlineBlock, bodyBlock]
        focusId = headlineBlock.id
      }

      if (createdBlocks.length) {
        commit((d) => addBlocks(d, pageId, createdBlocks))
        selectBlocks(pageId, createdBlocks.map((b) => b.id))
        useView.getState().set({ activePageId: pageId, tool: 'select', editingId: focusId })
      }
    }
  )
}

export const startDrawText = startDrawElement

