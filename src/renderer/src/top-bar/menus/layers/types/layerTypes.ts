import type { Block, Layer } from '@/editor/model/types'

export interface LayerItemRowProps {
  layer: Layer
  active: boolean
  objects: Block[]
}
