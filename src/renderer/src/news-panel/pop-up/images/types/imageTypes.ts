export interface ImageUploadProps {
  imageIds: string[]
  onAddImages: (files: FileList | File[] | null) => Promise<void>
  onRemoveImage: (index: number) => void
  loading?: boolean
}
