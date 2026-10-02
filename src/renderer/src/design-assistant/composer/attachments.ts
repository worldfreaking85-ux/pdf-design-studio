import type { Attachment } from '@/ai/types'
import { uid } from '@/lib/ids'
import { readImageFile } from '@/lib/images'
import { useDocument } from '@/store/documentStore'

export const MAX_ATTACHMENTS = 10
const MAX_TEXT_BYTES = 200 * 1024
export const ATTACH_ACCEPT = 'image/*,.txt,.md,text/plain,text/markdown'

const isText = (f: File): boolean => f.type.startsWith('text/') || /\.(txt|md)$/i.test(f.name)

async function readOne(file: File): Promise<Attachment | null> {
  if (file.type.startsWith('image/')) {
    const asset = await readImageFile(file)
    return asset ? { id: uid('f'), name: file.name, kind: 'image', assetId: useDocument.getState().addAsset(asset) } : null
  }
  if (isText(file) && file.size <= MAX_TEXT_BYTES) {
    return { id: uid('f'), name: file.name, kind: 'text', text: await file.text() }
  }
  return null
}

/** Reads up to `room` files; unsupported or too-large files are counted as skipped. */
export async function readAttachments(files: File[], room: number): Promise<{ added: Attachment[]; skipped: number }> {
  const results = await Promise.all(files.slice(0, Math.max(0, room)).map(readOne))
  const added = results.filter((a): a is Attachment => a !== null)
  return { added, skipped: files.length - added.length }
}
