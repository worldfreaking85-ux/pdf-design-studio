import '../css/edit.css'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'

export interface EditMenuProps {
  open: boolean
  onClose: () => void
  onToggle: () => void
  items?: readonly string[]
}

const DEFAULT_EDIT_ITEMS: readonly string[] = [
  'edit.undo',
  'edit.redo',
  '-',
  'edit.duplicate',
  'edit.delete',
  '-',
  'edit.selectAll',
  'edit.deselect'
]

export function EditMenu({ open, onClose, onToggle, items = DEFAULT_EDIT_ITEMS }: EditMenuProps) {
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
          Edit
        </button>
      }
    >
      <div className="edit-menu-section">
        <MenuList items={items} onDone={onClose} />
      </div>
    </Dropdown>
  )
}
