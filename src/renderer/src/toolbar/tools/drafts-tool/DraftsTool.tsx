import { useState, useRef, useEffect } from 'react'
import './DraftsTool.css'
import { useTabs } from '@/store/tabStore'
import { toast } from '@/store/uiStore'

function formatTimeAgo(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return `${Math.floor(diffHr / 24)}d ago`
}

export function DraftsTool() {
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  const draftTabs = useTabs((s) => s.draftTabs)
  const restoreDraft = useTabs((s) => s.restoreDraft)
  const deleteDraft = useTabs((s) => s.deleteDraft)
  const clearDrafts = useTabs((s) => s.clearDrafts)

  // Close dropdown on click outside
  useEffect(() => {
    if (!isOpen) return
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const hasDrafts = draftTabs.length > 0

  return (
    <div ref={containerRef} className="drafts-tool-container">
      <button
        type="button"
        className={`drafts-pill-btn${hasDrafts ? ' has-items' : ''}${isOpen ? ' is-active' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        title={hasDrafts ? `${draftTabs.length} closed tabs in drafts (recycle bin)` : 'Drafts (Recycle Bin)'}
        aria-expanded={isOpen}
      >
        {/* Recycle / Restore Icon */}
        <svg className="drafts-icon" viewBox="0 0 16 16" fill="currentColor">
          <path fillRule="evenodd" d="M8 3a5 5 0 1 1-4.546 2.914.5.5 0 0 0-.908-.417A6 6 0 1 0 8 2v1z" />
          <path d="M8 4.466V.534a.25.25 0 0 0-.41-.192L5.23 2.308a.25.25 0 0 0 0 .384l2.36 1.966A.25.25 0 0 0 8 4.466z" />
        </svg>

        <span className="drafts-label">Drafts</span>

        {hasDrafts && <span className="drafts-count-badge">{draftTabs.length}</span>}

        <svg className="drafts-chevron" viewBox="0 0 16 16" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="drafts-dropdown" role="region" aria-label="Closed tabs drafts">
          <div className="drafts-header">
            <div className="drafts-header-title">
              <svg viewBox="0 0 16 16" fill="currentColor" style={{ width: 14, height: 14, color: '#0d9488' }}>
                <path d="M2 1a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1H2zm0 1h12v12H2V2z" />
                <path d="M4.5 4a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1h-7zM4.5 7a.5.5 0 0 0 0 1h7a.5.5 0 0 0 0-1h-7zM4.5 10a.5.5 0 0 0 0 1h4a.5.5 0 0 0 0-1h-4z" />
              </svg>
              <span>Drafts / Recycle Bin {hasDrafts ? `(${draftTabs.length})` : ''}</span>
            </div>
            {hasDrafts && (
              <button
                type="button"
                className="drafts-clear-btn"
                onClick={() => {
                  clearDrafts()
                  toast('All drafts cleared')
                }}
              >
                Clear all
              </button>
            )}
          </div>

          {!hasDrafts ? (
            <div className="drafts-empty">
              <svg className="drafts-empty-icon" viewBox="0 0 16 16" fill="currentColor">
                <path d="M2.5 1A1.5 1.5 0 0 0 1 2.5v11A1.5 1.5 0 0 0 2.5 15h6.086a1.5 1.5 0 0 0 1.06-.44l4.914-4.914A1.5 1.5 0 0 0 15 8.586V2.5A1.5 1.5 0 0 0 13.5 1h-11zM2 2.5a.5.5 0 0 1 .5-.5h11a.5.5 0 0 1 .5.5v6H9.5A1.5 1.5 0 0 0 8 10v4H2.5a.5.5 0 0 1-.5-.5v-11zm7 8V14l4.5-4.5H10a1 1 0 0 1-1-1z" />
              </svg>
              <p className="drafts-empty-title">No Drafts</p>
              <p className="drafts-empty-desc">
                Closed newspaper tabs are safely kept here. You can restore them anytime.
              </p>
            </div>
          ) : (
            <div className="drafts-list">
              {draftTabs.map((draft) => (
                <div key={draft.id} className="draft-item">
                  <div className="draft-item-left">
                    <div className="draft-thumb-icon">
                      <svg viewBox="0 0 16 16" fill="currentColor">
                        <path d="M0 2.5A1.5 1.5 0 0 1 1.5 1h11A1.5 1.5 0 0 1 14 2.5v10.528c0 .3-.05.654-.238.972h.738a.5.5 0 0 0 .5-.5v-9a.5.5 0 0 1 1 0v9a1.5 1.5 0 0 1-1.5 1.5H1.497A1.497 1.497 0 0 1 0 13.5v-11zM12 14c.37 0 .654-.211.855-.455.078-.095.145-.204.145-.317V2.5a.5.5 0 0 0-.5-.5h-11a.5.5 0 0 0-.5.5v11c0 .278.223.5.497.5H12z" />
                        <path d="M2 3h10v2H2V3zm0 3h4v5H2V6zm5 0h5v1H7V6zm0 2h5v1H7V8zm0 2h5v1H7v-1z" />
                      </svg>
                    </div>

                    <div className="draft-item-details">
                      <div className="draft-item-name-row">
                        <span className="draft-item-name" title={draft.title}>
                          {draft.title}
                        </span>
                        {draft.language && (
                          <span className="draft-item-lang">
                            {draft.language === 'telugu' ? 'Telugu' : draft.language}
                          </span>
                        )}
                      </div>
                      <div className="draft-item-sub">
                        <span>
                          {draft.pageCount || 1} {draft.pageCount === 1 ? 'Page' : 'Pages'}
                        </span>
                        <span className="dot">•</span>
                        <span>
                          {draft.newsCount || 0} {draft.newsCount === 1 ? 'Story' : 'Stories'}
                        </span>
                        <span className="dot">•</span>
                        <span>{formatTimeAgo(draft.closedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="draft-actions">
                    <button
                      type="button"
                      className="draft-btn-restore"
                      title={`Restore "${draft.title}"`}
                      onClick={() => {
                        restoreDraft(draft.id)
                        toast(`"${draft.title}" restored successfully!`)
                        setIsOpen(false)
                      }}
                    >
                      <svg viewBox="0 0 16 16" fill="currentColor">
                        <path
                          fillRule="evenodd"
                          d="M8 3a5 5 0 1 1-4.546 2.914.5.5 0 0 0-.908-.417A6 6 0 1 0 8 2v1z"
                        />
                        <path d="M8 4.466V.534a.25.25 0 0 0-.41-.192L5.23 2.308a.25.25 0 0 0 0 .384l2.36 1.966A.25.25 0 0 0 8 4.466z" />
                      </svg>
                      <span>Restore</span>
                    </button>

                    <button
                      type="button"
                      className="draft-btn-delete"
                      title="Delete permanently"
                      onClick={() => {
                        deleteDraft(draft.id)
                        toast(`"${draft.title}" deleted permanently`)
                      }}
                    >
                      <svg viewBox="0 0 16 16" fill="currentColor">
                        <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5zm3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0V6z" />
                        <path
                          fillRule="evenodd"
                          d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1v1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4H4.118zM2.5 3V2h11v1h-11z"
                        />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
