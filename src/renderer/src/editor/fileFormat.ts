import type { Doc, Version } from '@/editor/model/types'
import type { Asset, DocumentSnapshot } from '@/store/documentStore'

const APP = 'newsdesk'
const FORMAT_VERSION = 1

interface EditionFile {
  app: typeof APP
  formatVersion: number
  doc: Doc
  versions: Version[]
  assets: Record<string, Asset>
}

function collectAssetIds(doc: Doc, into: Set<string>): void {
  for (const page of doc.pages) for (const b of page.blocks) if (b.type === 'image' && b.assetId) into.add(b.assetId)
  for (const n of [...doc.news, ...doc.designedNews]) for (const id of n.images) into.add(id)
}

/** Fills in fields added after format version 1 was released. */
const upgrade = (doc: Doc): Doc => ({ ...doc, designedNews: Array.isArray(doc.designedNews) ? doc.designedNews : [] })

/** Serialises the edition, keeping only images that are still used by the doc or a saved version. */
export function serialize(s: Pick<DocumentSnapshot, 'doc' | 'versions' | 'assets'>): string {
  const used = new Set<string>()
  collectAssetIds(s.doc, used)
  for (const v of s.versions) collectAssetIds(v.doc, used)
  const assets: Record<string, Asset> = {}
  for (const id of used) {
    const a = s.assets[id]
    if (a) assets[id] = a
  }
  const file: EditionFile = { app: APP, formatVersion: FORMAT_VERSION, doc: s.doc, versions: s.versions, assets }
  return JSON.stringify(file)
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

function isDoc(v: unknown): v is Doc {
  return (
    isObj(v) &&
    isObj(v['setup']) &&
    Array.isArray(v['pages']) &&
    v['pages'].length > 0 &&
    Array.isArray(v['layers']) &&
    v['layers'].length > 0 &&
    Array.isArray(v['news'])
  )
}

export function deserialize(text: string): Omit<DocumentSnapshot, 'filePath'> {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('This file is damaged or is not a NewsDesk edition.')
  }
  if (!isObj(data) || data['app'] !== APP) throw new Error('This file is not a NewsDesk edition.')
  if (typeof data['formatVersion'] !== 'number' || data['formatVersion'] > FORMAT_VERSION) {
    throw new Error('This edition was saved by a newer NewsDesk. Please update the app.')
  }
  if (!isDoc(data['doc'])) throw new Error('This edition file is incomplete.')
  const versions = Array.isArray(data['versions'])
    ? (data['versions'] as unknown[]).filter((v): v is Version => isObj(v) && isDoc(v['doc'])).map((v) => ({ ...v, doc: upgrade(v.doc) }))
    : []
  const assets = isObj(data['assets']) ? (data['assets'] as Record<string, Asset>) : {}
  return { doc: upgrade(data['doc']), versions, assets }
}
