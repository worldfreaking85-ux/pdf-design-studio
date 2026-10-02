/**
 * Subscription plan and monthly token usage of the assistant. Stored on this
 * computer; billing is not connected yet, so switching plans takes effect locally.
 */
import { create } from 'zustand'
import { loadJson, saveJson } from '@/lib/storage'

const STORAGE_KEY = 'newsdesk-usage-v1'

export type PlanId = 'free' | 'pro' | 'team'

export const PLANS: Record<PlanId, { label: string; tokens: number; blurb: string }> = {
  free: { label: 'Free', tokens: 50_000, blurb: 'Try the assistant' },
  pro: { label: 'Pro', tokens: 1_000_000, blurb: 'Daily editions' },
  team: { label: 'Team', tokens: 5_000_000, blurb: 'Whole newsroom' }
}

/** Rough token estimate: ~4 Latin characters or ~1.5 Indic characters per token. */
export function estimateTokens(text: string): number {
  let latin = 0
  let other = 0
  for (const ch of text) {
    if (ch.charCodeAt(0) < 0x0250) latin++
    else other++
  }
  return Math.ceil(latin / 4 + other / 1.5)
}

const monthKey = (d = new Date()): string => `${d.getFullYear()}-${d.getMonth() + 1}`

/** First day of next month, e.g. "1 Nov". */
export function resetDate(d = new Date()): string {
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })
}

interface Usage {
  plan: PlanId
  month: string
  used: number
}

interface UsageState extends Usage {
  add: (tokens: number) => void
  setPlan: (plan: PlanId) => void
}

const persist = (s: Usage): void => saveJson(STORAGE_KEY, { plan: s.plan, month: s.month, used: s.used })

function initial(): Usage {
  const saved = loadJson<Usage>(STORAGE_KEY, { plan: 'free', month: monthKey(), used: 0 })
  return saved.month === monthKey() ? saved : { ...saved, month: monthKey(), used: 0 }
}

export const useUsage = create<UsageState>()((set, get) => ({
  ...initial(),

  add: (tokens) => {
    if (tokens <= 0) return
    const month = monthKey()
    const used = (get().month === month ? get().used : 0) + tokens
    set({ month, used })
    persist(get())
  },

  setPlan: (plan) => {
    set({ plan })
    persist(get())
  }
}))

export const tokenLimit = (): number => PLANS[useUsage.getState().plan].tokens
export const outOfTokens = (): boolean => {
  const s = useUsage.getState()
  return s.month === monthKey() && s.used >= PLANS[s.plan].tokens
}
