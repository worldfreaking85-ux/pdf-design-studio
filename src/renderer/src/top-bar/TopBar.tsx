import './TopBar.css'

import { MenuBar } from './menu-bar/MenuBar'
import { ProfileMenu } from '@/auth'

export function TopBar() {
  return (
    <header className="topbar">
      <div className="brand-mark" aria-hidden="true">
        N
      </div>
      <MenuBar />
      <div className="top-right">
        <ProfileMenu />
      </div>
    </header>
  )
}
