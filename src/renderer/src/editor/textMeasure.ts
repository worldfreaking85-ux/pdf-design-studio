/**
 * Measures how tall a text frame will be on the page, using a hidden `.txt`
 * element with exactly the canvas CSS (see textStyle.ts).
 */
import type { CSSProperties } from 'react'
import type { TextStyle } from '@/editor/model/types'
import { sanitizeTeluguText } from '@/ai/cleanNews'
import { shownText } from './hyphenate'
import { fontSpec, paragraphCss, runInCss, textCss } from './textStyle'

const UNITLESS = new Set(['fontWeight', 'lineHeight', 'columnCount', 'opacity'])

function applyCss(el: HTMLElement, css: CSSProperties): void {
  const style = el.style as unknown as Record<string, string>
  for (const [key, value] of Object.entries(css)) {
    if (value === undefined || value === null) continue
    style[key] = typeof value === 'number' && !UNITLESS.has(key) ? `${value}px` : String(value)
  }
}

let host: HTMLDivElement | null = null

function getHost(): HTMLDivElement {
  if (host?.isConnected) return host
  host = document.createElement('div')
  host.setAttribute('aria-hidden', 'true')
  Object.assign(host.style, { position: 'fixed', left: '-10000px', top: '0', visibility: 'hidden', pointerEvents: 'none' })
  document.body.appendChild(host)
  return host
}

/** Waits for the fonts used by these styles so measurements match the final render. */
export async function ensureFonts(styles: readonly TextStyle[], sample: string): Promise<void> {
  const specs = new Set(styles.map(fontSpec))
  await Promise.all([...specs].map((spec) => document.fonts.load(spec, sample).catch(() => [])))
}

/** A rendered text node: where it starts in its paragraph and, per original offset, its offset in the node. */
interface Run {
  node: Text
  start: number
  at: Int32Array
}

/** The text nodes of each paragraph of a rendered frame (see render). */
const runsOf = new WeakMap<HTMLElement, Run[][]>()

/** Renders like TextContent: the run-in span, then the paragraph as shown (justified Telugu may break between syllables). */
function render(text: string, style: TextStyle, width: number, fixedHeight = false): HTMLDivElement {
  const clean = sanitizeTeluguText(text)
  const el = document.createElement('div')
  el.className = style.dropCap ? 'txt drop-cap' : 'txt'
  applyCss(el, textCss(style, fixedHeight))
  el.style.width = `${width}px`
  el.style.boxSizing = 'border-box'
  const paras: Run[][] = []
  for (const [i, line] of clean.split('\n').entries()) {
    const p = document.createElement('p')
    applyCss(p, paragraphCss(style, i === 0, line))
    const runs: Run[] = []
    const n = i === 0 ? Math.min(style.runIn ?? 0, line.length) : 0
    if (n) {
      const span = document.createElement('span')
      applyCss(span, runInCss)
      const node = document.createTextNode(line.slice(0, n))
      span.appendChild(node)
      p.appendChild(span)
      runs.push({ node, start: 0, at: Int32Array.from({ length: n + 1 }, (_, k) => k) })
    }
    const rest = line.slice(n)
    if (rest || !n) {
      const shown = rest ? shownText(rest, style) : { text: '\u00a0', at: Int32Array.of(0) }
      const node = document.createTextNode(shown.text)
      p.appendChild(node)
      runs.push({ node, start: n, at: shown.at })
    }
    paras.push(runs)
    el.appendChild(p)
  }
  runsOf.set(el, paras)
  getHost().appendChild(el)
  return el
}

/** Overflow of a fixed frame rendered with the same column-fill rules as Canvas. */
export function textOverflow(text: string, style: TextStyle, width: number, height: number): { horizontal: number; vertical: number } {
  const el = render(text, style, width, true)
  el.style.height = `${height}px`
  const overflow = {
    horizontal: Math.max(0, el.scrollWidth - el.clientWidth),
    vertical: Math.max(0, el.scrollHeight - el.clientHeight)
  }
  el.remove()
  return overflow
}

/** Height in px of an auto-height text frame of width `width`. */
const heights = new Map<string, number>()
if (typeof document !== 'undefined') document.fonts.addEventListener('loadingdone', () => heights.clear())

export function measureText(text: string, style: TextStyle, width: number): number {
  const key = `${width}|${JSON.stringify(style)}|${text}`
  const known = heights.get(key)
  if (known !== undefined) return known
  const el = render(text, style, width)
  const h = Math.ceil(el.getBoundingClientRect().height)
  el.remove()
  if (heights.size >= 500) heights.clear()
  heights.set(key, h)
  return h
}

/**
 * Where the last line of an auto-height frame ends, from the frame's top-left: the right edge of the
 * column it is in and the bottom of the line. Balanced columns can leave the last one shorter.
 */
export function lastLineEnd(text: string, style: TextStyle, width: number): { right: number; bottom: number } {
  const el = render(text, style, width)
  const box = el.getBoundingClientRect()
  const node = runsOf.get(el)?.at(-1)?.at(-1)?.node
  const pad = style.padding
  const cols = Math.max(1, style.columns)
  const gap = cols > 1 ? style.columnGap : 0
  const colW = (width - 2 * pad - (cols - 1) * gap) / cols
  let end = { right: width - pad, bottom: box.height - pad }
  if (node instanceof Text && node.length) {
    const range = document.createRange()
    range.setStart(node, node.length - 1)
    range.setEnd(node, node.length)
    const r = range.getBoundingClientRect()
    const col = Math.min(cols - 1, Math.max(0, Math.floor((r.left - box.left - pad + 1) / (colW + gap))))
    end = {
      right: pad + col * (colW + gap) + colW,
      bottom: Math.min(box.height - pad, (r.top + r.bottom) / 2 - box.top + (style.fontSize * style.lineHeight) / 2)
    }
  }
  el.remove()
  return end
}

/** Width in px of `text` on one line, padding included. */
export function measureLineWidth(text: string, style: TextStyle): number {
  const el = render(text, { ...style, columns: 1, indent: 0 }, 0)
  el.style.width = 'max-content'
  el.style.whiteSpace = 'nowrap'
  const w = Math.ceil(el.getBoundingClientRect().width)
  el.remove()
  return w
}

/**
 * Lays `text` out once in a single column and returns how many characters fit
 * above `maxY` (px from the frame top). Much faster than measuring many prefixes.
 */
export function charsAbove(text: string, style: TextStyle, width: number, maxY: number): number {
  const el = singleColumn(text, style, width)
  const top = el.getBoundingClientRect().top
  if (el.getBoundingClientRect().height <= maxY) return text.length

  // Text nodes with their offset in `text` (paragraphs are joined by "\n").
  const nodes: (Run & { len: number })[] = []
  let start = 0
  for (const [i, line] of text.split('\n').entries()) {
    for (const run of runsOf.get(el)?.[i] ?? []) nodes.push({ ...run, start: start + run.start, len: run.at.length - 1 })
    start += line.length + 1
  }
  const range = document.createRange()
  const bottomOf = (offset: number): number => {
    let i = nodes.length - 1
    while (i > 0 && nodes[i]!.start >= offset) i--
    const { node, start: s, at, len } = nodes[i]!
    const pos = len ? at[Math.max(1, Math.min(len, offset - s)) - 1]! : 0
    range.setStart(node, pos)
    range.setEnd(node, pos + 1)
    return range.getBoundingClientRect().bottom - top
  }
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (bottomOf(mid) <= maxY) lo = mid
    else hi = mid - 1
  }
  return lo
}

/** The last single-column layout is kept until the current task ends, so asking again with another `maxY` is free. */
let kept: { key: string; text: string; el: HTMLDivElement } | null = null

function singleColumn(text: string, style: TextStyle, width: number): HTMLDivElement {
  const key = `${JSON.stringify(style)}|${width}`
  if (kept && kept.key === key && kept.text === text && kept.el.isConnected) return kept.el
  kept?.el.remove()
  const el = render(text, { ...style, columns: 1 }, width)
  kept = { key, text, el }
  setTimeout(() => {
    if (kept?.el === el) kept = null
    el.remove()
  })
  return el
}
