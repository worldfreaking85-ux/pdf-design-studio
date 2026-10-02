/**
 * Main paper ⇄ district paper. Converting re-fits everything already on the pages:
 * positions are mapped column by column so blocks stay on the column grid, and
 * text, borders and spacing shrink or grow with the columns.
 */
import { useDesign } from '@/store/designStore'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { PAGE_PRESETS } from './model/defaults'
import type { Block, PagePresetId, PageSetup } from './model/types'

export type PaperFormatId = 'main' | 'district'

export const PAPER_FORMATS: Record<PaperFormatId, { label: string; preset: Exclude<PagePresetId, 'custom'> }> = {
  main: { label: 'Main paper', preset: 'broadsheet' },
  district: { label: 'District paper', preset: 'tabloid' }
}

const toMm = (px: number): number => Math.round((px * 25.4) / 96)

export function formatSize(id: PaperFormatId): string {
  const { w, h } = PAGE_PRESETS[PAPER_FORMATS[id].preset]
  return `${toMm(w)} × ${toMm(h)} mm`
}

export function currentFormat(setup: PageSetup): PaperFormatId | null {
  for (const id of Object.keys(PAPER_FORMATS) as PaperFormatId[]) {
    const p = PAGE_PRESETS[PAPER_FORMATS[id].preset]
    if (setup.orientation === 'portrait' && Math.abs(p.w - setup.width) < 1 && Math.abs(p.h - setup.height) < 1) return id
  }
  return null
}

/** One page axis: margin, then `cols` columns of `col` px separated by `gap` px. */
interface Axis {
  start: number
  cols: number
  col: number
  gap: number
}

const xAxis = (s: PageSetup): Axis => ({
  start: s.margins.left,
  cols: s.columns,
  col: (s.width - s.margins.left - s.margins.right - s.gutter * (s.columns - 1)) / s.columns,
  gap: s.gutter
})
const yAxis = (s: PageSetup): Axis => ({ start: s.margins.top, cols: 1, col: s.height - s.margins.top - s.margins.bottom, gap: 0 })

/** Maps a coordinate so that column edges land on the matching column edges. */
function mapAxis(v: number, a: Axis, b: Axis): number {
  const pitchA = a.col + a.gap
  const pitchB = b.col + b.gap
  const t = v - a.start
  if (t <= 0) return b.start + t * (b.col / a.col)
  const c = Math.min(Math.floor(t / pitchA), a.cols - 1, b.cols - 1)
  const local = t - c * pitchA
  const base = b.start + c * pitchB
  if (local <= a.col) return base + local * (b.col / a.col)
  const inGap = local - a.col
  return a.gap > 0 && inGap <= a.gap ? base + b.col + inGap * (b.gap / a.gap) : base + b.col + b.gap + (inGap - a.gap) * (b.col / a.col)
}

const r1 = (v: number): number => Math.round(v * 10) / 10

function convertBlock(block: Block, from: PageSetup, to: PageSetup, scale: number): Block {
  const ax = [xAxis(from), xAxis(to)] as const
  const ay = [yAxis(from), yAxis(to)] as const
  const x = mapAxis(block.x, ...ax)
  const y = mapAxis(block.y, ...ay)
  const box = {
    x: Math.round(x),
    y: Math.round(y),
    w: Math.max(8, Math.round(mapAxis(block.x + block.w, ...ax) - x)),
    h: Math.max(8, Math.round(mapAxis(block.y + block.h, ...ay) - y))
  }
  switch (block.type) {
    case 'text': {
      const s = block.style
      return {
        ...block,
        ...box,
        style: {
          ...s,
          fontSize: Math.max(6, Math.round(s.fontSize * scale * 2) / 2),
          letterSpacing: r1(s.letterSpacing * scale),
          wordSpacing: r1(s.wordSpacing * scale),
          paragraphSpacing: r1(s.paragraphSpacing * scale),
          indent: r1(s.indent * scale),
          columnGap: r1(s.columnGap * scale),
          padding: r1(s.padding * scale)
        }
      }
    }
    case 'image':
      return { ...block, ...box, borderWidth: r1(block.borderWidth * scale) }
    case 'shape':
      return { ...block, ...box, strokeWidth: r1(block.strokeWidth * scale), radius: r1(block.radius * scale) }
  }
}

/** Converts the whole edition to `id`. Returns false if it already is that format. */
export function convertToFormat(id: PaperFormatId): boolean {
  const from = useDocument.getState().doc.setup
  if (currentFormat(from) === id) return false
  const { w, h } = PAGE_PRESETS[PAPER_FORMATS[id].preset]
  const to: PageSetup = { ...from, preset: PAPER_FORMATS[id].preset, orientation: 'portrait', width: w, height: h }
  const fx = xAxis(from)
  const tx = xAxis(to)
  const scale = Math.min(tx.col / fx.col, yAxis(to).col / yAxis(from).col)

  // Leaving the selected story first, so the edit monitor doesn't take the resize for a manual edit.
  useSelection.getState().clear()
  const converted = new Map<Block, Block>()
  useDocument.getState().commit((d) => ({
    ...d,
    setup: to,
    pages: d.pages.map((p) => ({
      ...p,
      blocks: p.blocks.map((b) => {
        const next = convertBlock(b, from, to, scale)
        converted.set(b, next)
        return next
      })
    }))
  }))
  useDesign.getState().carry(converted)
  return true
}
