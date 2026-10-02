import type { TextAlign, VerticalAlign } from '@/editor/model/types'

export type TextBoolKey = 'bold' | 'italic' | 'underline' | 'strike' | 'dropCap'

export interface TextFormatState {
  bold: boolean
  italic: boolean
  underline: boolean
  strike: boolean
  dropCap: boolean
  align: TextAlign
  valign: VerticalAlign
  fontSize: number
  lineHeight: number
}
