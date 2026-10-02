import { useEffect } from 'react'
import { editionName } from '@/editor/commands/document'
import { isDirty, useDocument } from '@/store/documentStore'

/** Keeps the window title in sync and asks before closing with unsaved changes. */
export function useDocumentGuards(): void {
  const name = useDocument((s) => editionName(s.filePath))
  const dirty = useDocument((s) => s.doc !== s.savedDoc)

  useEffect(() => {
    document.title = `${dirty ? '• ' : ''}${name} — NewsDesk`
  }, [name, dirty])

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent): void => {
      if (isDirty()) e.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])
}
