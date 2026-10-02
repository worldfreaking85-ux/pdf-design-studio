import { setBlockProps } from '@/editor/actions'
import { addLayer, deleteLayer, moveLayer } from '@/editor/model/docOps'
import { activeLayerId } from '@/editor/state'
import { useDocument } from '@/store/documentStore'
import { toast } from '@/store/uiStore'
import { useView } from '@/store/viewStore'
import { hasEditable } from '@/editor/commands/helpers'
import { defineCommands } from '@/editor/commands/registry'

const doc = () => useDocument.getState().doc
const layerIndex = () => doc().layers.findIndex((l) => l.id === activeLayerId())

export function registerLayerCommands(): void {
  defineCommands([
    {
      id: 'layer.add',
      label: 'Add layer',
      icon: 'layerAdd',
      run: () => {
        const res = addLayer(doc())
        useDocument.getState().commit(() => res.doc)
        useView.getState().set({ activeLayerId: res.layer.id, panel: 'layers' })
      }
    },
    {
      id: 'layer.delete',
      label: 'Delete layer',
      icon: 'trash',
      enabled: () => doc().layers.length > 1,
      run: () => {
        const id = activeLayerId()
        useDocument.getState().commit((d) => deleteLayer(d, id))
        useView.getState().set({ activeLayerId: null })
        toast('Layer deleted — its objects moved to the next layer')
      }
    },
    {
      id: 'layer.up',
      label: 'Move layer up',
      icon: 'arrowUp',
      enabled: () => layerIndex() < doc().layers.length - 1,
      run: () => useDocument.getState().commit((d) => moveLayer(d, activeLayerId(), 1))
    },
    {
      id: 'layer.down',
      label: 'Move layer down',
      icon: 'arrowDown',
      enabled: () => layerIndex() > 0,
      run: () => useDocument.getState().commit((d) => moveLayer(d, activeLayerId(), -1))
    },
    {
      id: 'layer.moveSelection',
      label: 'Move selection to active layer',
      icon: 'layers',
      enabled: hasEditable,
      run: () => setBlockProps({ layerId: activeLayerId() })
    }
  ])
}

// Auto-register on import
registerLayerCommands()
