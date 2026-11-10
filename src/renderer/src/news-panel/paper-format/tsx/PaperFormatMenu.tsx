import '../css/paperFormat.css'
import { useState } from 'react'
import { Dropdown } from '@/components/ui/Dropdown'
import { Icon } from '@/components/ui/Icon'
import { convertToFormat, currentFormat, formatSize, PAPER_FORMATS, type PaperFormatId } from '@/editor/paperFormat'
import { useDocument } from '@/store/documentStore'
import { toast } from '@/store/uiStore'

/**
 * Newspaper button in NewsPanel:
 * Switch the edition between Main Paper and District Paper.
 */
export function PaperFormatMenu() {
  const [open, setOpen] = useState(false)
  const current = useDocument((s) => currentFormat(s.doc.setup))

  const pick = (id: PaperFormatId): void => {
    setOpen(false)
    if (!convertToFormat(id)) return
    toast(`Converted to ${PAPER_FORMATS[id].label} (${formatSize(id)}) · Ctrl+Z to undo`)
  }

  return (
    <Dropdown
      open={open}
      onClose={() => setOpen(false)}
      className="paper-dd"
      trigger={
        <button
          className={`paper-btn${open ? ' on' : ''}`}
          aria-label="Paper size"
          title={`Paper size: ${current ? PAPER_FORMATS[current].label : 'Main or District'}`}
          aria-haspopup="menu"
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
        >
          <Icon name="newspaper" />
        </button>
      }
    >
      <div className="paper-menu" role="menu" aria-label="Paper size">
        {(Object.keys(PAPER_FORMATS) as PaperFormatId[]).map((id) => (
          <button
            key={id}
            role="menuitemradio"
            aria-checked={id === current}
            className="paper-opt"
            data-format={id}
            onClick={() => pick(id)}
          >
            <span className={`paper-shape ${id}`} aria-hidden="true" />
            <span>
              <b>{PAPER_FORMATS[id].label}</b>
              <small>{formatSize(id)}</small>
            </span>
            {id === current && <Icon name="check" />}
          </button>
        ))}
        <p className="paper-note">Everything on the pages is re-fitted to the new size.</p>
      </div>
    </Dropdown>
  )
}
