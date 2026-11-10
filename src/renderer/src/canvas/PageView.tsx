import { memo, useMemo, useState, type CSSProperties, type DragEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { insertImageFile, NEWS_DRAG_TYPE, placeNews } from '@/editor/actions'
import { startDrawElement, startMarquee } from '@/editor/gestures'
import type { Page } from '@/editor/model/types'
import { useDocument } from '@/store/documentStore'
import { useView, isDrawTool } from '@/store/viewStore'
import { BlockView } from './BlockView'
import { Guides } from './Guides'

interface Props {
  page: Page
  index: number
  active: boolean
}

export const PageView = memo(function PageView({ page, index, active }: Props) {
  const setup = useDocument((s) => s.doc.setup)
  const layers = useDocument((s) => s.doc.layers)
  const zoom = useView((s) => s.zoom)
  const guides = useView((s) => s.guides)
  const preview = useView((s) => s.preview)
  const [dropping, setDropping] = useState(false)

  /** Visible blocks, bottom layer first; array order within a layer. */
  const items = useMemo(() => {
    const info = new Map(layers.map((l, i) => [l.id, { i, l }]))
    return page.blocks
      .map((block, order) => ({ block, order, layer: info.get(block.layerId) }))
      .filter((it) => it.layer?.l.visible ?? true)
      .sort((a, b) => {
        const layerDiff = (a.layer?.i ?? 0) - (b.layer?.i ?? 0)
        if (layerDiff !== 0) return layerDiff
        // Background panels (story.role === 'panel') must ALWAYS render behind content
        const aIsPanel = a.block.story?.role === 'panel' ? 0 : 1
        const bIsPanel = b.block.story?.role === 'panel' ? 0 : 1
        if (aIsPanel !== bIsPanel) return aIsPanel - bIsPanel
        return a.order - b.order
      })
      .map(({ block, layer }) => ({ block, locked: block.locked || (layer?.l.locked ?? false) }))
  }, [page.blocks, layers])

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const view = useView.getState()
    if (e.button !== 0 || view.spacePan) return
    if (isDrawTool(view.tool)) {
      if (view.activePageId !== page.id) view.set({ activePageId: page.id })
      startDrawElement(e, page.id, view.tool)
      return
    }
    if (view.tool !== 'select') return
    if (view.activePageId !== page.id) view.set({ activePageId: page.id })
    startMarquee(e, page.id)
  }

  const onDoubleClick = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const view = useView.getState()
    if (isDrawTool(view.tool)) {
      if (view.activePageId !== page.id) view.set({ activePageId: page.id })
      startDrawElement(e, page.id, view.tool)
    }
  }

  const pagePoint = (e: DragEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX - r.left) / zoom, y: (e.clientY - r.top) / zoom }
  }

  const accepts = (e: DragEvent): boolean => e.dataTransfer.types.includes(NEWS_DRAG_TYPE) || e.dataTransfer.types.includes('Files')

  const onDrop = (e: DragEvent<HTMLDivElement>): void => {
    if (!accepts(e)) return
    e.preventDefault()
    setDropping(false)
    const newsId = e.dataTransfer.getData(NEWS_DRAG_TYPE)
    if (newsId) {
      const p = pagePoint(e)
      placeNews(page.id, newsId, p.x, p.y)
      return
    }
    useView.getState().set({ activePageId: page.id })
    const p = pagePoint(e)
    const targetBlock = [...page.blocks].reverse().find(
      (b) => !b.locked && p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h
    )
    for (const file of Array.from(e.dataTransfer.files)) {
      if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name)) {
        void insertImageFile(file, p, targetBlock?.id)
      }
    }
  }

  const { width, height, margins } = setup
  const showFooter = setup.showFooter ?? true

  return (
    <div className={`page-col${active ? ' current' : ''}`}>
      <div className="page-frame" style={{ width: width * zoom, height: height * zoom }}>
        <div
          data-page-id={page.id}
          className={`page${dropping ? ' drop' : ''}`}
          style={
            {
              width,
              height,
              transform: zoom === 1 ? undefined : `scale(${zoom})`,
              '--handle-scale': 1 / zoom
            } as CSSProperties
          }
          onPointerDown={onPointerDown}
          onDoubleClick={onDoubleClick}
          onDragOver={(e) => {
            if (!accepts(e)) return
            e.preventDefault()
            e.dataTransfer.dropEffect = 'copy'
            if (!dropping) setDropping(true)
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false)
          }}
          onDrop={onDrop}
        >
          {!preview && <Guides setup={setup} guides={guides} />}
          {items.map(({ block, locked }) => (
            <BlockView key={block.id} block={block} pageId={page.id} locked={locked} />
          ))}
          {showFooter ? (
            <div
              className="page-footer"
              style={{ left: margins.left, right: margins.right, top: height - margins.bottom + Math.min(6, margins.bottom / 4) }}
            >
              {setup.footerText?.trim() && <span>{setup.footerText.trim()}</span>}
              {setup.showPageNumbers && <b>{index + 1}</b>}
            </div>
          ) : (
            setup.showPageNumbers && (
              <div className="folio" style={{ bottom: Math.max(4, margins.bottom / 2 - 8) }}>
                {index + 1}
              </div>
            )
          )}
          <div className="snap-line v" />
          <div className="snap-line h" />
          <div className="marquee" />
        </div>
      </div>
      <div className="page-label">Page {index + 1}</div>
    </div>
  )
})
