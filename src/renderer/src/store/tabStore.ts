import { create } from 'zustand'
import { createDoc } from '@/editor/model/defaults'
import type { Doc } from '@/editor/model/types'
import { useDocument, type DocumentSnapshot } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useView } from '@/store/viewStore'
import { useLanguage, type LanguageCode } from '@/store/languageStore'
import { uid } from '@/lib/ids'

export interface TabSnapshot extends DocumentSnapshot {
  past: Doc[]
  future: Doc[]
  savedDoc: Doc
}

export interface TabItem {
  id: string
  title: string
  language?: LanguageCode
  snapshot: TabSnapshot
}

export interface DraftTabItem extends TabItem {
  closedAt: number
  pageCount: number
  newsCount: number
}

interface TabsState {
  tabs: TabItem[]
  activeTabId: string
  draftTabs: DraftTabItem[]
  addTab: (title?: string) => void
  closeTab: (id: string) => void
  restoreDraft: (id: string) => void
  deleteDraft: (id: string) => void
  clearDrafts: () => void
  switchTab: (id: string) => void
  renameTab: (id: string, title: string) => void
  setActiveTabLanguage: (lang: LanguageCode) => void
}

const DRAFTS_STORAGE_KEY = 'newsdesk-draft-tabs'

function loadPersistedDrafts(): DraftTabItem[] {
  try {
    const raw = localStorage.getItem(DRAFTS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function savePersistedDrafts(drafts: DraftTabItem[]): void {
  const slim = drafts.slice(0, 12).map((d) => ({
    ...d,
    snapshot: {
      ...d.snapshot,
      past: [],
      future: [],
      savedDoc: d.snapshot.doc
    }
  }))
  for (let count = slim.length; count >= 0; count--) {
    try {
      localStorage.setItem(DRAFTS_STORAGE_KEY, JSON.stringify(slim.slice(0, count)))
      return
    } catch {
      // Storage quota tight — drop oldest draft and retry
    }
  }
}

const initialTabId = uid('tab')
const initialDoc = createDoc()

export const useTabs = create<TabsState>()((set, get) => ({
  tabs: [
    {
      id: initialTabId,
      title: 'Newspaper 1',
      language: 'telugu',
      snapshot: {
        doc: initialDoc,
        assets: {},
        versions: [],
        filePath: null,
        past: [],
        future: [],
        savedDoc: initialDoc
      }
    }
  ],
  activeTabId: initialTabId,
  draftTabs: loadPersistedDrafts(),

  setActiveTabLanguage: (lang) => {
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === s.activeTabId ? { ...t, language: lang } : t))
    }))
  },

  addTab: (customTitle) => {
    const { tabs, activeTabId } = get()
    const currentDoc = useDocument.getState()
    const currentLang = useLanguage.getState().currentLanguage

    // 1. Snapshot current active tab
    const updatedTabs = tabs.map((t) =>
      t.id === activeTabId
        ? {
            ...t,
            language: currentLang,
            title: t.snapshot.filePath
              ? t.snapshot.filePath.split(/[\\/]/).pop()?.replace(/\.json$/i, '') || t.title
              : t.title,
            snapshot: {
              doc: currentDoc.doc,
              assets: currentDoc.assets,
              versions: currentDoc.versions,
              filePath: currentDoc.filePath,
              past: currentDoc.past,
              future: currentDoc.future,
              savedDoc: currentDoc.savedDoc
            }
          }
        : t
    )

    // 2. Create new fresh newspaper tab (defaults to Telugu independently)
    const freshDoc = createDoc()
    const newId = uid('tab')
    const nextNum = updatedTabs.length + 1
    const newTab: TabItem = {
      id: newId,
      title: customTitle || `Newspaper ${nextNum}`,
      language: 'telugu',
      snapshot: {
        doc: freshDoc,
        assets: {},
        versions: [],
        filePath: null,
        past: [],
        future: [],
        savedDoc: freshDoc
      }
    }

    set({ tabs: [...updatedTabs, newTab], activeTabId: newId })

    // 3. Switch active language to the new tab's language
    useLanguage.getState().setLanguage('telugu')

    // 4. Load fresh doc into editor
    useDocument.getState().load(newTab.snapshot)
    useDocument.setState({ past: [], future: [], savedDoc: freshDoc })
    useSelection.getState().clear()
    const firstPage = freshDoc.pages[0]?.id
    if (firstPage) {
      useView.getState().set({ activePageId: firstPage, editingId: null })
    }
  },

  switchTab: (targetId) => {
    const { tabs, activeTabId } = get()
    if (targetId === activeTabId) return
    const currentDoc = useDocument.getState()
    const currentLang = useLanguage.getState().currentLanguage

    // 1. Snapshot current active tab
    const updatedTabs = tabs.map((t) =>
      t.id === activeTabId
        ? {
            ...t,
            language: currentLang,
            snapshot: {
              doc: currentDoc.doc,
              assets: currentDoc.assets,
              versions: currentDoc.versions,
              filePath: currentDoc.filePath,
              past: currentDoc.past,
              future: currentDoc.future,
              savedDoc: currentDoc.savedDoc
            }
          }
        : t
    )

    const target = updatedTabs.find((t) => t.id === targetId)
    if (!target) return

    set({ tabs: updatedTabs, activeTabId: targetId })

    // 2. Switch active language to the target tab's language
    const targetLang = target.language || 'telugu'
    useLanguage.getState().setLanguage(targetLang)

    // 3. Load target doc into editor
    useDocument.getState().load(target.snapshot)
    useDocument.setState({
      past: target.snapshot.past || [],
      future: target.snapshot.future || [],
      savedDoc: target.snapshot.savedDoc || target.snapshot.doc
    })
    useSelection.getState().clear()
    const firstPage = target.snapshot.doc.pages[0]?.id
    if (firstPage) {
      useView.getState().set({ activePageId: firstPage, editingId: null })
    }
  },

  closeTab: (targetId) => {
    const { tabs, activeTabId, draftTabs } = get()
    const targetTab = tabs.find((t) => t.id === targetId)
    if (!targetTab) return

    const currentDoc = useDocument.getState()
    const currentLang = useLanguage.getState().currentLanguage

    // 1. Capture snapshot of the tab being closed so it can be restored anytime
    const isTargetActive = targetId === activeTabId
    const closingDoc = isTargetActive ? currentDoc.doc : targetTab.snapshot.doc
    const closingSnapshot: TabSnapshot = isTargetActive
      ? {
          doc: currentDoc.doc,
          assets: currentDoc.assets,
          versions: currentDoc.versions,
          filePath: currentDoc.filePath,
          past: currentDoc.past,
          future: currentDoc.future,
          savedDoc: currentDoc.savedDoc
        }
      : targetTab.snapshot

    const draftItem: DraftTabItem = {
      ...targetTab,
      language: isTargetActive ? currentLang : (targetTab.language || 'telugu'),
      snapshot: closingSnapshot,
      closedAt: Date.now(),
      pageCount: closingDoc.pages?.length || 1,
      newsCount: closingDoc.news?.length || 0
    }

    const updatedDrafts = [draftItem, ...draftTabs.filter((d) => d.id !== targetId)].slice(0, 20)

    if (tabs.length <= 1) {
      // If closing the last tab, reset to clean new tab, but save closing tab to drafts
      const freshDoc = createDoc()
      const freshTab: TabItem = {
        id: uid('tab'),
        title: 'Newspaper 1',
        language: 'telugu',
        snapshot: {
          doc: freshDoc,
          assets: {},
          versions: [],
          filePath: null,
          past: [],
          future: [],
          savedDoc: freshDoc
        }
      }
      set({ tabs: [freshTab], activeTabId: freshTab.id, draftTabs: updatedDrafts })
      savePersistedDrafts(updatedDrafts)
      useLanguage.getState().setLanguage('telugu')
      useDocument.getState().load(freshTab.snapshot)
      useDocument.setState({ past: [], future: [], savedDoc: freshDoc })
      useSelection.getState().clear()
      const firstPage = freshDoc.pages[0]?.id
      if (firstPage) {
        useView.getState().set({ activePageId: firstPage, editingId: null })
      }
      return
    }

    const remaining = tabs.filter((t) => t.id !== targetId)
    let nextActiveId = activeTabId
    if (activeTabId === targetId) {
      const closedIdx = tabs.findIndex((t) => t.id === targetId)
      const nextIdx = Math.max(0, closedIdx - 1)
      nextActiveId = remaining[nextIdx]!.id
    }

    set({ tabs: remaining, activeTabId: nextActiveId, draftTabs: updatedDrafts })
    savePersistedDrafts(updatedDrafts)

    if (activeTabId === targetId) {
      const target = remaining.find((t) => t.id === nextActiveId)!
      const targetLang = target.language || 'telugu'
      useLanguage.getState().setLanguage(targetLang)
      useDocument.getState().load(target.snapshot)
      useDocument.setState({
        past: target.snapshot.past || [],
        future: target.snapshot.future || [],
        savedDoc: target.snapshot.savedDoc || target.snapshot.doc
      })
      useSelection.getState().clear()
      const firstPage = target.snapshot.doc.pages[0]?.id
      if (firstPage) {
        useView.getState().set({ activePageId: firstPage, editingId: null })
      }
    }
  },

  restoreDraft: (targetId) => {
    const { tabs, activeTabId, draftTabs } = get()
    const draft = draftTabs.find((d) => d.id === targetId)
    if (!draft) return

    const currentDoc = useDocument.getState()
    const currentLang = useLanguage.getState().currentLanguage

    // 1. Snapshot current active tab before switching
    const updatedTabs = tabs.map((t) =>
      t.id === activeTabId
        ? {
            ...t,
            language: currentLang,
            snapshot: {
              doc: currentDoc.doc,
              assets: currentDoc.assets,
              versions: currentDoc.versions,
              filePath: currentDoc.filePath,
              past: currentDoc.past,
              future: currentDoc.future,
              savedDoc: currentDoc.savedDoc
            }
          }
        : t
    )

    // 2. Remove restored item from draftTabs
    const remainingDrafts = draftTabs.filter((d) => d.id !== targetId)

    // 3. Ensure restored tab has a valid ID that isn't already duplicated
    const tabId = updatedTabs.some((t) => t.id === draft.id) ? uid('tab') : draft.id
    const restoredTab: TabItem = {
      id: tabId,
      title: draft.title,
      language: draft.language || 'telugu',
      snapshot: draft.snapshot
    }

    set({
      tabs: [...updatedTabs, restoredTab],
      activeTabId: restoredTab.id,
      draftTabs: remainingDrafts
    })
    savePersistedDrafts(remainingDrafts)

    // 4. Switch to restored tab
    const restoredLang = restoredTab.language || 'telugu'
    useLanguage.getState().setLanguage(restoredLang)
    useDocument.getState().load(restoredTab.snapshot)
    useDocument.setState({
      past: restoredTab.snapshot.past || [],
      future: restoredTab.snapshot.future || [],
      savedDoc: restoredTab.snapshot.savedDoc || restoredTab.snapshot.doc
    })
    useSelection.getState().clear()
    const firstPage = restoredTab.snapshot.doc.pages[0]?.id
    if (firstPage) {
      useView.getState().set({ activePageId: firstPage, editingId: null })
    }
  },

  deleteDraft: (targetId) => {
    set((s) => {
      const next = s.draftTabs.filter((d) => d.id !== targetId)
      savePersistedDrafts(next)
      return { draftTabs: next }
    })
  },

  clearDrafts: () => {
    savePersistedDrafts([])
    set({ draftTabs: [] })
  },

  renameTab: (id, title) => {
    set((s) => ({
      tabs: s.tabs.map((t) => (t.id === id ? { ...t, title } : t))
    }))
  }
}))
