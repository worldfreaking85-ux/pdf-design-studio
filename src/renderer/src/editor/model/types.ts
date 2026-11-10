export type PagePresetId = 'broadsheet' | 'berliner' | 'tabloid' | 'a3' | 'a4' | 'custom'
export type Orientation = 'portrait' | 'landscape'

export interface Margins {
  top: number
  right: number
  bottom: number
  left: number
}

/** All lengths are CSS px at 96 dpi (1 mm ≈ 3.78 px). */
export interface PageSetup {
  preset: PagePresetId
  orientation: Orientation
  width: number
  height: number
  margins: Margins
  columns: number
  gutter: number
  showPageNumbers: boolean
  /** Rule and centred line at the foot of every page (older files: absent = shown). */
  showFooter?: boolean
  /** Text in that line, e.g. the paper's name; the page number follows it. */
  footerText?: string
}

export interface Layer {
  id: string
  name: string
  visible: boolean
  locked: boolean
}

export type TextRole = 'textbox' | 'headline' | 'subtitle' | 'body' | 'caption' | 'section' | 'quote'
export type TextAlign = 'left' | 'center' | 'right' | 'justify'
export type VerticalAlign = 'top' | 'middle' | 'bottom'
export type ImageFit = 'cover' | 'contain' | 'fill'
export type ShapeKind = 'rect' | 'rounded' | 'ellipse' | 'polygon' | 'line' | 'arrow' | 'divider'

export interface TextStyle {
  fontFamily: string
  fontSize: number
  bold: boolean
  italic: boolean
  underline: boolean
  strike: boolean
  color: string
  highlight: string | null
  /** Colour of the bullet mark (■ ● ▶) that starts a paragraph; the text keeps `color`. */
  bulletColor?: string | null
  fill: string | null
  align: TextAlign
  valign: VerticalAlign
  lineHeight: number
  letterSpacing: number
  wordSpacing: number
  paragraphSpacing: number
  indent: number
  dropCap: boolean
  columns: number
  columnGap: number
  padding: number
  /** Characters at the start of the first paragraph printed bold and a little larger: the story's small title, run in before its text. */
  runIn?: number
}

/**
 * `eyebrow` = small lead-in line above the headline, `deck` = one-line fact under it,
 * `highlights` = bullet points, `jump` = "continued on / from page N" line.
 */
export type StoryRole =
  | 'panel'
  | 'kicker'
  | 'accent'
  | 'tag'
  | 'eyebrow'
  | 'headline'
  | 'deck'
  | 'highlights'
  | 'dateline'
  | 'image'
  | 'caption'
  | 'body'
  | 'jump'

/** Set on blocks placed by the AI designer; links them back to their news item. */
export interface StoryRef {
  newsId: string
  role: StoryRole
  lead: boolean
  /** A NewsCategory id (kept as string so the model doesn't depend on the AI module). */
  category: string
}

interface BlockBase {
  id: string
  x: number
  y: number
  w: number
  /** For auto-height text this is only the last known height; the DOM is the source of truth. */
  h: number
  rotation: number
  opacity: number
  locked: boolean
  layerId: string
  groupId: string | null
  story?: StoryRef
}

export interface TextBlock extends BlockBase {
  type: 'text'
  role: TextRole
  text: string
  autoHeight: boolean
  style: TextStyle
}

export interface ImageBlock extends BlockBase {
  type: 'image'
  assetId: string | null
  naturalW: number
  naturalH: number
  fit: ImageFit
  zoom: number
  /** Image offset inside its frame, in % of the frame size. */
  panX: number
  panY: number
  /** Point of the photo (fractions of its width and height) a cropping frame keeps centred: faces, else the main subject. */
  focusX?: number
  focusY?: number
  borderColor: string
  borderWidth: number
  /** Outline of the frame; absent = rectangle. A circle is drawn in a square frame. */
  shape?: ImageShape
}

export type ImageShape = 'rectangle' | 'rounded' | 'circle' | 'oval' | 'arch' | 'pill' | 'hexagon'

export interface ShapeBlock extends BlockBase {
  type: 'shape'
  shape: ShapeKind
  fill: string | null
  stroke: string | null
  strokeWidth: number
  radius: number
  sides: number
}

export type Block = TextBlock | ImageBlock | ShapeBlock
export type BlockType = Block['type']

export interface Page {
  id: string
  blocks: Block[]
}

export interface NewsItem {
  id: string
  n: number
  text: string
  /** Asset ids. */
  images: string[]
  /** Optional custom title / headline provided by user. */
  headline?: string
  /** Optional custom subtitle / deck provided by user. */
  deck?: string
}

/** Everything that is undoable and saved to the edition file. */
export interface Doc {
  setup: PageSetup
  pages: Page[]
  layers: Layer[]
  /** News waiting to be designed (the numbered list in the news panel). */
  news: NewsItem[]
  /** Number of the last news added to the current batch; 0 = next news is News 1. */
  newsSeq: number
  /** News already designed onto the pages, kept so designed stories still know their number and text. */
  designedNews: NewsItem[]
}

export interface Version {
  id: string
  name: string
  time: number
  doc: Doc
}

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}
