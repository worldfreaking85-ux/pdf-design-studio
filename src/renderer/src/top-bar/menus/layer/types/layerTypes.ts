export type LayerCommandId =
  | 'layer.add'
  | 'layer.delete'
  | 'layer.up'
  | 'layer.down'
  | 'layer.moveSelection'

export interface LayerActionContext {
  activeLayerId: string | null
  totalLayers: number
}
