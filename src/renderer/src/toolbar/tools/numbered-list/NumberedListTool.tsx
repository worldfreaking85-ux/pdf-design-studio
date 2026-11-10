import { useState, useCallback } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { applyNumbering, type NumberFormat } from '../common/listOps'
import '../bullet-list/BulletedListTool.css'

interface NumberPreset {
  id: string
  label: string
  format: NumberFormat
  samples: [string, string, string]
}

const NUMBER_PRESETS: NumberPreset[] = [
  { id: 'decimal', label: '1. 2. 3.', format: '1.', samples: ['1.', 'a.', 'i.'] },
  { id: 'paren', label: '1) 2) 3)', format: '1)', samples: ['1)', 'a)', 'i)'] },
  { id: 'upper-alpha', label: 'A. B. C.', format: 'A.', samples: ['A.', '1.', 'a.'] },
  { id: 'lower-alpha', label: 'a. b. c.', format: 'a.', samples: ['a.', 'i.', '1.'] },
  { id: 'upper-roman', label: 'I. II. III.', format: 'I.', samples: ['I.', 'A.', '1.'] },
  { id: 'lower-roman', label: 'i. ii. iii.', format: 'i.', samples: ['i.', 'a.', '1.'] }
]

export function NumberedListTool() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const handleToggleDefault = (e: React.MouseEvent) => {
    e.stopPropagation()
    applyNumbering('1.')
  }

  const handlePickPreset = (format: NumberFormat) => {
    applyNumbering(format)
    setOpen(false)
  }

  return (
    <div className="list-tool-btn-wrap">
      <Dropdown
        open={open}
        onClose={close}
        trigger={
          <div className="list-split-btn">
            <button
              type="button"
              className="list-main-btn"
              title="Numbered list (Click to toggle)"
              aria-label="Numbered list"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleToggleDefault}
            >
              <Icon name="listNumbered" size={16} />
            </button>
            <button
              type="button"
              className={`list-arrow-btn${open ? ' on' : ''}`}
              title="Numbered list formats"
              aria-label="Numbered list options"
              aria-haspopup="menu"
              aria-expanded={open}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setOpen((o) => !o)}
            >
              <Icon name="chevronDown" size={10} />
            </button>
          </div>
        }
      >
        <div className="list-popover" role="menu" aria-label="Number presets">
          <div className="list-grid">
            {NUMBER_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="list-preset-card"
                role="menuitem"
                tabIndex={0}
                title={preset.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handlePickPreset(preset.format)}
              >
                <div className="list-preview-row">
                  <span className="list-preview-symbol" style={{ fontSize: '9px', width: '12px' }}>
                    {preset.samples[0]}
                  </span>
                  <span className="list-preview-line" />
                </div>
                <div className="list-preview-row indent-1">
                  <span className="list-preview-symbol" style={{ fontSize: '9px', width: '12px' }}>
                    {preset.samples[1]}
                  </span>
                  <span className="list-preview-line" />
                </div>
                <div className="list-preview-row indent-2">
                  <span className="list-preview-symbol" style={{ fontSize: '9px', width: '12px' }}>
                    {preset.samples[2]}
                  </span>
                  <span className="list-preview-line" />
                </div>
                <div className="list-preset-title">{preset.label}</div>
              </div>
            ))}
          </div>
        </div>
      </Dropdown>
    </div>
  )
}
