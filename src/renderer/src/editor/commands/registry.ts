import type { IconName } from '@/components/ui/Icon'

export interface Command {
  id: string
  label: string
  icon?: IconName
  /** e.g. 'Mod+Shift+Z'. Mod = Ctrl (Cmd on macOS). Keys use physical positions, so Telugu layouts work too. */
  keys?: string | readonly string[]
  /** Allowed while focus is in a text field (e.g. Save). */
  global?: boolean
  run: () => void
  enabled?: () => boolean
  checked?: () => boolean
}

const registry = new Map<string, Command>()
let shortcutMap: Map<string, Command> | null = null

export function defineCommands(list: readonly Command[]): void {
  for (const c of list) {
    if (registry.has(c.id)) throw new Error(`Duplicate command id: ${c.id}`)
    registry.set(c.id, c)
  }
  shortcutMap = null
}

export const getCommand = (id: string): Command | undefined => registry.get(id)

export const isEnabled = (c: Command): boolean => (c.enabled ? c.enabled() : true)

export function runCommand(id: string): boolean {
  const c = registry.get(id)
  if (!c || !isEnabled(c)) return false
  c.run()
  return true
}

const CODE_NAMES: Record<string, string> = {
  Equal: '=',
  NumpadAdd: '=',
  Minus: '-',
  NumpadSubtract: '-',
  BracketLeft: '[',
  BracketRight: ']',
  Semicolon: ';',
  Quote: "'",
  Comma: ',',
  Period: '.',
  Slash: '/',
  Backquote: '`'
}

function keyName(e: KeyboardEvent): string {
  const { code } = e
  if (code.startsWith('Key')) return code.slice(3)
  if (code.startsWith('Digit')) return code.slice(5)
  return CODE_NAMES[code] ?? code
}

const canonical = (mod: boolean, alt: boolean, shift: boolean, key: string): string =>
  `${mod ? 'Mod+' : ''}${alt ? 'Alt+' : ''}${shift ? 'Shift+' : ''}${key}`

function parse(spec: string): string {
  const parts = spec.split('+')
  const key = parts.pop()!
  return canonical(parts.includes('Mod'), parts.includes('Alt'), parts.includes('Shift'), key)
}

export function matchShortcut(e: KeyboardEvent): Command | undefined {
  if (!shortcutMap) {
    shortcutMap = new Map()
    for (const c of registry.values()) {
      const keys = typeof c.keys === 'string' ? [c.keys] : (c.keys ?? [])
      for (const k of keys) {
        const combo = parse(k)
        const taken = shortcutMap.get(combo)
        if (taken && import.meta.env.DEV) console.warn(`Shortcut ${k} used by both ${taken.id} and ${c.id}`)
        shortcutMap.set(combo, c)
      }
    }
  }
  return shortcutMap.get(canonical(e.ctrlKey || e.metaKey, e.altKey, e.shiftKey, keyName(e)))
}

const IS_MAC = navigator.platform.toUpperCase().includes('MAC')
const PRETTY: Record<string, string> = { ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Escape: 'Esc' }

export function shortcutLabel(c: Command): string {
  const first = typeof c.keys === 'string' ? c.keys : c.keys?.[0]
  if (!first) return ''
  return first
    .split('+')
    .map((p) => (p === 'Mod' ? (IS_MAC ? '⌘' : 'Ctrl') : (PRETTY[p] ?? p)))
    .join('+')
}
