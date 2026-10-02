import type { Asset } from '@/store/documentStore'

/**
 * Reads an image as a data URL (so it can be saved inside the edition file)
 * and decodes it once to learn its pixel size.
 */
export async function readImageFile(file: File): Promise<Asset | null> {
  if (!file.type.startsWith('image/')) return null
  const url = await new Promise<string | null>((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null)
    reader.onerror = () => resolve(null)
    reader.readAsDataURL(file)
  })
  if (!url) return null
  const img = new Image()
  img.src = url
  try {
    await img.decode()
  } catch {
    return null
  }
  return { url, w: img.naturalWidth, h: img.naturalHeight }
}

export async function readImageFiles(files: FileList | File[] | null): Promise<Asset[]> {
  if (!files) return []
  const results = await Promise.all(Array.from(files).map(readImageFile))
  return results.filter((a): a is Asset => a !== null)
}
