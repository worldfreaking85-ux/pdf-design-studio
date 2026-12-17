import { create } from 'zustand'
import type { Doc } from '@/editor/model/types'
import { useDocument, type Asset } from '@/store/documentStore'
import { useTabs } from '@/store/tabStore'
import { useSelection } from '@/store/selectionStore'
import { useView } from '@/store/viewStore'
import { useHeaderStore } from '@/header/headerStore'
import { useAuth } from '@/auth/ts/authStore'
import { LOCAL_API } from '@/auth/ts/supabaseAuth'
import { uid } from '@/lib/ids'

const LEGACY_HISTORY_KEY = 'newsdesk-paper-history'
const HISTORY_KEY_PREFIX = 'newsdesk-paper-history:'
const MAX_HISTORY_ITEMS = 25

export interface PaperHistoryEntry {
  id: string
  title: string
  updatedAt: number
  pageCount: number
  newsCount: number
  doc: Doc
  assets: Record<string, Asset>
}

function currentUserEmail(): string | null {
  const email = useAuth.getState().user?.email?.trim().toLowerCase()
  return email || null
}

function storageKeyFor(email: string | null): string {
  return email ? `${HISTORY_KEY_PREFIX}${email}` : LEGACY_HISTORY_KEY
}

function parseEntries(raw: string | null): PaperHistoryEntry[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function loadLocalHistory(email: string | null): PaperHistoryEntry[] {
  if (!email) return []
  const scopedKey = storageKeyFor(email)
  const scoped = parseEntries(localStorage.getItem(scopedKey))
  if (scoped.length > 0) return scoped

  // One-time migration from legacy unscoped key so previously created papers appear for this email
  const legacy = parseEntries(localStorage.getItem(LEGACY_HISTORY_KEY))
  if (legacy.length > 0) {
    persistLocalHistory(email, legacy)
    return legacy
  }
  return []
}

function persistLocalHistory(email: string | null, entries: PaperHistoryEntry[]): void {
  if (!email) return
  const key = storageKeyFor(email)
  const capped = entries.slice(0, MAX_HISTORY_ITEMS)
  // First try saving full entries (with images)
  for (let count = capped.length; count >= 1; count--) {
    try {
      localStorage.setItem(key, JSON.stringify(capped.slice(0, count)))
      return
    } catch {
      // Storage quota tight — try fewer items
    }
  }
  // If even 1 full entry exceeds 5MB localStorage quota, save slimmed entries (preserving doc/news/layout)
  const slim = capped.map((e) => ({ ...e, assets: {} }))
  for (let count = slim.length; count >= 0; count--) {
    try {
      localStorage.setItem(key, JSON.stringify(slim.slice(0, count)))
      return
    } catch {
      // Continue
    }
  }
}

function mergeHistoryEntries(a: PaperHistoryEntry[], b: PaperHistoryEntry[]): PaperHistoryEntry[] {
  const map = new Map<string, PaperHistoryEntry>()
  for (const item of [...a, ...b]) {
    if (!item?.id || !item?.doc) continue
    const prev = map.get(item.id)
    if (!prev || item.updatedAt > prev.updatedAt) {
      map.set(item.id, item)
    } else if (item.updatedAt === prev.updatedAt && Object.keys(item.assets || {}).length > Object.keys(prev.assets || {}).length) {
      map.set(item.id, item)
    }
  }
  return [...map.values()].sort((x, y) => y.updatedAt - x.updatedAt).slice(0, MAX_HISTORY_ITEMS)
}

function inferPaperTitle(doc: Doc, fallbackTitle?: string): string {
  const firstNewsHeadline = doc.news[0]?.headline?.trim() || doc.news[0]?.text?.trim().split(/\n+/)[0]?.slice(0, 48)
  const mastheadName = useHeaderStore.getState().config.name?.trim()
  if (firstNewsHeadline && mastheadName) return `${mastheadName} — ${firstNewsHeadline}`
  if (firstNewsHeadline) return firstNewsHeadline
  if (fallbackTitle?.trim()) return fallbackTitle.trim()
  if (mastheadName) return mastheadName
  return `Newspaper (${doc.pages.length}p)`
}

async function syncEntryToServer(email: string, entry: PaperHistoryEntry): Promise<void> {
  try {
    await fetch(`${LOCAL_API}/api/history`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, ...entry }),
      signal: AbortSignal.timeout(4000)
    })
  } catch {
    // Offline or backend not running — localStorage still holds the entry
  }
}

interface PaperHistoryState {
  entries: PaperHistoryEntry[]
  syncForUser: (email: string | null) => Promise<void>
  recordPaper: (doc: Doc, assets: Record<string, Asset>, customTitle?: string) => void
  openPaper: (id: string) => boolean
  deleteEntry: (id: string) => void
  clearHistory: () => void
}

export const usePaperHistory = create<PaperHistoryState>()((set, get) => ({
  entries: loadLocalHistory(currentUserEmail()),

  syncForUser: async (email) => {
    if (!email) {
      set({ entries: [] })
      return
    }
    const localEntries = loadLocalHistory(email)
    set({ entries: localEntries })

    try {
      const res = await fetch(`${LOCAL_API}/api/history?email=${encodeURIComponent(email)}`, {
        signal: AbortSignal.timeout(4000)
      })
      if (!res.ok) return
      const data = (await res.json()) as { entries?: PaperHistoryEntry[] }
      const remoteEntries = Array.isArray(data.entries) ? data.entries : []
      const merged = mergeHistoryEntries(localEntries, remoteEntries)
      set({ entries: merged })
      persistLocalHistory(email, merged)

      // Push any local-only entries up to backend SQLite so they persist beyond localStorage
      const remoteIds = new Set(remoteEntries.map((r) => r.id))
      for (const local of localEntries) {
        if (!remoteIds.has(local.id)) {
          void syncEntryToServer(email, local)
        }
      }
    } catch {
      // Backend unreachable; local entries remain loaded
    }
  },

  recordPaper: (doc, assets, customTitle) => {
    const email = currentUserEmail()
    if (!email) return
    const hasContent =
      doc.news.length > 0 ||
      doc.pages.some((p) => p.blocks.some((b) => b.story?.newsId !== '__masthead__' && !b.story?.newsId?.startsWith('__folio_')))
    if (!hasContent) return

    const activeTab = useTabs.getState().tabs.find((t) => t.id === useTabs.getState().activeTabId)
    const id = activeTab?.id || doc.pages[0]?.id || uid('hist')
    const title = inferPaperTitle(doc, customTitle)
    const entry: PaperHistoryEntry = {
      id,
      title,
      updatedAt: Date.now(),
      pageCount: doc.pages.length,
      newsCount: doc.news.length,
      doc,
      assets
    }

    const next = [entry, ...get().entries.filter((e) => e.id !== id)].slice(0, MAX_HISTORY_ITEMS)
    set({ entries: next })
    persistLocalHistory(email, next)
    void syncEntryToServer(email, entry)
  },

  openPaper: (id) => {
    const entry = get().entries.find((e) => e.id === id)
    if (!entry) return false

    const tabsState = useTabs.getState()
    const existingTab = tabsState.tabs.find((t) => t.id === entry.id)
    if (existingTab) {
      tabsState.switchTab(existingTab.id)
      return true
    }

    const tabId = entry.id || uid('tab')
    const snapshot = {
      doc: entry.doc,
      assets: entry.assets || {},
      versions: [],
      filePath: null,
      past: [],
      future: [],
      savedDoc: entry.doc
    }

    useTabs.setState((s) => ({
      tabs: [
        ...s.tabs,
        {
          id: tabId,
          title: entry.title.slice(0, 32),
          language: 'telugu',
          snapshot
        }
      ],
      activeTabId: tabId
    }))

    useDocument.getState().load(snapshot)
    useSelection.getState().clear()
    const firstPage = entry.doc.pages[0]?.id
    if (firstPage) {
      useView.getState().set({ activePageId: firstPage, editingId: null })
    }
    return true
  },

  deleteEntry: (id) => {
    const email = currentUserEmail()
    const next = get().entries.filter((e) => e.id !== id)
    set({ entries: next })
    persistLocalHistory(email, next)
    if (email) {
      void fetch(`${LOCAL_API}/api/history/${encodeURIComponent(id)}?email=${encodeURIComponent(email)}`, {
        method: 'DELETE',
        signal: AbortSignal.timeout(3000)
      }).catch(() => {})
    }
  },

  clearHistory: () => {
    const email = currentUserEmail()
    set({ entries: [] })
    persistLocalHistory(email, [])
    if (email) {
      void fetch(`${LOCAL_API}/api/history?email=${encodeURIComponent(email)}`, {
        method: 'DELETE',
        signal: AbortSignal.timeout(3000)
      }).catch(() => {})
    }
  }
}))

// Automatically sync history when user logs in / switches account / logs out
let lastSyncedEmail: string | null = currentUserEmail()
if (lastSyncedEmail) {
  void usePaperHistory.getState().syncForUser(lastSyncedEmail)
}

useAuth.subscribe((state) => {
  const email = state.user?.email?.trim().toLowerCase() || null
  if (email === lastSyncedEmail) return
  lastSyncedEmail = email
  void usePaperHistory.getState().syncForUser(email)
})

// Automatically record papers whenever the user edits/commits changes (debounced 1500ms)
let historyTimer: ReturnType<typeof setTimeout> | undefined
let lastRecordedDoc: Doc | null = null

useDocument.subscribe((state) => {
  if (state.doc === lastRecordedDoc) return
  lastRecordedDoc = state.doc
  clearTimeout(historyTimer)
  historyTimer = setTimeout(() => {
    const activeTab = useTabs.getState().tabs.find((t) => t.id === useTabs.getState().activeTabId)
    usePaperHistory.getState().recordPaper(state.doc, state.assets, activeTab?.title)
  }, 1500)
})
