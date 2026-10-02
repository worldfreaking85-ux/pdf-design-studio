import { memo } from 'react'
import { getCommand, isEnabled, runCommand, shortcutLabel } from '@/editor/commands'
import { useLive } from '@/editor/state'
import { Icon } from './Icon'

interface Props {
  id: string
  /** Show the label next to the icon. */
  text?: boolean
  className?: string
}

/** Toolbar/panel button bound to a registered command (label, icon, shortcut, enabled, checked). */
export const CommandButton = memo(function CommandButton({ id, text, className }: Props) {
  const cmd = getCommand(id)
  const enabled = useLive(() => (cmd ? isEnabled(cmd) : false))
  const checked = useLive(() => cmd?.checked?.() ?? false)
  if (!cmd) {
    if (import.meta.env.DEV) console.warn(`Unknown command: ${id}`)
    return null
  }
  const keys = shortcutLabel(cmd)
  const title = keys ? `${cmd.label} (${keys})` : cmd.label

  return (
    <button
      type="button"
      className={`${text ? 'btn' : 'ib'}${checked ? ' on' : ''}${className ? ` ${className}` : ''}`}
      title={title}
      aria-label={cmd.label}
      aria-pressed={cmd.checked ? checked : undefined}
      disabled={!enabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => runCommand(id)}
    >
      {cmd.icon && <Icon name={cmd.icon} />}
      {text && <span>{cmd.label}</span>}
    </button>
  )
})
