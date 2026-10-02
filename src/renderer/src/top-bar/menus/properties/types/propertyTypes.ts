import type { Block, Doc } from '@/editor/model/types'

export interface PropertyInspectorProps {
  blocks: Block[]
  doc: Doc
}

export type PropertyTab = 'properties' | 'page' | 'style'
