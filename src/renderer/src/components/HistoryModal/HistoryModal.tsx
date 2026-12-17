import './HistoryModal.css'

import { useCallback, useMemo, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { usePaperHistory } from '@/store/paperHistoryStore'
import { toast, useUi } from '@/store/uiStore'

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function HistoryModal() {
  const open = useUi((s) => s.historyOpen)
  return open ? <HistoryDialog /> : null
}

function HistoryDialog() {
  const entries = usePaperHistory((s) => s.entries)
  const openPaper = usePaperHistory((s) => s.openPaper)
  const deleteEntry = usePaperHistory((s) => s.deleteEntry)
  const clearHistory = usePaperHistory((s) => s.clearHistory)
  const [query, setQuery] = useState('')
  const close = useCallback(() => useUi.getState().setHistoryOpen(false), [])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return entries
    return entries.filter((e) => e.title.toLowerCase().includes(q))
  }, [entries, query])

  return (
    <Modal title="Paper History (Created Newspapers)" onClose={close}>
      <div className="hist-search-row">
        <input
          type="text"
          className="hist-search"
          placeholder="Search created papers..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        {entries.length > 0 && (
          <button
            type="button"
            className="hist-clear-btn"
            onClick={() => {
              clearHistory()
              toast('Paper history cleared')
            }}
          >
            Clear All
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <p className="hist-empty">
          {entries.length === 0
            ? 'No created papers in history yet. Every newspaper you design is automatically saved here so you can reopen and edit it anytime.'
            : 'No matching papers found.'}
        </p>
      ) : (
        <ul className="hist-list">
          {filtered.map((entry) => (
            <li key={entry.id} className="hist-item">
              <div className="hist-info">
                <b className="hist-title" title={entry.title}>
                  {entry.title}
                </b>
                <small className="hist-meta">
                  {timeFormat.format(entry.updatedAt)} · {entry.pageCount} {entry.pageCount === 1 ? 'page' : 'pages'} ·{' '}
                  {entry.newsCount} {entry.newsCount === 1 ? 'story' : 'stories'}
                </small>
              </div>
              <div className="hist-actions">
                <button
                  type="button"
                  className="btn primary"
                  onClick={() => {
                    if (openPaper(entry.id)) {
                      close()
                      toast(`Opened "${entry.title}" for editing`)
                    }
                  }}
                >
                  Open & Edit
                </button>
                <button
                  type="button"
                  className="hist-del-btn"
                  title="Remove from history"
                  onClick={() => {
                    deleteEntry(entry.id)
                    toast('Removed from history')
                  }}
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
