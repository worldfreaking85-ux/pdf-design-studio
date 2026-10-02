import { readImageFiles } from '@/lib/images'
import { useDocument } from '@/store/documentStore'
import { toast } from '@/store/uiStore'

export async function processUploadedImages(files: FileList | File[] | null): Promise<string[]> {
  if (!files || files.length === 0) return []
  const loaded = await readImageFiles(files)
  if (loaded.length === 0) {
    toast('No supported images selected')
    return []
  }
  const { addAsset } = useDocument.getState()
  return loaded.map(addAsset)
}
