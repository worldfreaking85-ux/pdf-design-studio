import { CommandButton } from '@/components/ui/CommandButton'
import { runCommand } from '@/editor/commands'
import { ZOOM_PRESETS } from '@/editor/viewport'
import { useView } from '@/store/viewStore'

function ZoomPercentageDropdown() {
  const zoom = useView((s) => s.zoom)
  const pct = Math.round(zoom * 100)
  return (
    <select
      className="sel zoom-sel"
      aria-label="Zoom"
      title="Zoom (Ctrl + wheel)"
      value="current"
      onChange={(e) => {
        const v = e.target.value
        if (v === 'page') runCommand('view.fitPage')
        else if (v === 'width') runCommand('view.fitWidth')
        else useView.getState().set({ zoom: Number(v) })
      }}
    >
      <option value="current" hidden>
        {pct}%
      </option>
      {ZOOM_PRESETS.map((z) => (
        <option key={z} value={z}>
          {Math.round(z * 100)}%
        </option>
      ))}
      <option value="page">Fit page</option>
      <option value="width">Fit width</option>
    </select>
  )
}

/**
 * Zoom Tools:
 * - Zoom Out (Minus -)
 * - Zoom Percentage (54% ∨)
 * - Zoom In (Plus +)
 */
export function ZoomTools() {
  return (
    <>
      <CommandButton id="view.zoomOut" />
      <ZoomPercentageDropdown />
      <CommandButton id="view.zoomIn" />
    </>
  )
}
