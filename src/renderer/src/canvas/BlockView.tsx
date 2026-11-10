import { memo, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { insertImageFile, pickImageFile, selectBlocks } from '@/editor/actions'
import { startImagePan, startMove, startResize, startRotate } from '@/editor/gestures'
import type { Block } from '@/editor/model/types'
import { useSelection } from '@/store/selectionStore'
import { useView } from '@/store/viewStore'
import { ImageContent } from './ImageContent'
import { ShapeContent } from './ShapeContent'
import { TextContent } from './TextContent'

const HANDLES = [
  ['nw', -1, -1],
  ['n', 0, -1],
  ['ne', 1, -1],
  ['e', 1, 0],
  ['se', 1, 1],
  ['s', 0, 1],
  ['sw', -1, 1],
  ['w', -1, 0]
] as const

const isPrimary = (e: ReactPointerEvent): boolean => e.button === 0 && !useView.getState().spacePan

function Handles({ block, pageId }: { block: Block; pageId: string }) {
  const onResize = (e: ReactPointerEvent, dx: number, dy: number): void => {
    if (!isPrimary(e)) return
    e.stopPropagation()
    startResize(e, pageId, block, dx, dy)
  }
  return (
    <>
      {HANDLES.map(([name, dx, dy]) => (
        <span key={name} data-handle={name} className={`handle h-${name}`} onPointerDown={(e) => onResize(e, dx, dy)} />
      ))}
      <span
        data-handle="rotate"
        className="handle h-rotate"
        title="Rotate (Shift = 15° steps)"
        onPointerDown={(e) => {
          if (!isPrimary(e)) return
          e.stopPropagation()
          startRotate(e, pageId, block)
        }}
      />
    </>
  )
}

interface Props {
  block: Block
  pageId: string
  locked: boolean
}

export const BlockView = memo(function BlockView({ block, pageId, locked }: Props) {
  const selected = useSelection((s) => s.pageId === pageId && s.ids.includes(block.id))
  const single = useSelection((s) => s.ids.length === 1)
  const editing = useView((s) => s.editingId === block.id)
  const preview = useView((s) => s.preview)
  const autoText = block.type === 'text' && block.autoHeight

  const style: CSSProperties = {
    left: block.x,
    top: block.y,
    width: block.w,
    height: autoText ? undefined : block.h,
    transform: block.rotation ? `rotate(${block.rotation}deg)` : undefined,
    opacity: block.opacity < 1 ? block.opacity : undefined
  }

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>): void => {
    if (!isPrimary(e) || useView.getState().tool !== 'select' || editing) return
    e.stopPropagation()
    if (e.shiftKey || e.ctrlKey || e.metaKey) {
      selectBlocks(pageId, [block.id], true)
      return
    }
    const sel = useSelection.getState()
    if (!(sel.pageId === pageId && sel.ids.includes(block.id))) selectBlocks(pageId, [block.id])
    else useView.getState().set({ activePageId: pageId })
    if (locked) return
    if (e.altKey && block.type === 'image') startImagePan(e, pageId, block)
    else startMove(e)
  }

  const onDoubleClick = (): void => {
    if (locked || preview) return
    if (block.type === 'text') {
      useSelection.getState().select(pageId, [block.id])
      useView.getState().set({ editingId: block.id })
      return
    }
    if (block.type === 'shape' || block.type === 'image') {
      useSelection.getState().select(pageId, [block.id])
      pickImageFile((file) => void insertImageFile(file))
      return
    }
  }

  let cls = `block ${block.type}`
  if (block.type === 'shape') {
    cls += ` shape-${block.shape}`
    if (block.story?.role === 'panel') cls += ' is-panel'
  }
  if (selected && !preview) cls += ' is-selected'
  if (locked) cls += ' is-locked'
  if (editing) cls += ' is-editing'

  return (
    <div data-block-id={block.id} className={cls} style={style} onPointerDown={onPointerDown} onDoubleClick={onDoubleClick}>
      {block.type === 'text' ? (
        <TextContent block={block} pageId={pageId} editing={editing} />
      ) : block.type === 'image' ? (
        <ImageContent block={block} />
      ) : (
        <ShapeContent block={block} />
      )}
      {selected && !preview && single && !locked && !editing && <Handles block={block} pageId={pageId} />}
      {selected && !preview && locked && (
        <span className="lock-badge">
          <Icon name="lock" size={12} />
        </span>
      )}
    </div>
  )
})
