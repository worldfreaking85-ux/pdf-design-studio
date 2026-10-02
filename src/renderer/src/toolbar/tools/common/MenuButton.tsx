import { useCallback, useState } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon, type IconName } from '@/components/ui/Icon'
import { MenuList } from '@/components/ui/MenuList'

export function MenuButton({ icon, label, items }: { icon: IconName; label: string; items: readonly string[] }) {
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])
  return (
    <Dropdown
      open={open}
      onClose={close}
      trigger={
        <button
          type="button"
          className={`ib wide${open ? ' on' : ''}`}
          title={label}
          aria-label={label}
          aria-haspopup="menu"
          aria-expanded={open}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name={icon} />
          <Icon name="chevronDown" size={12} />
        </button>
      }
    >
      <MenuList items={items} onDone={close} />
    </Dropdown>
  )
}
