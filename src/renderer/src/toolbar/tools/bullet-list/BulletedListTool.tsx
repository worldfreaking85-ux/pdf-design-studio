import { useState, useCallback } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { applyBullet, type BulletStyle } from '../common/listOps'
import './BulletedListTool.css'

interface BulletPreset {
  id: string
  label: string
  bullet: BulletStyle
  symbols: [string, string, string]
}

const BULLET_PRESETS: BulletPreset[] = [
  { id: 'round', label: 'Default', bullet: '●', symbols: ['●', '○', '■'] },
  { id: 'diamond', label: 'Diamond', bullet: '❖', symbols: ['❖', '➢', '■'] },
  { id: 'square', label: 'Square', bullet: '■', symbols: ['■', '❑', '■'] },
  { id: 'arrow', label: 'Arrow', bullet: '➔', symbols: ['➔', '◆', '●'] },
  { id: 'star', label: 'Star', bullet: '★', symbols: ['★', '○', '■'] },
  { id: 'pointer', label: 'Pointer', bullet: '➢', symbols: ['➢', '○', '■'] }
]

export function BulletedListTool() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const handleToggleDefault = (e: React.MouseEvent) => {
    e.stopPropagation()
    applyBullet('●')
  }

  const handlePickPreset = (bullet: BulletStyle) => {
    applyBullet(bullet)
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
              title="Bulleted list (Click to toggle)"
              aria-label="Bulleted list"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleToggleDefault}
            >
              <Icon name="listBullet" size={16} />
            </button>
            <button
              type="button"
              className={`list-arrow-btn${open ? ' on' : ''}`}
              title="Bulleted list presets"
              aria-label="Bulleted list options"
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
        <div className="list-popover" role="menu" aria-label="Bullet presets">
          <div className="list-grid">
            {BULLET_PRESETS.map((preset) => (
              <div
                key={preset.id}
                className="list-preset-card"
                role="menuitem"
                tabIndex={0}
                title={preset.label}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handlePickPreset(preset.bullet)}
              >
                <div className="list-preview-row">
                  <span className="list-preview-symbol">{preset.symbols[0]}</span>
                  <span className="list-preview-line" />
                </div>
                <div className="list-preview-row indent-1">
                  <span className="list-preview-symbol">{preset.symbols[1]}</span>
                  <span className="list-preview-line" />
                </div>
                <div className="list-preview-row indent-2">
                  <span className="list-preview-symbol">{preset.symbols[2]}</span>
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
