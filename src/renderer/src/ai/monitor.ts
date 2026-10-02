/**
 * Watches the user's manual edits to AI-designed stories. When the user leaves a
 * story (selects something else), the assistant compares it with how it looked
 * when they started, tells them what it noticed and learns reusable style changes.
 */
import { findPage } from '@/editor/model/docOps'
import { findNews } from '@/editor/news'
import type { Block, StoryRole, TextStyle } from '@/editor/model/types'
import { storyBlocks } from '@/editor/stories'
import { useChat } from '@/store/chatStore'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { isApprovedHeadlineColor, isApprovedHeadlineFont } from '@/editor/paperStyle'
import { LEARNABLE_STYLE, useAiMemory, type LearnedStyle, type StyleKey } from './memory'

interface Focus {
  pageId: string
  newsId: string
  /** The story's blocks when the user started working on it. */
  before: Block[]
}

const ROLE_NAME: Record<StoryRole, string> = {
  panel: 'news clip',
  kicker: 'section label',
  accent: 'colour line',
  tag: 'breaking label',
  eyebrow: 'line above the headline',
  headline: 'headline',
  deck: 'sub-headline band',
  highlights: 'highlights',
  dateline: 'dateline',
  image: 'photo',
  caption: 'photo caption',
  body: 'story text',
  jump: 'continuation line'
}

const styleKey = (role: StoryRole, lead: boolean): StyleKey | null =>
  role === 'kicker' ? 'kicker' : role === 'body' ? 'body' : role === 'headline' ? (lead ? 'leadHeadline' : 'headline') : null

const fontName = (family: string): string => family.split(',')[0]!.replace(/['"]/g, '').trim()

function describe(key: (typeof LEARNABLE_STYLE)[number], from: TextStyle[typeof key], to: TextStyle[typeof key]): string {
  switch (key) {
    case 'fontSize':
      return `size ${from} → ${to} px`
    case 'fontFamily':
      return `font → ${fontName(String(to))}`
    case 'bold':
      return to ? 'bold' : 'not bold'
    case 'italic':
      return to ? 'italic' : 'not italic'
    case 'color':
      return `colour → ${to}`
    case 'align':
      return `aligned ${to}`
    case 'lineHeight':
      return `line spacing ${from} → ${to}`
    case 'letterSpacing':
      return `letter spacing → ${to}`
  }
}

let focus: Focus | null = null

function selectedStory(): { pageId: string; newsId: string } | null {
  const { pageId, ids } = useSelection.getState()
  const page = findPage(useDocument.getState().doc, pageId)
  if (!page || !ids.length) return null
  const wanted = new Set(ids)
  const selected = page.blocks.filter((b) => wanted.has(b.id))
  const newsId = selected[0]?.story?.newsId
  if (!newsId || selected.some((b) => b.story?.newsId !== newsId)) return null
  return { pageId: page.id, newsId }
}

function review({ pageId, newsId, before }: Focus): void {
  const doc = useDocument.getState().doc
  const now = new Map(storyBlocks(doc, pageId, newsId).map((b) => [b.id, b]))
  if (now.size === 0) return

  const memory = useAiMemory.getState()
  const notes: string[] = []
  let learned = false
  let moved = false

  for (const old of before) {
    const ref = old.story!
    const name = ROLE_NAME[ref.role]
    const cur = now.get(old.id)
    if (!cur) {
      notes.push(`removed the ${name}`)
      if (ref.role === 'kicker') {
        memory.learnHideKicker()
        learned = true
      }
      continue
    }
    if (cur === old) continue
    if (cur.x !== old.x || cur.y !== old.y) moved = true

    if (old.type === 'text' && cur.type === 'text') {
      const key = styleKey(ref.role, ref.lead)
      const patch: LearnedStyle = {}
      const changes: string[] = []
      for (const k of LEARNABLE_STYLE) {
        if (cur.style[k] === old.style[k]) continue
        if ((key === 'headline' || key === 'leadHeadline') && k === 'fontFamily' && !isApprovedHeadlineFont(String(cur.style[k]))) {
          continue
        }
        if ((key === 'headline' || key === 'leadHeadline') && k === 'color' && !isApprovedHeadlineColor(String(cur.style[k]))) {
          continue
        }
        ;(patch as Record<string, unknown>)[k] = cur.style[k]
        changes.push(describe(k, old.style[k], cur.style[k]))
      }
      if (changes.length && key) {
        memory.learnStyle(key, patch)
        learned = true
        notes.push(`${name} ${changes.join(', ')}`)
      }
      const recategorised = ref.role === 'kicker' && cur.story?.category !== ref.category
      if (cur.text !== old.text && !recategorised) notes.push(`rewrote the ${name}`)
    } else if (old.type === 'image' && cur.type === 'image') {
      const r0 = old.h / old.w
      const r1 = cur.h / cur.w
      if (Math.abs(r1 - r0) > 0.02) {
        memory.learnImageRatio(ref.lead, Math.round(r1 * 100) / 100)
        learned = true
        notes.push(`made the photo ${r1 > r0 ? 'taller' : 'shorter'}`)
      }
    }
  }
  if (moved) notes.push('moved it')
  if (!notes.length) return

  const n = findNews(doc, newsId)?.n
  const story = n ? `News ${n}` : 'that story'
  useChat
    .getState()
    .say(
      `I noticed your edits to ${story}: ${notes.join('; ')}. ` +
        (learned
          ? 'I’ve learned this style and will use it in my next designs.'
          : 'That looks like a one-off fix, so I’ll keep my style as it is.')
    )
}

function onSelectionChange(): void {
  const next = selectedStory()
  if (focus && (next?.pageId !== focus.pageId || next?.newsId !== focus.newsId)) {
    review(focus)
    focus = null
  }
  if (next && !focus) focus = { ...next, before: storyBlocks(useDocument.getState().doc, next.pageId, next.newsId) }
}

/** Starts watching; returns the stop function. */
export function startEditMonitor(): () => void {
  const stop = useSelection.subscribe(onSelectionChange)
  return () => {
    stop()
    focus = null
  }
}
