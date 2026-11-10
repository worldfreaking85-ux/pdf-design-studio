import { useCallback, useState } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { MenuList } from '@/components/ui/MenuList'

const SHAPE_ITEMS = [
  'insert.rect',     // Rectangle (M)
  'insert.rounded',  // Rounded rectangle
  'insert.ellipse',  // Circle / Ellipse (L)
  'insert.polygon',  // Polygon
  '-',
  'insert.line',     // Line
  'insert.arrow',    // Arrow
  'insert.divider'   // Divider
] as const

/**
 * Shapes Tool:
 * Prominent feature button paired alongside Pencil Draw.
 * Opens shapes dropdown: Rect, Rounded, Circle/Ellipse, Polygon, Line, Arrow, Divider.
 */
export function ShapesTool() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  return (
    <div className="feature-btn-wrap">
      <Dropdown
        open={open}
        onClose={close}
        trigger={
          <button
            type="button"
            className={`feature-tool-btn shapes-btn${open ? ' active' : ''}`}
            title="Shapes: Rectangles, circles, lines and dividers"
            aria-label="Shapes"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name="shape" size={15} />
            <span>Shapes</span>
            <Icon name="chevronDown" size={11} />
          </button>
        }
      >
        <MenuList items={SHAPE_ITEMS} onDone={close} />
      </Dropdown>
    </div>
  )
}
