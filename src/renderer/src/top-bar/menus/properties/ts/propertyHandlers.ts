import { SHAPE_LABELS, TEXT_PRESETS } from '@/editor/model/defaults'
import type { Block } from '@/editor/model/types'

export const blockLabel = (b: Block): string =>
  b.type === 'text' ? TEXT_PRESETS[b.role].label : b.type === 'image' ? 'Image' : SHAPE_LABELS[b.shape]
