import { create } from 'zustand'
import { createDoc } from '@/editor/model/defaults'
import type { Doc, Version } from '@/editor/model/types'
import { uid } from '@/lib/ids'

const HISTORY_LIMIT = 200
/** Consecutive commits with the same key inside this window become one undo step (sliders, typing, nudges). */
const COALESCE_MS = 1000

export interface Asset {
  url: string
  w: number
  h: number
}

export interface DocumentSnapshot {
  doc: Doc
  /** Images by id. Never removed during a session, so undo can always bring them back. */
  assets: Record<string, Asset>
  versions: Version[]
  filePath: string | null
}

interface DocumentState extends DocumentSnapshot {
  past: Doc[]
  future: Doc[]
  /** The doc as last saved/opened; `doc !== savedDoc` means unsaved changes. */
  savedDoc: Doc

  commit: (recipe: (doc: Doc) => Doc, coalesceKey?: string) => void
  undo: () => boolean
  redo: () => boolean
  addAsset: (asset: Asset) => string
  load: (snapshot: DocumentSnapshot) => void
  /** `doc` is the exact doc that was written, so edits made during an async save stay "unsaved". */
  markSaved: (filePath: string, doc: Doc) => void
  saveVersion: (name: string) => void
  restoreVersion: (id: string) => boolean
}

let lastCommit = { key: '', time: 0 }
const initialDoc = createDoc()

export const useDocument = create<DocumentState>()((set, get) => ({
  doc: initialDoc,
  savedDoc: initialDoc,
  assets: {},
  versions: [],
  filePath: null,
  past: [],
  future: [],

  commit: (recipe, coalesceKey) => {
    const { doc, past } = get()
    const next = recipe(doc)
    if (next === doc) return
    const now = performance.now()
    const coalesce = coalesceKey !== undefined && coalesceKey === lastCommit.key && now - lastCommit.time < COALESCE_MS
    lastCommit = { key: coalesceKey ?? '', time: now }
    set({ doc: next, future: [], past: coalesce ? past : [...past.slice(1 - HISTORY_LIMIT), doc] })
  },

  undo: () => {
    const { past, doc, future } = get()
    const prev = past[past.length - 1]
    if (!prev) return false
    lastCommit = { key: '', time: 0 }
    set({ doc: prev, past: past.slice(0, -1), future: [doc, ...future] })
    return true
  },

  redo: () => {
    const { past, doc, future } = get()
    const [next, ...rest] = future
    if (!next) return false
    lastCommit = { key: '', time: 0 }
    set({ doc: next, past: [...past, doc], future: rest })
    return true
  },

  addAsset: (asset) => {
    const existing = Object.entries(get().assets).find(([, a]) => a.url === asset.url)
    if (existing) return existing[0]
    const id = uid('a')
    set((s) => ({ assets: { ...s.assets, [id]: asset } }))
    return id
  },

  load: (snapshot) => {
    lastCommit = { key: '', time: 0 }
    set({ ...snapshot, savedDoc: snapshot.doc, past: [], future: [] })
  },

  markSaved: (filePath, doc) => set({ filePath, savedDoc: doc }),

  saveVersion: (name) =>
    set((s) => ({ versions: [{ id: uid('v'), name, time: Date.now(), doc: s.doc }, ...s.versions] })),

  restoreVersion: (id) => {
    const version = get().versions.find((v) => v.id === id)
    if (!version) return false
    get().commit(() => version.doc)
    return true
  }
}))

export const isDirty = (): boolean => {
  const s = useDocument.getState()
  return s.doc !== s.savedDoc
}
