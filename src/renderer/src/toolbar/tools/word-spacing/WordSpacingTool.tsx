import { useState, useCallback } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { setTextStyle } from '@/editor/actions'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import './WordSpacingTool.css'

const PRESETS = [
  { label: 'Tight (-2px)', value: -2 },
  { label: 'Compact (-1px)', value: -1 },
  { label: 'Normal (0px)', value: 0 },
  { label: 'Loose (+2px)', value: 2 },
  { label: 'Wide (+4px)', value: 4 }
]

export function WordSpacingTool() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const sel = useSelection()
  const doc = useDocument((s) => s.doc)
  const page = doc.pages.find((p) => p.id === sel.pageId)
  const block = page?.blocks.find((b) => sel.ids.includes(b.id))
  const spacing = block?.type === 'text' ? (block.style.wordSpacing ?? 0) : 0
  const hasSelection = sel.ids.length > 0

  const updateSpacing = (val: number) => {
    setTextStyle({ wordSpacing: val }, 'word-spacing')
  }

  return (
    <div className="word-spacing-tool-grp" title="Word Spacing (Decrease / Adjust Gaps)">
      <button
        type="button"
        className="ib ws-btn"
        title="Decrease Word Spacing"
        aria-label="Decrease Word Spacing"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => updateSpacing(Math.max(-10, spacing - 1))}
      >
        <Icon name="minus" size={11} />
      </button>

      <Dropdown
        open={open}
        onClose={close}
        trigger={
          <button
            type="button"
            className={`ws-value-btn${open ? ' on' : ''}`}
            title="Word Spacing Presets"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setOpen((o) => !o)}
          >
            <span className="ws-val-text">{spacing > 0 ? `+${spacing}` : spacing}</span>
            <Icon name="chevronDown" size={10} />
          </button>
        }
      >
        <div className="word-spacing-popover" role="menu">
          <div className="ws-popover-title">Word Spacing</div>
          {!hasSelection && (
            <div className="color-popover-hint">Select a text block to adjust</div>
          )}
          <div className="ws-presets-list">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                className={`ws-preset-item${spacing === p.value ? ' active' : ''}`}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  updateSpacing(p.value)
                  close()
                }}
              >
                <span>{p.label}</span>
                {spacing === p.value && <Icon name="check" size={12} />}
              </button>
            ))}
          </div>
        </div>
      </Dropdown>

      <button
        type="button"
        className="ib ws-btn"
        title="Increase Word Spacing"
        aria-label="Increase Word Spacing"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => updateSpacing(Math.min(20, spacing + 1))}
      >
        <Icon name="plus" size={11} />
      </button>
    </div>
  )
}
