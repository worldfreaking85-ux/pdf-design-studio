import '../css/layer.css'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'

export interface LayerMenuProps {
  open: boolean
  onClose: () => void
  onToggle: () => void
  items?: readonly string[]
}

const DEFAULT_LAYER_ITEMS: readonly string[] = [
  'layer.add',
  'layer.delete',
  '-',
  'layer.up',
  'layer.down',
  '-',
  'layer.moveSelection'
]

export function LayerMenu({ open, onClose, onToggle, items = DEFAULT_LAYER_ITEMS }: LayerMenuProps) {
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
          Layer
        </button>
      }
    >
      <div className="layer-menu-section">
        <MenuList items={items} onDone={onClose} />
      </div>
    </Dropdown>
  )
}
