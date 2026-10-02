import '../css/layers.css'

import { memo, useState } from 'react'
import { CommandButton } from '@/components/ui/CommandButton'
import { Icon } from '@/components/ui/Icon'
import { selectBlocks } from '@/editor/actions'
import type { Block, Layer } from '@/editor/model/types'
import { activeLayerId, activePageId } from '@/editor/state'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useView } from '@/store/viewStore'
import { iconFor, objectName, setLayer } from '../ts/layerState'

const LayerRow = memo(function LayerRow({ layer, active, objects }: { layer: Layer; active: boolean; objects: Block[] }) {
  const [renaming, setRenaming] = useState(false)
  const selectedIds = useSelection((s) => s.ids)
  const pageId = activePageId()

  return (
    <li className={`layer${active ? ' on' : ''}`}>
      <div className="layer-row" onClick={() => useView.getState().set({ activeLayerId: layer.id })}>
        <button
          className="ib"
          title={layer.visible ? 'Hide layer' : 'Show layer'}
          aria-label={layer.visible ? 'Hide layer' : 'Show layer'}
          onClick={(e) => {
            e.stopPropagation()
            setLayer(layer, { visible: !layer.visible })
          }}
        >
          <Icon name={layer.visible ? 'eye' : 'eyeOff'} />
        </button>
        <button
          className={`ib${layer.locked ? ' on' : ''}`}
          title={layer.locked ? 'Unlock layer' : 'Lock layer'}
          aria-label={layer.locked ? 'Unlock layer' : 'Lock layer'}
          onClick={(e) => {
            e.stopPropagation()
            setLayer(layer, { locked: !layer.locked })
          }}
        >
          <Icon name={layer.locked ? 'lock' : 'unlock'} />
        </button>
        {renaming ? (
          <input
            className="layer-name-input"
            defaultValue={layer.name}
            autoFocus
            onClick={(e) => e.stopPropagation()}
            onBlur={(e) => {
              const name = e.currentTarget.value.trim()
              if (name && name !== layer.name) setLayer(layer, { name })
              setRenaming(false)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur()
              if (e.key === 'Escape') {
                e.currentTarget.value = layer.name
                e.currentTarget.blur()
              }
            }}
          />
        ) : (
          <span className="layer-name" title="Double-click to rename" onDoubleClick={() => setRenaming(true)}>
            {layer.name}
          </span>
        )}
        <span className="layer-count">{objects.length}</span>
      </div>
      {objects.length > 0 && layer.visible && (
        <ul className="layer-objects">
          {objects.map((b) => (
            <li key={b.id}>
              <button
                className={`layer-obj${selectedIds.includes(b.id) ? ' on' : ''}`}
                onClick={(e) => selectBlocks(pageId, [b.id], e.shiftKey || e.ctrlKey || e.metaKey)}
              >
                <Icon name={iconFor(b)} size={14} />
                <span>{objectName(b)}</span>
                {b.locked && <Icon name="lock" size={12} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  )
})

export function LayersPanel() {
  const layers = useDocument((s) => s.doc.layers)
  const pages = useDocument((s) => s.doc.pages)
  useView((s) => s.activeLayerId)
  useView((s) => s.activePageId)
  const active = activeLayerId()
  const pageId = activePageId()
  const blocks = pages.find((p) => p.id === pageId)?.blocks ?? []
  const pageN = pages.findIndex((p) => p.id === pageId) + 1

  return (
    <div className="inspector">
      <div className="layers-hint">Objects on page {pageN}, top first</div>
      <ul className="layer-list">
        {[...layers].reverse().map((l) => (
          <LayerRow
            key={l.id}
            layer={l}
            active={l.id === active}
            objects={blocks.filter((b) => b.layerId === l.id).reverse()}
          />
        ))}
      </ul>
      <div className="insp-foot">
        <CommandButton id="layer.add" />
        <CommandButton id="layer.up" />
        <CommandButton id="layer.down" />
        <CommandButton id="layer.moveSelection" />
        <CommandButton id="layer.delete" />
      </div>
    </div>
  )
}
