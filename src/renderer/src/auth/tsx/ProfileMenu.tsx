import { useCallback, useState } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { toggleTheme } from '@/lib/theme'
import { useAuth } from '../ts/authStore'

export function ProfileMenu() {
  const user = useAuth((s) => s.user)
  const isAuthenticated = useAuth((s) => s.isAuthenticated)
  const logout = useAuth((s) => s.logout)
  const openModal = useAuth((s) => s.openModal)

  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  const run = (fn: () => void) => () => {
    close()
    fn()
  }

  if (!isAuthenticated || !user) {
    return (
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <button
          type="button"
          className="btn border"
          style={{ height: 32, padding: '0 12px', fontSize: 12 }}
          onClick={() => openModal('login')}
        >
          Sign In
        </button>
      </div>
    )
  }

  return (
    <Dropdown
      open={open}
      onClose={close}
      align="right"
      trigger={
        <button className="profile-btn" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          <span className="avatar">{user.initials}</span>
          <span className="profile-name">{user.name}</span>
          <Icon name="chevronDown" />
        </button>
      }
    >
      <div className="who">
        <b>{user.name}</b>
        <span>{user.email}</span>
        {user.role && <small style={{ color: 'var(--muted)', fontSize: 11 }}>{user.role}</small>}
      </div>
      <button className="mi" role="menuitem" onClick={run(() => openModal('profile'))}>
        <span />
        <Icon name="user" />
        <span>My profile</span>
      </button>
      <button className="mi" role="menuitem" onClick={run(toggleTheme)}>
        <span />
        <Icon name="moon" />
        <span>Switch theme</span>
      </button>
      <button className="mi logout" role="menuitem" onClick={run(logout)}>
        <span />
        <Icon name="logout" />
        <span>Log out</span>
      </button>
    </Dropdown>
  )
}
