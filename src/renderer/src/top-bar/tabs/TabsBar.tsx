import './TabsBar.css'
import { useTabs } from '@/store/tabStore'
import { toast } from '@/store/uiStore'

export function TabsBar() {
  const tabs = useTabs((s) => s.tabs)
  const activeTabId = useTabs((s) => s.activeTabId)
  const switchTab = useTabs((s) => s.switchTab)
  const closeTab = useTabs((s) => s.closeTab)
  const addTab = useTabs((s) => s.addTab)

  return (
    <div className="chrome-tabs-bar" role="tablist" aria-label="Newspaper Tabs">
      <div className="chrome-tabs-list">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId
          return (
            <div
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              className={`chrome-tab${isActive ? ' active' : ''}`}
              onClick={() => switchTab(tab.id)}
              title={tab.title}
            >
              <svg className="tab-icon" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                <path d="M0 2.5A1.5 1.5 0 0 1 1.5 1h11A1.5 1.5 0 0 1 14 2.5v10.528c0 .3-.05.654-.238.972h.738a.5.5 0 0 0 .5-.5v-9a.5.5 0 0 1 1 0v9a1.5 1.5 0 0 1-1.5 1.5H1.497A1.497 1.497 0 0 1 0 13.5v-11zM12 14c.37 0 .654-.211.855-.455.078-.095.145-.204.145-.317V2.5a.5.5 0 0 0-.5-.5h-11a.5.5 0 0 0-.5.5v11c0 .278.223.5.497.5H12z" />
                <path d="M2 3h10v2H2V3zm0 3h4v5H2V6zm5 0h5v1H7V6zm0 2h5v1H7V8zm0 2h5v1H7v-1z" />
              </svg>
              <span className="tab-title">{tab.title}</span>
              <button
                type="button"
                className="tab-close-btn"
                aria-label={`Close ${tab.title}`}
                onClick={(e) => {
                  e.stopPropagation()
                  closeTab(tab.id)
                  toast(`"${tab.title}" moved to Drafts`)
                }}
              >
                <svg viewBox="0 0 16 16" fill="currentColor">
                  <path d="M3.72 3.72a.75.75 0 0 1 1.06 0L8 6.94l3.22-3.22a.75.75 0 1 1 1.06 1.06L9.06 8l3.22 3.22a.75.75 0 1 1-1.06 1.06L8 9.06l-3.22 3.22a.75.75 0 0 1-1.06-1.06L6.94 8 3.72 4.78a.75.75 0 0 1 0-1.06z" />
                </svg>
              </button>
            </div>
          )
        })}
      </div>
      <button
        type="button"
        className="new-tab-btn"
        aria-label="New tab"
        title="New Newspaper Tab"
        onClick={() => addTab()}
      >
        <svg viewBox="0 0 16 16" fill="currentColor">
          <path d="M8 2a.75.75 0 0 1 .75.75v4.5h4.5a.75.75 0 0 1 0 1.5h-4.5v4.5a.75.75 0 0 1-1.5 0v-4.5h-4.5a.75.75 0 0 1 0-1.5h4.5v-4.5A.75.75 0 0 1 8 2z" />
        </svg>
      </button>
    </div>
  )
}
