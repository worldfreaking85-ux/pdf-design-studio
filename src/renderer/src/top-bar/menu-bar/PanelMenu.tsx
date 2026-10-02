import type { ComponentType } from 'react'
import { LayersPanel, PropertiesPanel } from '../menus'
import { Icon } from '@/components/ui/Icon'
import { useView, type PanelId } from '@/store/viewStore'

const PANELS: Record<PanelId, { label: string; Body: ComponentType }> = {
  properties: { label: 'Properties', Body: PropertiesPanel },
  layers: { label: 'Layers', Body: LayersPanel }
}

const close = (): void => useView.getState().set({ panel: null })

/**
 * Menu-bar entry that opens a docked panel. Unlike menus it stays open while
 * you work on the canvas; it closes from its button or the × in its header.
 */
export function PanelMenu({ id }: { id: PanelId }) {
  const open = useView((s) => s.panel === id)
  const { label, Body } = PANELS[id]

  return (
    <div className="dd">
      <button
        type="button"
        className={`menubar-btn${open ? ' on' : ''}`}
        aria-expanded={open}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => useView.getState().set({ panel: open ? null : id })}
      >
        {label}
      </button>
      {open && (
        <section className="panel-pop" aria-label={label}>
          <header className="panel-pop-head">
            <b>{label}</b>
            <button className="ib" aria-label={`Close ${label}`} title="Close" onClick={close}>
              <Icon name="close" size={16} />
            </button>
          </header>
          <div className="panel-pop-body">
            <Body />
          </div>
        </section>
      )}
    </div>
  )
}
