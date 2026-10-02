import './VersionsModal.css'

import { useCallback, useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { toast, useUi } from '@/store/uiStore'

const timeFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

export function VersionsModal() {
  const open = useUi((s) => s.versionsOpen)
  return open ? <VersionsDialog /> : null
}

function VersionsDialog() {
  const versions = useDocument((s) => s.versions)
  const [name, setName] = useState('')
  const close = useCallback(() => useUi.getState().setVersionsOpen(false), [])

  const save = (): void => {
    const label = name.trim() || `Version ${versions.length + 1}`
    useDocument.getState().saveVersion(label)
    setName('')
    toast(`Saved “${label}”`)
  }

  const restore = (id: string, label: string): void => {
    if (!useDocument.getState().restoreVersion(id)) return
    useSelection.getState().clear()
    close()
    toast(`Restored “${label}” — Undo brings back the previous state`)
  }

  return (
    <Modal title="Version history" onClose={close}>
      <form
        className="ver-new"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <input
          className="ver-input"
          placeholder={`Version ${versions.length + 1}`}
          value={name}
          autoFocus
          onChange={(e) => setName(e.target.value)}
          aria-label="Version name"
        />
        <button type="submit" className="btn primary">
          Save current version
        </button>
      </form>
      {versions.length === 0 ? (
        <p className="ver-empty">No saved versions yet. Versions are stored inside the edition file.</p>
      ) : (
        <ul className="ver-list">
          {versions.map((v) => (
            <li key={v.id}>
              <div>
                <b>{v.name}</b>
                <small>
                  {timeFormat.format(v.time)} · {v.doc.pages.length} pages
                </small>
              </div>
              <button className="btn border" onClick={() => restore(v.id, v.name)}>
                Restore
              </button>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  )
}
