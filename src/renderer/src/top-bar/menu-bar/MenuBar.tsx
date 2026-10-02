import { useCallback, useState } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { MenuList } from '@/components/ui/MenuList'
import { MENUS } from '@/editor/commands'
import { PanelMenu } from './PanelMenu'

/** File / Edit / Insert … menus, then the Properties and Layers panels. Hovering switches between open menus. */
export function MenuBar() {
  const [open, setOpen] = useState<string | null>(null)
  const close = useCallback(() => setOpen(null), [])

  return (
    <nav className="menubar" aria-label="Main menu">
      {MENUS.map((menu) => (
        <Dropdown
          key={menu.label}
          open={open === menu.label}
          onClose={close}
          trigger={
            <button
              type="button"
              className={`menubar-btn${open === menu.label ? ' on' : ''}`}
              aria-haspopup="menu"
              aria-expanded={open === menu.label}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setOpen((o) => (o === menu.label ? null : menu.label))}
              onMouseEnter={() => setOpen((o) => (o && o !== menu.label ? menu.label : o))}
            >
              {menu.label}
            </button>
          }
        >
          <MenuList items={menu.items} onDone={close} />
        </Dropdown>
      ))}
      <PanelMenu id="properties" />
      <PanelMenu id="layers" />
    </nav>
  )
}
