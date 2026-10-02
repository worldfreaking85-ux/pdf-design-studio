import '../css/imagesUpload.css'
import { useRef, useState, type ChangeEvent, type DragEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useDocument } from '@/store/documentStore'
import type { ImageUploadProps } from '../types/imageTypes'

export function ImagesUploadZone({ imageIds, onAddImages, onRemoveImage, loading }: ImageUploadProps) {
  const assets = useDocument((s) => s.assets)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isDragOver, setIsDragOver] = useState(false)

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    e.target.value = ''
    void onAddImages(files)
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => {
    setIsDragOver(false)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      void onAddImages(e.dataTransfer.files)
    }
  }

  return (
    <div className="images-upload-container">
      <div className="images-upload-header">
        <label className="images-upload-label">
          News Images <small className="images-upload-hint">(Optional)</small>
        </label>
        <span className="images-upload-hint">{imageIds.length} uploaded</span>
      </div>

      <div
        className={`images-upload-grid${isDragOver ? ' image-drag-active' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {imageIds.map((id, index) => {
          const asset = assets[id]
          return (
            <div className="image-preview-tile" key={`${index}-${id}`}>
              <img src={asset?.url} alt={`News image ${index + 1}`} decoding="async" />
              <button
                type="button"
                className="image-remove-btn"
                aria-label="Remove image"
                title="Remove image"
                onClick={() => onRemoveImage(index)}
              >
                ×
              </button>
            </div>
          )
        })}

        <button
          type="button"
          className="image-add-tile"
          aria-label="Add image"
          title="Click to browse or drag & drop images here"
          disabled={loading}
          onClick={() => fileInputRef.current?.click()}
        >
          <Icon name="plus" />
          <span>{loading ? 'Loading…' : '+ Add Photo'}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={handleFileChange}
        />
      </div>

      <div className="images-upload-footer">
        {loading
          ? 'Loading images…'
          : 'Tip: You can drag images directly here or paste from clipboard (Ctrl+V).'}
      </div>
    </div>
  )
}
