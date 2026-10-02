import '../css/text.css'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'

export interface TextMenuProps {
  open: boolean
  onClose: () => void
  onToggle: () => void
  items?: readonly string[]
}

const DEFAULT_TEXT_ITEMS: readonly string[] = [
  'text.bold',
  'text.italic',
  'text.underline',
  'text.strike',
  '-',
  'text.align.left',
  'text.align.center',
  'text.align.right',
  'text.align.justify',
  '-',
  'text.valign.top',
  'text.valign.middle',
  'text.valign.bottom',
  '-',
  'text.columns.1',
  'text.columns.2',
  'text.columns.3',
  'text.columns.4',
  'text.columns.5',
  'text.columns.6',
  '-',
  'text.dropCap',
  'text.bigger',
  'text.smaller'
]

export function TextMenu({ open, onClose, onToggle, items = DEFAULT_TEXT_ITEMS }: TextMenuProps) {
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
          Text
        </button>
      }
    >
      <div className="text-menu-section">
        <MenuList items={items} onDone={onClose} />
      </div>
    </Dropdown>
  )
}
