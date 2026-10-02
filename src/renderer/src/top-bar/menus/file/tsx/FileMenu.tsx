import '../css/file.css'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'

export interface FileMenuProps {
  open: boolean
  onClose: () => void
  onToggle: () => void
  items?: readonly string[]
}

const DEFAULT_FILE_ITEMS: readonly string[] = [
  'file.new',
  'file.open',
  '-',
  'file.save',
  'file.saveAs',
  'file.versions',
  '-',
  'file.print',
  'file.exportPdf'
]

export function FileMenu({ open, onClose, onToggle, items = DEFAULT_FILE_ITEMS }: FileMenuProps) {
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
          File
        </button>
      }
    >
      <div className="file-menu-section">
        <MenuList items={items} onDone={onClose} />
      </div>
    </Dropdown>
  )
}
