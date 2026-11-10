import { useCallback, useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useView } from '@/store/viewStore'
import { Dropdown } from '@/components/ui/Dropdown'

/**
 * Headline Tool (H):
 * Allows user to choose Headline or Sub-headline, then drag on canvas to draw or click/double-tap to place.
 */
export function HeadlineTool() {
  const tool = useView((s) => s.tool)
  const isSubheadline = tool === 'draw-subheadline'
  const isHeadlineActive = tool === 'draw-headline' || isSubheadline
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const currentLabel = isSubheadline ? 'Sub-headline' : 'Headline'

  const toggleHeadline = () => {
    useView.getState().set({
      tool: isHeadlineActive ? 'select' : isSubheadline ? 'draw-subheadline' : 'draw-headline'
    })
  }

  const selectMode = (mode: 'draw-headline' | 'draw-subheadline') => {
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
            className={`feature-tool-btn headline-btn${isHeadlineActive ? ' active' : ''}`}
            title={
              isHeadlineActive
                ? `${currentLabel} Mode Active: Click or drag on page to place`
                : `${currentLabel}: Click to draw or double-tap on page to place`
            }
            aria-label="Headline Tool (H)"
            onClick={toggleHeadline}
          >
            <span style={{ fontWeight: 800, fontSize: '13px' }}>H</span>
            <span>{currentLabel}</span>
          </button>

          <button
            type="button"
            className={`feature-tool-arrow${open ? ' open' : ''}`}
            title="Headline & Sub-headline Options"
            aria-label="Headline Options"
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
          className={`feature-menu-item${tool === 'draw-headline' ? ' active' : ''}`}
          onClick={() => selectMode('draw-headline')}
        >
          <Icon name="heading" size={14} />
          <span>Headline</span>
        </button>
        <button
          type="button"
          className={`feature-menu-item${tool === 'draw-subheadline' ? ' active' : ''}`}
          onClick={() => selectMode('draw-subheadline')}
        >
          <Icon name="subtitle" size={14} />
          <span>Sub-headline</span>
        </button>
      </div>
    </Dropdown>
  )
}
