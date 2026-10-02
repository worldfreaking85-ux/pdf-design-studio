import '../css/fileUpload.css'
import { useRef, type ChangeEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { ATTACH_ACCEPT } from '../../attachments'

export interface FileUploadButtonProps {
  onPick: (e: ChangeEvent<HTMLInputElement>) => Promise<void>
}

/**
 * File Upload (Paperclip 📎) Button:
 * Allows attaching images or text files for the AI vision and layout engine.
 */
export function FileUploadButton({ onPick }: FileUploadButtonProps) {
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <button
        type="button"
        className="cmp-ib file-upload-btn"
        aria-label="Attach files"
        title="Attach images or text files"
        onClick={() => fileRef.current?.click()}
      >
        <Icon name="paperclip" />
      </button>
      <input
        ref={fileRef}
        type="file"
        accept={ATTACH_ACCEPT}
        multiple
        hidden
        onChange={(e) => void onPick(e)}
      />
    </>
  )
}
