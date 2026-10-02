export type PageCommandId =
  | 'page.add'
  | 'page.duplicate'
  | 'page.delete'
  | 'page.moveUp'
  | 'page.moveDown'
  | 'page.setup'
  | 'page.orientation'
  | 'page.numbers'
  | 'page.footer'

export interface PageInfo {
  id: string
  index: number
  total: number
}
