import type { IconName } from '@/components/ui/Icon'
import { setTextStyle } from '@/editor/actions'
import type { TextAlign, TextStyle, VerticalAlign } from '@/editor/model/types'
import { hasText, selectedText } from '@/editor/commands/helpers'
import { defineCommands, type Command } from '@/editor/commands/registry'
import type { TextBoolKey } from '../types/textTypes'

const allHave = <K extends keyof TextStyle>(key: K, value: TextStyle[K]): boolean => {
  const list = selectedText()
  return list.length > 0 && list.every((b) => b.style[key] === value)
}

function toggle(key: TextBoolKey, id: string, label: string, icon: IconName, keys?: string): Command {
  return {
    id,
    label,
    icon,
    keys,
    enabled: hasText,
    checked: () => allHave(key, true),
    run: () => setTextStyle({ [key]: !allHave(key, true) })
  }
}

const ALIGN: [TextAlign, string, IconName, string][] = [
  ['left', 'Align text left', 'alignLeft', 'Mod+Shift+L'],
  ['center', 'Centre text', 'alignCenter', 'Mod+Shift+E'],
  ['right', 'Align text right', 'alignRight', 'Mod+Shift+R'],
  ['justify', 'Justify text', 'alignJustify', 'Mod+Shift+J']
]

const VALIGN: [VerticalAlign, string, IconName][] = [
  ['top', 'Align text to top', 'vAlignTop'],
  ['middle', 'Align text to middle', 'vAlignMiddle'],
  ['bottom', 'Align text to bottom', 'vAlignBottom']
]

export function resizeText(step: number): void {
  const list = selectedText()
  if (list.length === 0) return
  const size = Math.max(4, Math.min(400, Math.round(list[0]!.style.fontSize + step)))
  setTextStyle({ fontSize: size }, 'font-size-step')
}

export function registerTextCommands(): void {
  defineCommands([
    toggle('bold', 'text.bold', 'Bold', 'bold', 'Mod+B'),
    toggle('italic', 'text.italic', 'Italic', 'italic', 'Mod+I'),
    toggle('underline', 'text.underline', 'Underline', 'underline', 'Mod+U'),
    toggle('strike', 'text.strike', 'Strikethrough', 'strike', 'Mod+Shift+X'),
    toggle('dropCap', 'text.dropCap', 'Drop cap', 'dropCap'),
    ...ALIGN.map(([align, label, icon, keys]) => ({
      id: `text.align.${align}`,
      label,
      icon,
      keys,
      enabled: hasText,
      checked: () => allHave('align', align),
      run: () => setTextStyle({ align })
    })),
    ...VALIGN.map(([valign, label, icon]) => ({
      id: `text.valign.${valign}`,
      label,
      icon,
      enabled: hasText,
      checked: () => allHave('valign', valign),
      run: () => setTextStyle({ valign })
    })),
    ...[1, 2, 3, 4, 5, 6].map((cols) => ({
      id: `text.columns.${cols}`,
      label: `${cols} ${cols === 1 ? 'column' : 'columns'}`,
      enabled: hasText,
      checked: () => allHave('columns', cols),
      run: () => setTextStyle({ columns: cols })
    })),
    {
      id: 'text.bigger',
      label: 'Increase font size',
      keys: 'Mod+Shift+.',
      enabled: hasText,
      run: () => resizeText(1)
    },
    {
      id: 'text.smaller',
      label: 'Decrease font size',
      keys: 'Mod+Shift+,',
      enabled: hasText,
      run: () => resizeText(-1)
    }
  ])
}

// Auto-register on import
registerTextCommands()
