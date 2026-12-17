import { create } from 'zustand'

const TOAST_MS = 2200

interface UiState {
  /** `undefined` = closed, `null` = adding new news, string = editing that news id. */
  newsModal: string | null | undefined
  versionsOpen: boolean
  historyOpen: boolean
  reportersOpen: boolean
  /** Message is kept while hidden so the fade-out still shows the text. */
  toast: { message: string; visible: boolean }
  /** `doc.newsSeq` when the user last clicked News; adding news after that makes it pending again. */
  newsCompletedAt: number | null

  openNewsModal: (editingId?: string) => void
  closeNewsModal: () => void
  setVersionsOpen: (open: boolean) => void
  setHistoryOpen: (open: boolean) => void
  setReportersOpen: (open: boolean) => void
  markNewsCompleted: (newsSeq: number) => void
}

export const useUi = create<UiState>()((set) => ({
  newsModal: undefined,
  versionsOpen: false,
  historyOpen: false,
  reportersOpen: false,
  toast: { message: '', visible: false },
  newsCompletedAt: null,

  openNewsModal: (editingId) => set({ newsModal: editingId ?? null }),
  closeNewsModal: () => set({ newsModal: undefined }),
  setVersionsOpen: (versionsOpen) => set({ versionsOpen }),
  setHistoryOpen: (historyOpen) => set({ historyOpen }),
  setReportersOpen: (reportersOpen) => set({ reportersOpen }),
  markNewsCompleted: (newsCompletedAt) => set({ newsCompletedAt })
}))

export const isModalOpen = (): boolean => {
  const s = useUi.getState()
  return s.newsModal !== undefined || s.versionsOpen || s.historyOpen || s.reportersOpen
}

let toastTimer: ReturnType<typeof setTimeout> | undefined

export function toast(message: string): void {
  clearTimeout(toastTimer)
  useUi.setState({ toast: { message, visible: true } })
  toastTimer = setTimeout(() => useUi.setState((s) => ({ toast: { ...s.toast, visible: false } })), TOAST_MS)
}
