import { create } from 'zustand'
import type { AgentMode, ChatMessage } from '@/ai/types'
import { estimateTokens, useUsage } from '@/ai/usage'
import { uid } from '@/lib/ids'
import { loadJson, saveJson } from '@/lib/storage'

const STORAGE_KEY = 'newsdesk-chat-v1'

/** A message without its id; the store assigns ids. */
export type NewMessage = ChatMessage extends infer M ? (M extends ChatMessage ? Omit<M, 'id'> : never) : never

interface ChatState {
  messages: ChatMessage[]
  mode: AgentMode
  busy: boolean

  setMode: (mode: AgentMode) => void
  say: (text: string) => void
  /** Appends messages and returns their ids. */
  push: (...messages: NewMessage[]) => string[]
  /** Replaces one message (e.g. the typing indicator) with others; returns their ids. */
  replace: (id: string, ...messages: NewMessage[]) => string[]
  update: (id: string, fn: (m: ChatMessage) => ChatMessage) => void
  setBusy: (busy: boolean) => void
  reset: () => void
}

/** Text that counts towards the monthly token usage. */
function billableText(m: NewMessage): string {
  if (m.role === 'me') return [m.text, ...(m.attachments ?? []).map((a) => a.text ?? '')].join(' ')
  switch (m.kind) {
    case 'text':
    case 'permission':
      return m.text
    case 'code':
      return `${m.intro} ${m.code}`
    case 'report':
      return m.groups.map((g) => g.category).join(' ')
    case 'attachments':
      return m.newsText
    case 'typing':
      return ''
  }
}

function withIds(messages: NewMessage[]): ChatMessage[] {
  useUsage.getState().add(messages.reduce((sum, m) => sum + estimateTokens(billableText(m)), 0))
  return messages.map((m) => ({ ...m, id: uid('m') }) as ChatMessage)
}

export const useChat = create<ChatState>()((set, get) => ({
  messages: [],
  mode: loadJson<{ mode: AgentMode }>(STORAGE_KEY, { mode: 'agent' }).mode,
  busy: false,

  setMode: (mode) => {
    set({ mode })
    saveJson(STORAGE_KEY, { mode })
  },

  say: (text) => void get().push({ role: 'ai', kind: 'text', text }),

  push: (...messages) => {
    const added = withIds(messages)
    set((s) => ({ messages: [...s.messages, ...added] }))
    return added.map((m) => m.id)
  },

  replace: (id, ...messages) => {
    const added = withIds(messages)
    set((s) => ({ messages: s.messages.flatMap((m) => (m.id === id ? added : [m])) }))
    return added.map((m) => m.id)
  },

  update: (id, fn) => set((s) => ({ messages: s.messages.map((m) => (m.id === id ? fn(m) : m)) })),

  setBusy: (busy) => set({ busy }),

  reset: () => set({ messages: [], busy: false })
}))
