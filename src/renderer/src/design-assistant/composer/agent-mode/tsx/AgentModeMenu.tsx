import '../css/agentMode.css'
import { useState } from 'react'
import type { AgentMode } from '@/ai/types'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon, type IconName } from '@/components/ui/Icon'
import { useChat } from '@/store/chatStore'

export const AGENT_MODES: Record<AgentMode, { label: string; icon: IconName; hint: string }> = {
  agent: { label: 'Agent', icon: 'infinity', hint: 'Designs and changes the page for you' },
  plan: { label: 'Plan', icon: 'plan', hint: 'Shows a plan first — you click Apply' },
  ask: { label: 'Ask', icon: 'ask', hint: 'Answers questions, never edits the page' }
}

/**
 * Agent Mode Menu (∞ Agent ∨):
 * Allows switching between Agent, Plan, and Ask modes.
 */
export function AgentModeMenu() {
  const mode = useChat((s) => s.mode)
  const [open, setOpen] = useState(false)
  const current = AGENT_MODES[mode]

  return (
    <Dropdown
      open={open}
      onClose={() => setOpen(false)}
      side="top"
      className="cmp-dd"
      trigger={
        <button
          className={`cmp-pill mode-${mode}`}
          aria-label={`Mode: ${current.label}`}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name={current.icon} />
          <span>{current.label}</span>
          <Icon name="chevronDown" />
        </button>
      }
    >
      <div className="cmp-menu" role="menu" aria-label="Assistant mode">
        {(Object.keys(AGENT_MODES) as AgentMode[]).map((id) => (
          <button
            key={id}
            role="menuitemradio"
            aria-checked={id === mode}
            className="cmp-opt"
            onClick={() => {
              useChat.getState().setMode(id)
              setOpen(false)
            }}
          >
            <Icon name={AGENT_MODES[id].icon} />
            <span>
              <b>{AGENT_MODES[id].label}</b>
              <small>{AGENT_MODES[id].hint}</small>
            </span>
            {id === mode && <Icon name="check" />}
          </button>
        ))}
      </div>
    </Dropdown>
  )
}

export const ModeMenu = AgentModeMenu
