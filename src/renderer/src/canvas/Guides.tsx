import { memo } from 'react'
import type { PageSetup } from '@/editor/model/types'
import type { GuideSettings } from '@/store/viewStore'

/** Margin, column and grid guides. Never printed. */
export const Guides = memo(function Guides({ setup, guides }: { setup: PageSetup; guides: GuideSettings }) {
  const { width, margins: m, columns, gutter } = setup
  const colW = (width - m.left - m.right - gutter * (columns - 1)) / columns

  return (
    <div className="guides" aria-hidden="true">
      {guides.grid && <div className="grid-guide" style={{ backgroundSize: `${guides.gridSize}px ${guides.gridSize}px` }} />}
      {guides.columns &&
        Array.from({ length: columns }, (_, i) => (
          <div
            key={i}
            className="col-guide"
            style={{ left: m.left + i * (colW + gutter), width: colW, top: m.top, bottom: m.bottom }}
          />
        ))}
      {guides.margins && <div className="margin-guide" style={{ left: m.left, top: m.top, right: m.right, bottom: m.bottom }} />}
    </div>
  )
})
