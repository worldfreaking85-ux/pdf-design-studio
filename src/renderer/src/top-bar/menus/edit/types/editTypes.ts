export type EditCommandId =
  | 'edit.undo'
  | 'edit.redo'
  | 'edit.duplicate'
  | 'edit.delete'
  | 'edit.selectAll'
  | 'edit.deselect'
  | 'file.versions'

export interface HistoryStatus {
  canUndo: boolean
  canRedo: boolean
}
