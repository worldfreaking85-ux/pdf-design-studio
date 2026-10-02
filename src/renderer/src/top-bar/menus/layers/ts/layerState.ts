import { findPage, patchLayer } from '@/editor/model/docOps'
import { SHAPE_LABELS, TEXT_PRESETS } from '@/editor/model/defaults'
import type { Block, Layer } from '@/editor/model/types'
import type { IconName } from '@/components/ui/Icon'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'

export function objectName(b: Block): string {
  if (b.type === 'text') {
    const snippet = b.text.split('\n')[0]!.slice(0, 28)
    return snippet || TEXT_PRESETS[b.role].label
  }
  return b.type === 'image' ? 'Image' : SHAPE_LABELS[b.shape]
}

export const iconFor = (b: Block): IconName => (b.type === 'text' ? 'text' : b.type === 'image' ? 'image' : 'shape')

export function setLayer(layer: Layer, patch: Partial<Omit<Layer, 'id'>>): void {
  useDocument.getState().commit((d) => patchLayer(d, layer.id, patch))
  if (patch.visible === false) {
    const sel = useSelection.getState()
    const page = findPage(useDocument.getState().doc, sel.pageId)
    const keep = page?.blocks.filter((b) => sel.ids.includes(b.id) && b.layerId !== layer.id).map((b) => b.id) ?? []
    if (sel.pageId && keep.length !== sel.ids.length) sel.select(sel.pageId, keep)
  }
}
