import type { TextBlock } from '@/editor/model/types'
import { getSelection } from '@/editor/state'

export const hasSelection = (): boolean => getSelection() !== null
export const editableCount = (): number => getSelection()?.editable.length ?? 0
export const hasEditable = (): boolean => editableCount() > 0

export const selectedText = (): TextBlock[] =>
  (getSelection()?.editable ?? []).filter((b): b is TextBlock => b.type === 'text')

export const hasText = (): boolean => selectedText().length > 0

/** Ends inline text editing (commits the text) before commands that read or save the doc. */
export function finishEditing(): void {
  const el = document.activeElement
  if (el instanceof HTMLElement && el.isContentEditable) el.blur()
}

export const nextFrame = (): Promise<void> => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())))
