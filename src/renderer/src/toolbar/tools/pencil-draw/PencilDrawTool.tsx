import { useCallback, useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useView } from '@/store/viewStore'
import { Dropdown } from '@/components/ui/Dropdown'
import { insertBlocks, placement } from '@/editor/actions'
import { makeText } from '@/editor/model/defaults'
import { activeLayerId } from '@/editor/state'
import { useDocument } from '@/store/documentStore'
import { uid } from '@/lib/ids'

/**
 * Pencil Draw Tool:
 * Single versatile tool for drawing Title and Paragraph on canvas.
 * Clicking activates canvas draw mode so the user can drag-and-draw any custom box.
 * Also provides quick 1-click options in dropdown.
 */
export function PencilDrawTool() {
  const tool = useView((s) => s.tool)
  const isDrawActive = tool === 'draw-text'
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const toggleDraw = () => {
    useView.getState().set({ tool: isDrawActive ? 'select' : 'draw-text' })
  }

  const quickInsertBoth = () => {
    close()
    const setup = useDocument.getState().doc.setup
    const layerId = activeLayerId()
    const p = placement(320, 150)
    const groupId = uid('g')
    const hBlock = {
      ...makeText('headline', setup, { x: p.x, y: p.y, layerId }, 'శీర్షిక (Title) ఇక్కడ రాయండి'),
      w: 320,
      h: 46,
      groupId
    }
    const bBlock = {
      ...makeText('body', setup, { x: p.x, y: p.y + 52, layerId }, 'ఇక్కడ మీ వార్తా కథనం లేదా పేరాగ్రాఫ్ టైప్ చేయండి లేదా పేస్ట్ చేయండి...'),
      w: 320,
      h: 98,
      groupId
    }
    insertBlocks([hBlock, bBlock])
    useView.getState().set({ tool: 'select', editingId: hBlock.id })
  }

  const quickInsertTitle = () => {
    close()
    const setup = useDocument.getState().doc.setup
    const made = makeText('headline', setup, { x: 0, y: 0, layerId: activeLayerId() })
    const placed = { ...made, ...placement(made.w, made.h) }
    insertBlocks([placed])
    useView.getState().set({ tool: 'select', editingId: placed.id })
  }

  const quickInsertParagraph = () => {
    close()
    const setup = useDocument.getState().doc.setup
    const made = makeText('body', setup, { x: 0, y: 0, layerId: activeLayerId() })
    const placed = { ...made, ...placement(made.w, made.h) }
    insertBlocks([placed])
    useView.getState().set({ tool: 'select', editingId: placed.id })
  }

  return (
    <div className="feature-btn-wrap">
      <button
        type="button"
        className={`feature-tool-btn pencil-btn${isDrawActive ? ' active' : ''}`}
        title={isDrawActive ? 'Pencil Draw ON: Click or drag on page to draw Title & Paragraph' : 'రాయండి: Click to draw Title & Paragraph on page'}
        aria-label="Pencil Draw Tool"
        onClick={toggleDraw}
      >
        <Icon name="pencil" size={15} />
        <span>Pencil</span>
      </button>

      <Dropdown
        open={open}
        onClose={close}
        trigger={
          <button
            type="button"
            className={`feature-tool-arrow${open ? ' open' : ''}`}
            title="Title & Paragraph Options"
            aria-label="Pencil Options"
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name="chevronDown" size={11} />
          </button>
        }
      >
        <div className="feature-menu-pop">
          <button
            type="button"
            className="feature-menu-item"
            onClick={() => {
              useView.getState().set({ tool: 'draw-text' })
              close()
            }}
          >
            <Icon name="pencil" size={14} />
            <span>పేజీపై డ్రా చేయండి (Draw on Canvas)</span>
          </button>
          <button type="button" className="feature-menu-item" onClick={quickInsertBoth}>
            <Icon name="spark" size={14} />
            <span>Title + Paragraph (రైట్ ఇన్)</span>
          </button>
          <div className="feature-menu-sep" />
          <button type="button" className="feature-menu-item" onClick={quickInsertTitle}>
            <Icon name="heading" size={14} />
            <span>శీర్షిక మాత్రమే (Title Only)</span>
          </button>
          <button type="button" className="feature-menu-item" onClick={quickInsertParagraph}>
            <Icon name="paragraph" size={14} />
            <span>పేరాగ్రాఫ్ మాత్రమే (Paragraph Only)</span>
          </button>
        </div>
      </Dropdown>
    </div>
  )
}
