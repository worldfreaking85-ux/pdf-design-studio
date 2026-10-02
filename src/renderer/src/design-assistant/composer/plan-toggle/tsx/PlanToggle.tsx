import '../css/planToggle.css'
import { useState } from 'react'
import { VOICE_LANGUAGES, type VoiceLanguage, type VoiceQuality } from '@shared/desktop'
import { PLANS, resetDate, useUsage, type PlanId } from '@/ai/usage'
import { useVoiceSettings, VOICE_QUALITY } from '@/ai/voice/settings'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { toast } from '@/store/uiStore'

const compact = (n: number): string => (n >= 1_000_000 ? `${n / 1_000_000}M` : n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`)

function Subscription() {
  const plan = useUsage((s) => s.plan)
  return (
    <section className="auto-sec" aria-label="Subscription">
      <h4>Subscription</h4>
      {(Object.keys(PLANS) as PlanId[]).map((id) => (
        <div key={id} className={`auto-plan${id === plan ? ' on' : ''}`} data-plan={id}>
          <span>
            <b>{PLANS[id].label}</b>
            <small>
              {compact(PLANS[id].tokens)} tokens / month · {PLANS[id].blurb}
            </small>
          </span>
          {id === plan ? (
            <em>Current</em>
          ) : (
            <button
              onClick={() => {
                useUsage.getState().setPlan(id)
                toast(`Switched to ${PLANS[id].label} (billing is not connected in this version)`)
              }}
            >
              Switch
            </button>
          )}
        </div>
      ))}
    </section>
  )
}

function Tokens() {
  const plan = useUsage((s) => s.plan)
  const used = useUsage((s) => s.used)
  const limit = PLANS[plan].tokens
  const pct = Math.min(100, (used / limit) * 100)
  return (
    <section className="auto-sec" aria-label="Tokens">
      <h4>Tokens this month</h4>
      <div className="auto-tokens">
        <b>{used.toLocaleString()}</b> of {limit.toLocaleString()} used
      </div>
      <div className={`auto-bar${pct >= 90 ? ' low' : ''}`} role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: `${pct}%` }} />
      </div>
      <small className="auto-note">Resets on {resetDate()}</small>
    </section>
  )
}

function VoiceSettings() {
  const quality = useVoiceSettings((s) => s.quality)
  const language = useVoiceSettings((s) => s.language)
  const set = useVoiceSettings((s) => s.set)
  return (
    <section className="auto-sec" aria-label="Voice typing">
      <h4>Voice typing</h4>
      {(Object.keys(VOICE_QUALITY) as VoiceQuality[]).map((q) => (
        <label key={q} className="auto-radio">
          <input type="radio" name="voice-quality" checked={q === quality} onChange={() => set({ quality: q })} />
          <span>
            <b>{VOICE_QUALITY[q].label}</b>
            <small>{VOICE_QUALITY[q].hint}</small>
          </span>
        </label>
      ))}
      <label className="auto-lang">
        Language
        <select
          value={language ?? ''}
          aria-label="Voice language"
          onChange={(e) => set({ language: (e.target.value || null) as VoiceLanguage | null })}
        >
          <option value="">Auto-detect</option>
          {(Object.entries(VOICE_LANGUAGES) as [VoiceLanguage, string][]).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </select>
      </label>
    </section>
  )
}

/** "Plan ⌄": subscription, token usage and voice settings. */
export function PlanToggle() {
  const [open, setOpen] = useState(false)
  return (
    <Dropdown
      open={open}
      onClose={() => setOpen(false)}
      side="top"
      className="cmp-dd"
      trigger={
        <button className="cmp-pill plain" aria-label="Plan" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          Plan
          <Icon name="chevronDown" />
        </button>
      }
    >
      <div className="auto-menu" role="dialog" aria-label="Plan">
        <div className="auto-head">
          <b>Plan</b>
          <small>Your subscription, tokens and voice typing</small>
        </div>
        <Subscription />
        <Tokens />
        <VoiceSettings />
      </div>
    </Dropdown>
  )
}

export const PlanMenu = PlanToggle
