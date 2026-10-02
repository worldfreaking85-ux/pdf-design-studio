import '../css/view.css'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'

export interface ViewMenuProps {
  open: boolean
  onClose: () => void
  onToggle: () => void
  items?: readonly string[]
}

const DEFAULT_VIEW_ITEMS: readonly string[] = [
  'view.zoomIn',
  'view.zoomOut',
  'view.fitPage',
  'view.fitWidth',
  '-',
  'view.zoom25',
  'view.zoom50',
  'view.zoom75',
  'view.zoom100',
  'view.zoom200',
  'view.zoom400',
  'view.zoom800',
  '-',
  'view.margins',
  'view.columns',
  'view.grid',
  '-',
  'view.snapGrid',
  'view.snapGuides',
  'view.snapObjects',
  '-',
  'tool.select',
  'tool.hand',
  'view.preview',
  'view.fullscreen'
]

export function ViewMenu({ open, onClose, onToggle, items = DEFAULT_VIEW_ITEMS }: ViewMenuProps) {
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
          View
        </button>
      }
    >
      <div className="view-menu-section">
        <MenuList items={items} onDone={onClose} />
      </div>
    </Dropdown>
  )
}
