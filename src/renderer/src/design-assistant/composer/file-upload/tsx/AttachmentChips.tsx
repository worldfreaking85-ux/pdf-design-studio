import type { Attachment } from '@/ai/types'
import { Icon } from '@/components/ui/Icon'

export interface AttachmentChipsProps {
  files: Attachment[]
  onRemove: (id: string) => void
}

export function AttachmentChips({ files, onRemove }: AttachmentChipsProps) {
  if (files.length === 0) return null

  return (
    <ul className="cmp-chips" aria-label="Attached files">
      {files.map((f) => (
        <li key={f.id} className="cmp-chip">
          <Icon name={f.kind === 'image' ? 'image' : 'file'} />
          <span title={f.name}>{f.name}</span>
          <button
            type="button"
            aria-label={`Remove ${f.name}`}
            onClick={() => onRemove(f.id)}
          >
            <Icon name="close" />
          </button>
        </li>
      ))}
    </ul>
  )
}
