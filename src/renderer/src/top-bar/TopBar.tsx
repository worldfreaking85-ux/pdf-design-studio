import './TopBar.css'

import { MenuBar } from './menu-bar/MenuBar'
import { TabsBar } from './tabs/TabsBar'
import { ProfileMenu } from '@/auth'
import { useAuth } from '@/auth/ts/authStore'
import { useTabs } from '@/store/tabStore'

export function TopBar() {
  const addTab = useTabs((s) => s.addTab)
  const setActiveScreen = useAuth((s) => s.setActiveScreen)

  return (
    <header className="topbar">
      {/* Sleek Minimal Back Button on Far Left */}
      <button
        type="button"
        className="btn-topbar-back-designs"
        onClick={() => setActiveScreen('dashboard')}
        title="Back"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
        <span className="btn-back-text">Back</span>
      </button>

      <div className="brand-mark" aria-hidden="true" onClick={() => setActiveScreen('dashboard')} style={{ cursor: 'pointer' }} title="NewsDesk Broadsheet Studio">
        N
      </div>
      <MenuBar />
      <TabsBar />
      <div className="top-right">
        <button
          type="button"
          className="new-tab-profile-btn"
          onClick={() => addTab()}
          title="New Newspaper (New Tab)"
        >
          <svg className="icon" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 2a.75.75 0 0 1 .75.75v4.5h4.5a.75.75 0 0 1 0 1.5h-4.5v4.5a.75.75 0 0 1-1.5 0v-4.5h-4.5a.75.75 0 0 1 0-1.5h4.5v-4.5A.75.75 0 0 1 8 2z" />
          </svg>
          <span>New Tab</span>
        </button>
        <ProfileMenu />
      </div>
    </header>
  )
}
