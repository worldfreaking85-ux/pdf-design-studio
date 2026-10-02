import '../css/insert.css'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'

export interface InsertMenuProps {
  open: boolean
  onClose: () => void
  onToggle: () => void
  items?: readonly string[]
}

const DEFAULT_INSERT_ITEMS: readonly string[] = [
  'insert.textbox',
  'insert.headline',
  'insert.subtitle',
  'insert.body',
  'insert.caption',
  'insert.section',
  'insert.quote',
  '-',
  'insert.image',
  '-',
  'insert.rect',
  'insert.rounded',
  'insert.ellipse',
  'insert.polygon',
  'insert.line',
  'insert.arrow',
  'insert.divider'
]

export function InsertMenu({ open, onClose, onToggle, items = DEFAULT_INSERT_ITEMS }: InsertMenuProps) {
  return (
    <Dropdown
      open={open}
      onClose={onClose}
      trigger={
        <button
          type="button"
          className={`menubar-btn${open ? ' on' : ''}`}
          aria-haspopup="menu"
          aria-expanded={open}
          onMouseDown={(e) => e.preventDefault()}
          onClick={onToggle}
        >
          Insert
        </button>
      }
    >
      <div className="insert-menu-grid">
        <MenuList items={items} onDone={onClose} />
      </div>
    </Dropdown>
  )
}
