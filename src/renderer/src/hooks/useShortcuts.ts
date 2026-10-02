import { useEffect } from 'react'
import { isEnabled, matchShortcut } from '@/editor/commands'
import { isModalOpen } from '@/store/uiStore'
import { useView } from '@/store/viewStore'

/** Commands that keep firing while the key is held. */
const REPEATABLE = new Set(['edit.undo', 'edit.redo', 'view.zoomIn', 'view.zoomOut', 'text.bigger', 'text.smaller'])

function isTyping(): boolean {
  const el = document.activeElement
  if (!(el instanceof HTMLElement)) return false
  return el.isContentEditable || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT'
}

/** Routes key presses to registered commands; holding Space pans the canvas. */
export function useShortcuts(): void {
  useEffect(() => {
    const view = useView.getState
    const stopPan = (): void => {
      if (view().spacePan) view().set({ spacePan: false })
    }

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.isComposing || isModalOpen()) return
      const typing = isTyping()

      if (e.code === 'Space' && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault()
        if (!view().spacePan) view().set({ spacePan: true })
        return
      }

      const cmd = matchShortcut(e)
      if (!cmd || (typing && !cmd.global)) return
      e.preventDefault()
      if (e.repeat && !cmd.id.startsWith('object.nudge') && !REPEATABLE.has(cmd.id)) return
      if (isEnabled(cmd)) cmd.run()
    }

    const onKeyUp = (e: KeyboardEvent): void => {
      if (e.code === 'Space') stopPan()
    }

    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', stopPan)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', stopPan)
    }
  }, [])
}
