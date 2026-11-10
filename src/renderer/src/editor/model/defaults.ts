import { fontValue } from '@/editor/fonts'
import { uid } from '@/lib/ids'
import type {
  Block,
  Doc,
  ImageBlock,
  ImageFit,
  Layer,
  Page,
  PagePresetId,
  PageSetup,
  ShapeBlock,
  ShapeKind,
  TextBlock,
  TextRole,
  TextStyle
} from './types'

const mm = (v: number): number => Math.round((v * 96) / 25.4)

export const PAGE_PRESETS: Record<Exclude<PagePresetId, 'custom'>, { label: string; w: number; h: number }> = {
  broadsheet: { label: 'Broadsheet (330 × 520 mm)', w: mm(330), h: mm(520) },
  berliner: { label: 'Berliner (315 × 470 mm)', w: mm(315), h: mm(470) },
  tabloid: { label: 'Tabloid (280 × 430 mm)', w: mm(280), h: mm(430) },
  a3: { label: 'A3 (297 × 420 mm)', w: mm(297), h: mm(420) },
  a4: { label: 'A4 (210 × 297 mm)', w: mm(210), h: mm(297) }
}

export const MIN_BLOCK = 8
export const MAX_COLUMNS = 12

export function defaultSetup(): PageSetup {
  const { w, h } = PAGE_PRESETS.broadsheet
  return {
    preset: 'broadsheet',
    orientation: 'portrait',
    width: w,
    height: h,
    margins: { top: mm(12), right: mm(10), bottom: mm(12), left: mm(10) },
    columns: 6,
    gutter: mm(4),
    showPageNumbers: true,
    showFooter: true,
    footerText: ''
  }
}

export const newLayer = (name: string): Layer => ({ id: uid('l'), name, visible: true, locked: false })
export const newPage = (): Page => ({ id: uid('p'), blocks: [] })

export function createDoc(): Doc {
  return {
    setup: defaultSetup(),
    pages: [newPage()],
    layers: [newLayer('Layer 1')],
    news: [],
    newsSeq: 0,
    designedNews: []
  }
}

/** Width of `n` page columns including the gutters between them. */
export function columnSpan(setup: PageSetup, n: number): number {
  const { width, margins, columns, gutter } = setup
  const colW = (width - margins.left - margins.right - gutter * (columns - 1)) / columns
  const span = Math.min(n, columns)
  return Math.round(colW * span + gutter * (span - 1))
}

const BASE_TEXT: TextStyle = {
  fontFamily: fontValue('Noto Sans Telugu'),
  fontSize: 14,
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  color: '#1a2233',
  highlight: null,
  fill: null,
  align: 'left',
  valign: 'top',
  lineHeight: 1.5,
  letterSpacing: 0,
  wordSpacing: 0,
  paragraphSpacing: 0,
  indent: 0,
  dropCap: false,
  columns: 1,
  columnGap: 16,
  padding: 4
}

export const TEXT_PRESETS: Record<TextRole, { label: string; text: string; span: number; style: Partial<TextStyle> }> = {
  textbox: { label: 'Text box', text: 'Type here — Double-click to edit', span: 2, style: {} },
  headline: {
    label: 'Title / Headline',
    text: 'Main Headline Goes Here',
    span: 4,
    style: { fontFamily: fontValue('Ramabhadra'), fontSize: 56, lineHeight: 1.15, align: 'center' }
  },
  subtitle: {
    label: 'Subtitle',
    text: 'Subtitle text goes here',
    span: 4,
    style: { fontFamily: fontValue('Mandali'), fontSize: 26, lineHeight: 1.3, color: '#344054' }
  },
  body: {
    label: 'Paragraph',
    text: 'Story text goes here. Double-click to edit.',
    span: 2,
    style: { fontFamily: fontValue('Noto Serif Telugu'), fontSize: 14, lineHeight: 1.6, align: 'justify', indent: 16, paragraphSpacing: 4 }
  },
  caption: {
    label: 'Caption',
    text: 'Photo caption goes here',
    span: 2,
    style: { fontSize: 12, lineHeight: 1.4, color: '#475467' }
  },
  section: {
    label: 'Section heading',
    text: 'National',
    span: 2,
    style: { fontFamily: fontValue('NTR'), fontSize: 22, color: '#3a4250', letterSpacing: 0.5, lineHeight: 1.2 }
  },
  quote: {
    label: 'Quote',
    text: '“Important quote goes here”',
    span: 2,
    style: { fontFamily: fontValue('Suranna'), fontSize: 26, lineHeight: 1.35, align: 'center', color: '#0e7c86' }
  }
}

interface Placement {
  x: number
  y: number
  layerId: string
}

const base = (p: Placement, w: number, h: number) => ({
  id: uid('b'),
  x: Math.round(p.x),
  y: Math.round(p.y),
  w: Math.round(w),
  h: Math.round(h),
  rotation: 0,
  opacity: 1,
  locked: false,
  layerId: p.layerId,
  groupId: null
})

export function makeText(role: TextRole, setup: PageSetup, p: Placement, text?: string): TextBlock {
  const preset = TEXT_PRESETS[role]
  const style = { ...BASE_TEXT, ...preset.style }
  return {
    ...base(p, columnSpan(setup, preset.span), style.fontSize * style.lineHeight + style.padding * 2),
    type: 'text',
    role,
    text: text ?? preset.text,
    autoHeight: true,
    style
  }
}

export function makeImage(setup: PageSetup, p: Placement, assetId: string, naturalW: number, naturalH: number, fit: ImageFit = 'contain'): ImageBlock {
  const w = Math.min(columnSpan(setup, 2), naturalW || 300)
  const h = naturalW && naturalH ? (w * naturalH) / naturalW : w * 0.66
  return {
    ...base(p, w, h),
    type: 'image',
    assetId,
    naturalW,
    naturalH,
    fit,
    zoom: 1,
    panX: 0,
    panY: 0,
    borderColor: '#1a2233',
    borderWidth: 0
  }
}

export const SHAPE_LABELS: Record<ShapeKind, string> = {
  rect: 'Rectangle',
  rounded: 'Rounded rectangle',
  ellipse: 'Circle / Ellipse',
  polygon: 'Polygon',
  line: 'Line',
  arrow: 'Arrow',
  divider: 'Divider'
}

export function makeShape(shape: ShapeKind, setup: PageSetup, p: Placement): ShapeBlock {
  const isLine = shape === 'line' || shape === 'arrow' || shape === 'divider'
  const w = shape === 'divider' ? columnSpan(setup, setup.columns) : isLine ? 300 : shape === 'ellipse' ? 200 : 240
  const h = isLine ? 16 : shape === 'ellipse' ? 200 : 160
  return {
    ...base(p, w, h),
    type: 'shape',
    shape,
    fill: isLine ? null : '#d9eef0',
    stroke: isLine ? '#1a2233' : null,
    strokeWidth: isLine ? 2 : 1,
    radius: shape === 'rounded' ? 20 : 0,
    sides: 6
  }
}

/** Deep-enough copy of a block with a fresh id. Copies are plain blocks, not AI-designed stories. */
export const cloneBlock = <T extends Block>(b: T, patch: Partial<Pick<Block, 'x' | 'y' | 'groupId' | 'layerId'>> = {}): T => {
  const copy = { ...b, ...patch, id: uid('b'), ...(b.type === 'text' ? { style: { ...b.style } } : {}) } as T
  delete copy.story
  return copy
}
