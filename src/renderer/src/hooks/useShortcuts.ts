import { useEffect } from 'react'
import { isEnabled, matchShortcut } from '@/editor/commands'
import { insertImageFile, setTextProps } from '@/editor/actions'
import { getSelection } from '@/editor/state'
import { isModalOpen, toast } from '@/store/uiStore'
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
    let lastPastedTime = 0

    const stopPan = (): void => {
      if (view().spacePan) view().set({ spacePan: false })
    }

    const handlePastedImage = (file: File): void => {
      const now = Date.now()
      if (now - lastPastedTime < 350) return
      lastPastedTime = now
      void insertImageFile(file)
    }

    const onPaste = (e: ClipboardEvent): void => {
      if (isTyping() || isModalOpen()) return

      // Check items (e.g. from screenshot, browser "Copy Image", etc.)
      const items = e.clipboardData?.items
      if (items) {
        for (let i = 0; i < items.length; i++) {
          const item = items[i]
          if (item && item.type.startsWith('image/')) {
            const file = item.getAsFile()
            if (file) {
              e.preventDefault()
              handlePastedImage(file)
              return
            }
          }
        }
      }

      // Check files (e.g. copied from Explorer / desktop)
      const files = e.clipboardData?.files
      if (files && files.length > 0) {
        for (let i = 0; i < files.length; i++) {
          const file = files[i]
          if (file && (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|svg)$/i.test(file.name))) {
            e.preventDefault()
            handlePastedImage(file)
            return
          }
        }
      }

      // Check if text is pasted into a selected text block (Title or Paragraph)
      const text = e.clipboardData?.getData('text/plain')
      if (text && text.trim()) {
        const sel = getSelection()
        const firstBlock = sel?.blocks[0]
        if (sel && sel.blocks.length === 1 && firstBlock && firstBlock.type === 'text' && !firstBlock.locked) {
          e.preventDefault()
          setTextProps({ text: text.trim() })
          toast(`Text pasted into ${firstBlock.role === 'headline' ? 'Title' : 'Paragraph'}`)
          return
        }
      }
    }

    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.isComposing || isModalOpen()) return
      const typing = isTyping()

      // Canvas / Shape / Text paste via Ctrl+V or Cmd+V
      if ((e.ctrlKey || e.metaKey) && (e.key === 'v' || e.key === 'V') && !typing) {
        const sel = getSelection()
        const firstBlock = sel?.blocks[0]
        if (sel && sel.blocks.length === 1 && firstBlock && firstBlock.type === 'text' && !firstBlock.locked) {
          if (navigator.clipboard?.readText) {
            navigator.clipboard.readText().then((clipText) => {
              if (clipText && clipText.trim()) {
                setTextProps({ text: clipText.trim() })
                toast(`Text pasted into ${firstBlock.role === 'headline' ? 'Title' : 'Paragraph'}`)
              }
            }).catch(() => {})
          }
          return
        }

        if (navigator.clipboard?.read) {
          navigator.clipboard.read().then(async (clipItems) => {
            for (const item of clipItems) {
              const imgType = item.types.find((t) => t.startsWith('image/'))
              if (imgType) {
                const blob = await item.getType(imgType)
                const file = new File([blob], 'clipboard-image.png', { type: imgType })
                handlePastedImage(file)
                break
              }
            }
          }).catch(() => {})
        }
      }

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
    window.addEventListener('paste', onPaste)
    window.addEventListener('blur', stopPan)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('paste', onPaste)
      window.removeEventListener('blur', stopPan)
    }
  }, [])
}
