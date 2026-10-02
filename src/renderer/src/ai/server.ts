/**
 * The NewsDesk AI server (backend/): which models the picker shows, which one
 * is selected, and streamed chat replies. Without the server everything falls
 * back to the built-in assistant.
 */
import { create } from 'zustand'
import type { AiChatRequest, AiModelInfo, AiPagePlan, AiReview } from '@shared/desktop'
import type { NewsItem } from '@/editor/model/types'
import { uid } from '@/lib/ids'
import { loadJson, saveJson } from '@/lib/storage'
import type { NewsCategory } from './categories'

const STORAGE_KEY = 'newsdesk-model-v1'

/** Shown while the server is offline; mirrors backend/app/db/seed.py. */
const DEFAULT_MODELS: AiModelInfo[] = [
  { key: 'auto', label: 'Auto', hint: 'Picks the best model for each task', vision: false, available: false },
  { key: 'gemini-pro', label: 'Gemini Pro', hint: 'Best Telugu, page review, long news batches', vision: true, available: false },
  { key: 'claude-sonnet', label: 'Claude Sonnet', hint: 'Editorial planning and story relationships', vision: true, available: false },
  { key: 'gpt', label: 'GPT', hint: 'Headlines, summaries, strong all-rounder', vision: true, available: false },
  { key: 'claude-opus', label: 'Claude Opus', hint: 'Highest quality full-page planning (slower, costs more)', vision: true, available: false },
  { key: 'gemini-flash', label: 'Gemini Flash', hint: 'Fastest and cheapest, bulk categorising', vision: true, available: false },
  { key: 'gpt-mini', label: 'GPT Mini', hint: 'Fast, low-cost GPT for quick tasks', vision: true, available: false }
]

interface ModelState {
  online: boolean
  models: AiModelInfo[]
  selected: string
  refresh: () => Promise<void>
  select: (key: string) => void
}

export const useModels = create<ModelState>()((set) => ({
  online: false,
  models: DEFAULT_MODELS,
  selected: loadJson(STORAGE_KEY, { selected: 'auto' }).selected,

  refresh: async () => {
    const status = await window.desktop?.ai.status().catch(() => null)
    if (status === undefined) return
    const online = !!status?.online && status.models.length > 0
    set({ online, models: online ? status.models : DEFAULT_MODELS })
  },

  select: (key) => {
    set({ selected: key })
    saveJson(STORAGE_KEY, { selected: key })
  }
}))

const POLL_OFFLINE_MS = 4_000
const POLL_ONLINE_MS = 60_000

/** Keeps the online state current — the app starts the server itself, which takes a few seconds. */
export function watchServer(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  let stopped = false
  const tick = async (): Promise<void> => {
    await useModels.getState().refresh()
    if (!stopped) timer = setTimeout(() => void tick(), useModels.getState().online ? POLL_ONLINE_MS : POLL_OFFLINE_MS)
  }
  void tick()
  return () => {
    stopped = true
    clearTimeout(timer)
  }
}

/** The selected model when the server can answer with it, else null (built-in assistant). */
export function serverModel(): string | null {
  const { online, models, selected } = useModels.getState()
  if (!online) return null
  return models.find((m) => m.key === selected)?.available ? selected : null
}

/**
 * The server's page plan (AI model + models trained on the reference papers),
 * or null when the server is offline or fails — the built-in rules design then.
 */
export async function planNews(news: readonly NewsItem[]): Promise<AiPagePlan | null> {
  const ai = window.desktop?.ai
  if (!ai || !useModels.getState().online) return null
  try {
    const items = news.map((n) => ({ id: n.id, text: n.text, images: n.images.length }))
    return await ai.plan({ model: serverModel() ?? 'auto', news: items })
  } catch (err) {
    console.warn('AI plan failed:', err)
    return null
  }
}

/** The art director's check of a page screenshot, or null when the server is offline or fails. */
export async function reviewPage(image: string, page: string): Promise<AiReview | null> {
  const ai = window.desktop?.ai
  if (!ai || !useModels.getState().online) return null
  try {
    return await ai.review({ image, page })
  } catch (err) {
    console.warn('AI review failed:', err)
    return null
  }
}

/** Tells the server about a correction so its models learn from it (best effort). */
export function sendFeedback(text: string, category: NewsCategory, previous: NewsCategory): void {
  if (!useModels.getState().online) return
  window.desktop?.ai.feedback({ text, category, previous_category: previous }).catch(() => {})
}

/** Streams a reply from the server; resolves with the model that answered. */
export function streamChat(req: AiChatRequest, onText: (text: string) => void): Promise<{ model: string; ms: number }> {
  const ai = window.desktop?.ai
  if (!ai) return Promise.reject(new Error('The AI server works in the desktop app'))
  const id = uid('chat')
  return new Promise((resolve, reject) => {
    const off = ai.onChat((e) => {
      if (e.id !== id) return
      if ('text' in e) return onText(e.text)
      off()
      if ('error' in e) reject(new Error(e.error))
      else resolve({ model: e.model, ms: e.ms })
    })
    ai.chat(id, req).catch((err: unknown) => {
      off()
      reject(err instanceof Error ? err : new Error(String(err)))
    })
  })
}
