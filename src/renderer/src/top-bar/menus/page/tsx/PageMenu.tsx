import '../css/page.css'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'

export interface PageMenuProps {
  open: boolean
  onClose: () => void
  onToggle: () => void
  items?: readonly string[]
}

const DEFAULT_PAGE_ITEMS: readonly string[] = [
  'page.add',
  'page.duplicate',
  'page.delete',
  '-',
  'page.moveUp',
  'page.moveDown',
  '-',
  'page.setup',
  'page.orientation',
  'page.numbers',
  'page.footer'
]

export function PageMenu({ open, onClose, onToggle, items = DEFAULT_PAGE_ITEMS }: PageMenuProps) {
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
          Page
        </button>
      }
    >
      <div className="page-menu-section">
        <MenuList items={items} onDone={onClose} />
      </div>
    </Dropdown>
  )
}
