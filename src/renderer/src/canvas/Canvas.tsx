import './Canvas.css'

import { useEffect, useLayoutEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { trackPointer } from '@/editor/pointer'
import { clampZoom, fitZoom, registerCanvas } from '@/editor/viewport'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useView, isDrawTool } from '@/store/viewStore'
import { PageView } from './PageView'

/** Ctrl/⌘ + wheel zooms around the cursor. */
function useWheelZoom(ref: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent): void => {
      if (!e.ctrlKey && !e.metaKey) return
      e.preventDefault()
      const z0 = useView.getState().zoom
      const z1 = clampZoom(z0 * Math.exp(-e.deltaY * 0.0015))
      if (z1 === z0) return
      const r = el.getBoundingClientRect()
      const mx = e.clientX - r.left
      const my = e.clientY - r.top
      const cx = el.scrollLeft + mx
      const cy = el.scrollTop + my
      flushSync(() => useView.getState().set({ zoom: z1 }))
      el.scrollLeft = (cx * z1) / z0 - mx
      el.scrollTop = (cy * z1) / z0 - my
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [ref])
}

export function Canvas() {
  const ref = useRef<HTMLDivElement>(null)
  const pages = useDocument((s) => s.doc.pages)
  const { width, height } = useDocument((s) => s.doc.setup)
  const activeId = useView((s) => s.activePageId)
  const panning = useView((s) => s.tool === 'hand' || s.spacePan)
  const drawing = useView((s) => isDrawTool(s.tool))
  const preview = useView((s) => s.preview)
  const current = pages.some((p) => p.id === activeId) ? activeId : pages[0]?.id

  useLayoutEffect(() => {
    registerCanvas(ref.current)
    useView.getState().set({ zoom: fitZoom('width') })
    return () => registerCanvas(null)
  }, [])

  useWheelZoom(ref)

  const onPointerDownCapture = (e: ReactPointerEvent<HTMLDivElement>): void => {
    const v = useView.getState()
    if (!(e.button === 1 || (e.button === 0 && (v.tool === 'hand' || v.spacePan)))) return
    e.preventDefault()
    e.stopPropagation()
    const el = e.currentTarget
    const left = el.scrollLeft
    const top = el.scrollTop
    el.classList.add('is-grabbing')
    trackPointer(
      e,
      (dx, dy) => {
        el.scrollLeft = left - dx
        el.scrollTop = top - dy
      },
      () => el.classList.remove('is-grabbing'),
      0
    )
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (e.button === 0 && !(e.target as HTMLElement).closest('.page')) useSelection.getState().clear()
  }

  return (
    <section className="canvas-wrap" aria-label="Pages">
      <style>{`@page { size: ${width}px ${height}px; margin: 0 }`}</style>
      <div
        ref={ref}
        className={`canvas${panning ? ' is-panning' : ''}${drawing ? ' is-drawing' : ''}${preview ? ' is-preview' : ''}`}
        onPointerDownCapture={onPointerDownCapture}
        onPointerDown={onPointerDown}
      >
        <div className="pages">
          {pages.map((page, i) => (
            <PageView key={page.id} page={page} index={i} active={page.id === current} />
          ))}
        </div>
      </div>
    </section>
  )
}
