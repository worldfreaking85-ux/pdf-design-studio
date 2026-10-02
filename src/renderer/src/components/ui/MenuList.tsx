import { getCommand, isEnabled, runCommand, shortcutLabel } from '@/editor/commands'
import { useLive } from '@/editor/state'
import { Icon } from './Icon'

function MenuItem({ id, onDone }: { id: string; onDone: () => void }) {
  const cmd = getCommand(id)
  const enabled = useLive(() => (cmd ? isEnabled(cmd) : false))
  const checked = useLive(() => cmd?.checked?.() ?? false)
  if (!cmd) return null
  return (
    <button
      type="button"
      role="menuitem"
      className="mi"
      disabled={!enabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        onDone()
        runCommand(id)
      }}
    >
      <span className="check">{checked && <Icon name="check" />}</span>
      {cmd.icon ? <Icon name={cmd.icon} /> : <span />}
      <span>{cmd.label}</span>
      <kbd>{shortcutLabel(cmd)}</kbd>
    </button>
  )
}

/** Command ids rendered as menu rows; '-' is a separator. */
export function MenuList({ items, onDone }: { items: readonly string[]; onDone: () => void }) {
  return (
    <div role="menu">
      {items.map((id, i) => (id === '-' ? <div key={`sep${i}`} className="msep" /> : <MenuItem key={id} id={id} onDone={onDone} />))}
    </div>
  )
}
