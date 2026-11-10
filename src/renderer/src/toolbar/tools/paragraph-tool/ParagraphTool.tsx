import { useCallback, useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useView } from '@/store/viewStore'
import { Dropdown } from '@/components/ui/Dropdown'

/**
 * Paragraph Tool (P):
 * Allows user to choose Normal Paragraph, U-Shape, or L-Shape, then drag on canvas to draw or click/double-tap to place.
 */
export function ParagraphTool() {
  const tool = useView((s) => s.tool)
  const isUShape = tool === 'draw-u-shape'
  const isLShape = tool === 'draw-l-shape'
  const isNormal = tool === 'draw-paragraph'
  const isParagraphActive = isNormal || isUShape || isLShape
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const currentLabel = isUShape ? 'U-Shape' : isLShape ? 'L-Shape' : 'Paragraph'

  const toggleParagraph = () => {
    useView.getState().set({
      tool: isParagraphActive
        ? 'select'
        : isUShape
        ? 'draw-u-shape'
        : isLShape
        ? 'draw-l-shape'
        : 'draw-paragraph'
    })
  }

  const selectMode = (mode: 'draw-paragraph' | 'draw-u-shape' | 'draw-l-shape') => {
    close()
    useView.getState().set({ tool: mode })
  }

  return (
    <Dropdown
      className="feature-btn-wrap"
      open={open}
      onClose={close}
      align="left"
      trigger={
        <>
          <button
            type="button"
            className={`feature-tool-btn paragraph-btn${isParagraphActive ? ' active' : ''}`}
            title={
              isParagraphActive
                ? `${currentLabel} Mode Active: Click or drag on page to place`
                : `${currentLabel}: Click to draw or double-tap on page to place`
            }
            aria-label="Paragraph Tool (P)"
            onClick={toggleParagraph}
          >
            <span style={{ fontWeight: 800, fontSize: '13px' }}>P</span>
            <span>{currentLabel}</span>
          </button>

          <button
            type="button"
            className={`feature-tool-arrow${open ? ' open' : ''}`}
            title="Paragraph, U-Shape & L-Shape Options"
            aria-label="Paragraph Options"
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name="chevronDown" size={11} />
          </button>
        </>
      }
    >
      <div className="feature-menu-pop">
        <button
          type="button"
          className={`feature-menu-item${tool === 'draw-paragraph' ? ' active' : ''}`}
          onClick={() => selectMode('draw-paragraph')}
        >
          <Icon name="paragraph" size={14} />
          <span>Normal Paragraph</span>
        </button>

        <button
          type="button"
          className={`feature-menu-item${tool === 'draw-u-shape' ? ' active' : ''}`}
          onClick={() => selectMode('draw-u-shape')}
        >
          <Icon name="spark" size={14} />
          <span>U-Shape Paragraph</span>
        </button>

        <button
          type="button"
          className={`feature-menu-item${tool === 'draw-l-shape' ? ' active' : ''}`}
          onClick={() => selectMode('draw-l-shape')}
        >
          <Icon name="spark" size={14} />
          <span>L-Shape Paragraph</span>
        </button>
      </div>
    </Dropdown>
  )
}
