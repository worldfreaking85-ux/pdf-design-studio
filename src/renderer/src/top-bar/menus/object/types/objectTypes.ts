import type { Rect } from '@/editor/model/types'

export type ObjectZOrder = 'front' | 'forward' | 'backward' | 'back'
export type ArrangeAlignMode = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom'
export type ArrangeAxis = 'x' | 'y'

export interface AlignmentUnit {
  ids: string[]
  r: Rect
}
