import { useState, useCallback } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { updateSelected } from '@/editor/actions'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import './BusyColorTool.css'

const PRESET_BG_COLORS = [
  { label: 'None (White Paper)', value: null },
  { label: 'Light Blue', value: '#eaf2f8' },
  { label: 'Light Green', value: '#edf7ee' },
  { label: 'Light Cream', value: '#faf2e6' },
  { label: 'Light Pink', value: '#fdf0f2' },
  { label: 'Light Gray', value: '#f3f4f6' },
  { label: 'Light Yellow', value: '#fef9c3' },
  { label: 'Red Banner', value: '#dc2626' },
  { label: 'White Box', value: '#ffffff' }
]

export function BusyColorTool() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const sel = useSelection()
  const doc = useDocument((s) => s.doc)
  const page = doc.pages.find((p) => p.id === sel.pageId)
  const block = page?.blocks.find((b) => sel.ids.includes(b.id))
  const currentFill = block?.type === 'text' ? block.style.fill : block?.type === 'shape' ? block.fill : null
  const hasSelection = sel.ids.length > 0

  const applyColor = (color: string | null) => {
    updateSelected((b) => {
      if (b.type === 'text') {
        return { ...b, style: { ...b.style, fill: color } }
      }
      if (b.type === 'shape') {
        return { ...b, fill: color }
      }
      return b
    }, 'busy-color')
  }

  return (
    <Dropdown
      open={open}
      onClose={close}
      trigger={
        <button
          type="button"
          className={`ib wide busy-color-btn${open ? ' on' : ''}`}
          title="Background / Box Color (Busy Color)"
          aria-label="Background Color"
          aria-haspopup="menu"
          aria-expanded={open}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((o) => !o)}
        >
          <div className="busy-color-indicator-wrap">
            <Icon name="fill" size={15} />
            <span
              className="busy-color-bar"
              style={{ background: currentFill || 'transparent', border: currentFill ? 'none' : '1px dashed #94a3b8' }}
            />
          </div>
          <Icon name="chevronDown" size={10} />
        </button>
      }
    >
      <div className="busy-color-popover" role="menu">
        <div className="color-popover-title">Background Color</div>
        {!hasSelection && (
          <div className="color-popover-hint">Select a story or box to apply</div>
        )}
        <div className="color-presets-grid">
          {PRESET_BG_COLORS.map((item) => (
            <button
              key={item.label}
              type="button"
              className={`color-preset-circle${currentFill === item.value ? ' active' : ''}`}
              style={{ background: item.value || '#ffffff' }}
              title={item.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                applyColor(item.value)
                close()
              }}
            >
              {!item.value && <span className="none-slash">/</span>}
            </button>
          ))}
        </div>
        <div className="custom-color-row">
          <label className="custom-color-label">Custom:</label>
          <input
            type="color"
            className="custom-color-input"
            value={currentFill && currentFill.startsWith('#') ? currentFill : '#eaf2f8'}
            onChange={(e) => applyColor(e.target.value)}
          />
          <button
            type="button"
            className="clear-color-btn"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              applyColor(null)
              close()
            }}
          >
            Clear
          </button>
        </div>
      </div>
    </Dropdown>
  )
}
