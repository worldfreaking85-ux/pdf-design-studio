import '../css/object.css'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'

export interface ObjectMenuProps {
  open: boolean
  onClose: () => void
  onToggle: () => void
  items?: readonly string[]
}

const DEFAULT_OBJECT_ITEMS: readonly string[] = [
  'object.group',
  'object.ungroup',
  '-',
  'object.lock',
  'object.unlock',
  'object.unlockAll',
  '-',
  'object.front',
  'object.forward',
  'object.backward',
  'object.back',
  '-',
  'object.rotateCw',
  'object.rotateCcw',
  '-',
  'arrange.left',
  'arrange.center',
  'arrange.right',
  'arrange.top',
  'arrange.middle',
  'arrange.bottom',
  '-',
  'arrange.distributeH',
  'arrange.distributeV',
  'arrange.equalSpacing',
  'arrange.equalWidth',
  'arrange.equalHeight'
]

export function ObjectMenu({ open, onClose, onToggle, items = DEFAULT_OBJECT_ITEMS }: ObjectMenuProps) {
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
          Object
        </button>
      }
    >
      <div className="object-menu-section">
        <MenuList items={items} onDone={onClose} />
      </div>
    </Dropdown>
  )
}
