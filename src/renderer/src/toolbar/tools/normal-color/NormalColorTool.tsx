import { useState, useCallback } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { setTextStyle } from '@/editor/actions'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import './NormalColorTool.css'

const PRESET_TEXT_COLORS = [
  { label: 'Black Ink', value: '#111111' },
  { label: 'Dark Charcoal', value: '#334155' },
  { label: 'Deep Navy', value: '#1e3a8a' },
  { label: 'Newspaper Red', value: '#dc2626' },
  { label: 'Editorial Green', value: '#16a34a' },
  { label: 'Headline Amber', value: '#d97706' },
  { label: 'Royal Indigo', value: '#4338ca' },
  { label: 'Pure White', value: '#ffffff' }
]

export function NormalColorTool() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const sel = useSelection()
  const doc = useDocument((s) => s.doc)
  const page = doc.pages.find((p) => p.id === sel.pageId)
  const block = page?.blocks.find((b) => sel.ids.includes(b.id))
  const currentColor = block?.type === 'text' ? block.style.color : '#111111'
  const hasSelection = sel.ids.length > 0

  const applyColor = (color: string) => {
    setTextStyle({ color }, 'text-color')
  }

  return (
    <Dropdown
      open={open}
      onClose={close}
      trigger={
        <button
          type="button"
          className={`ib wide normal-color-btn${open ? ' on' : ''}`}
          title="Text Color (Title & Paragraph Words)"
          aria-label="Text Color"
          aria-haspopup="menu"
          aria-expanded={open}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((o) => !o)}
        >
          <div className="normal-color-indicator-wrap">
            <span className="text-color-letter">A</span>
            <span
              className="normal-color-bar"
              style={{ background: currentColor || '#111111' }}
            />
          </div>
          <Icon name="chevronDown" size={10} />
        </button>
      }
    >
      <div className="normal-color-popover" role="menu">
        <div className="color-popover-title">Text Color (Words & Titles)</div>
        {!hasSelection && (
          <div className="color-popover-hint">Select a text block to apply</div>
        )}
        <div className="color-presets-grid">
          {PRESET_TEXT_COLORS.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`color-preset-circle${currentColor === item.value ? ' active' : ''}`}
              style={{ background: item.value }}
              title={item.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                applyColor(item.value)
                close()
              }}
            />
          ))}
        </div>
        <div className="custom-color-row">
          <label className="custom-color-label">Custom:</label>
          <input
            type="color"
            className="custom-color-input"
            value={currentColor && currentColor.startsWith('#') ? currentColor : '#111111'}
            onChange={(e) => applyColor(e.target.value)}
          />
        </div>
      </div>
    </Dropdown>
  )
}
