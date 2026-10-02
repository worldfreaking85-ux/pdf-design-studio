export interface FileExportOptions {
  width: number
  height: number
  suggestedName?: string
}

export interface FileSaveOptions {
  path: string | null
  content: string
  suggestedName: string
}

export type FileCommandId =
  | 'file.new'
  | 'file.open'
  | 'file.save'
  | 'file.saveAs'
  | 'file.versions'
  | 'file.print'
  | 'file.exportPdf'
