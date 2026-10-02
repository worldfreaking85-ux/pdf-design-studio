import type { ShapeKind, TextRole } from '@/editor/model/types'

export type InsertTextCommandId = `insert.${TextRole}`
export type InsertShapeCommandId = `insert.${ShapeKind}`
export type InsertCommandId = InsertTextCommandId | InsertShapeCommandId | 'insert.image'

export interface InsertItemDefinition {
  id: string
  label: string
  icon: string
  shortcut?: string
}
