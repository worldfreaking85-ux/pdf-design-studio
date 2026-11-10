import { useCallback, useState } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon, type IconName } from '@/components/ui/Icon'
import { MenuList } from '@/components/ui/MenuList'
import { useSelection } from '@/store/selectionStore'
import { useDocument } from '@/store/documentStore'

const ALIGN_ITEMS = [
  'text.align.left',    // Left align
  'text.align.center',  // Center align
  'text.align.right',   // Right align
  'text.align.justify'  // Justify
] as const

const ALIGN_ICONS: Record<string, IconName> = {
  left: 'alignLeft',
  center: 'alignCenter',
  right: 'alignRight',
  justify: 'alignJustify'
}

const ALIGN_LABELS: Record<string, string> = {
  left: 'Left',
  center: 'Center',
  right: 'Right',
  justify: 'Justify'
}

/**
 * Text Alignment Tool:
 * Shows the active alignment icon on top so the user always sees what's currently active.
 * Clicking the arrow opens the dropdown.
 */
export function TextAlignment() {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const sel = useSelection()
  const doc = useDocument((s) => s.doc)
  const page = doc.pages.find((p) => p.id === sel.pageId)
  const block = page?.blocks.find((b) => sel.ids.includes(b.id))
  const align = (block?.type === 'text' ? block.style.align : undefined) || 'left'
  const activeIcon = ALIGN_ICONS[align] || 'alignLeft'
  const activeLabel = ALIGN_LABELS[align] || 'Left'

  return (
    <Dropdown
      open={open}
      onClose={close}
      trigger={
        <button
          type="button"
          className={`ib wide${open ? ' on' : ''}`}
          title={`Text Alignment: ${activeLabel}`}
          aria-label={`Text Alignment: ${activeLabel}`}
          aria-haspopup="menu"
          aria-expanded={open}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name={activeIcon} />
          <Icon name="chevronDown" size={10} />
        </button>
      }
    >
      <MenuList items={ALIGN_ITEMS} onDone={close} />
    </Dropdown>
  )
}
