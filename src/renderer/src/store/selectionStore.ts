import { create } from 'zustand'

interface SelectionState {
  pageId: string | null
  ids: string[]
  select: (pageId: string, ids: string[]) => void
  clear: () => void
}

const sameIds = (a: readonly string[], b: readonly string[]): boolean =>
  a.length === b.length && a.every((id, i) => id === b[i])

export const useSelection = create<SelectionState>()((set, get) => ({
  pageId: null,
  ids: [],

  select: (pageId, ids) => {
    const s = get()
    if (ids.length === 0) return s.clear()
    if (s.pageId === pageId && sameIds(s.ids, ids)) return
    set({ pageId, ids })
  },

  clear: () => {
    if (get().ids.length) set({ pageId: null, ids: [] })
  }
}))
