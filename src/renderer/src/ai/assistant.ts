import { useReporters } from '@/store/reportersStore'
import { PageBudgetError } from '@/editor/editionPolicy'
/**
 * AI order previews the whole edition and asks once before replacing pages.
 * Manual news review flow:
 * News button ("News completed") → AI reads all news → category report → the front page is laid
 * out as empty boxes, one per front-page story → each story is designed into its box and the
 * editor allows it (next story) or denies it (another arrangement in the same box) → the inside
 * pages are designed at once. When the front page can't be laid out (page 1 already has content),
 * one permission designs every story onto the pages.
 */
import type { AiAccent, AiPagePlan, AiReview, AiReviewFixes } from '@shared/desktop'
import { designNews, LEAD_LAYOUTS, type DesignPlan, type DesignResult, type FrontClip, type FrontRest, type LeadLayout, type EditionSpaceDecision } from '@/editor/autoLayout'
import { addBlocks, findPage, removeBlocks } from '@/editor/model/docOps'
import { makeText } from '@/editor/model/defaults'
import type { Block, NewsItem, TextBlock } from '@/editor/model/types'
import { findNews } from '@/editor/news'
import { activeLayerId } from '@/editor/state'
import { capturePage, scrollPageIntoView } from '@/editor/viewport'
import { CATEGORY_COLOR, PASTEL_BORDER_COLORS } from '@/editor/paperStyle'
import { setStoryCategory, type DesignedStory } from '@/editor/stories'
import { useChat } from '@/store/chatStore'
import { useDesign } from '@/store/designStore'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useUi } from '@/store/uiStore'
import { useView } from '@/store/viewStore'
import { CATEGORIES, CATEGORY_LABEL, type NewsCategory } from './categories'
import { hasTokens } from './chat'
import { useAiMemory } from './memory'
import { buildNewsReport } from './newsReport'
import { planNews, reviewPage, sendFeedback, useModels } from './server'
import { AI_REPLY_DELAY_MS } from './templates'

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
const stories = (n: number) => plural(n, 'story', 'stories')

type PlannedDesign = DesignPlan & {
  categoryOf: Record<string, NewsCategory>
  ids: string
  /** The exact packing pass is reused by the approved design. */
  run?: number
  plannedPages?: number[]
}

/** The plan made when the news was read, used if the same news is designed. */
let pending: PlannedDesign | null = null
let previewRun: number | undefined

const newsIds = (news: readonly NewsItem[]): string => JSON.stringify(news.map(({ id, text, headline, deck, images }) => [id, text, headline, deck, images]))

/** "photo_side" (server) → "photoSide", or null when it isn't one the engine knows. */
function toLayout(name: string | null | undefined): LeadLayout | null {
  const layout = name?.replace(/_(\w)/g, (_, c: string) => c.toUpperCase()) as LeadLayout | undefined
  return layout && LEAD_LAYOUTS.includes(layout) ? layout : null
}

function toDesignPlan(plan: AiPagePlan, news: readonly NewsItem[]): PlannedDesign {
  const categoryOf: Record<string, NewsCategory> = {}
  const planned: DesignPlan['stories'] = {}
  const newsMap = new Map(news.map((n) => [n.id, n]))
  for (const s of plan.stories) {
    const item = newsMap.get(s.id)
    if (CATEGORIES.includes(s.category as NewsCategory)) categoryOf[s.id] = s.category as NewsCategory
    const customHeadline = item?.headline?.trim()
    const customDeck = item?.deck?.trim()
    planned[s.id] = {
      importance: s.importance,
      headline: customHeadline || s.headline.trim(),
      area: s.size?.area ?? null,
      text: s.text,
      jumpHead: s.jump_head?.trim(),
      repeatOf: s.repeat_of,
      deck: customDeck || s.deck,
      highlights: s.highlights,
      clip: s.clip ?? null,
      headlineOptions: s.headline_options ?? [],
      photoShape: s.photo_shape ?? 'rectangle',
      accent: s.accent ?? 'none',
      tag: s.tag ?? '',
      caption: s.caption ?? '',
      composition: s.composition as any,
      imageTreatment: s.image_treatment as any,
      layoutIntent: s.layout_intent,
      columnsRecommended: s.columns_recommended
    }
  }
  return {
    leadId: plan.lead_id,
    layout: toLayout(plan.layout),
    editionMode: plan.edition_mode as any,
    intentNotes: plan.intent_notes,
    front: plan.front ?? [],
    stories: planned,
    categoryOf,
    ids: newsIds(news)
  }
}

export async function startNewsReview(): Promise<void> {
  const chat = useChat.getState()
  if (chat.busy || !hasTokens()) return
  colorSession = null
  const { news, newsSeq } = useDocument.getState().doc
  if (!news.length) {
    chat.say('There is no news yet. Add news with the + button first.')
    return
  }
  useUi.getState().markNewsCompleted(newsSeq)

  const [, typingId] = chat.push(
    { role: 'me', text: `News completed — ${plural(news.length, 'news item')} added. Please read them.` },
    { role: 'ai', kind: 'typing' }
  )
  chat.setBusy(true)

  try {
    const [plan] = await Promise.all([planNews(news), wait(AI_REPLY_DELAY_MS)])
    pending = plan && toDesignPlan(plan, news)
    const report = buildNewsReport(news, pending?.categoryOf)
    const preview = await designNews(news, report.categoryOf, pending ?? undefined, { dryRun: true })
    previewRun = preview.run
    if (pending && preview?.run !== undefined) pending = { ...pending, run: preview.run, plannedPages: preview.pages }
    const by = plan
      ? ` (planned by ${plan.model}${plan.learned ? ', using what I learned from your reference papers and guidelines' : ''})`
      : ''
    dropSession()
    const automatic = useReporters.getState().orderMode === 'ai'
    const front = automatic ? null : await layoutFront(news, report.categoryOf, pending ?? undefined, preview?.run).catch((err: unknown) => {
      console.error(err)
      return null
    })
    const [, askId] = useChat.getState().replace(
      typingId!,
      { role: 'ai', kind: 'report', total: report.total, groups: report.groups },
      {
        role: 'ai',
        kind: 'permission',
        text: front
          ? `${pagePlanText(preview?.pages, preview?.spaceDecision)}${layoutText(front, report.total)}${by}`
          : `${pagePlanText(preview?.pages, preview?.spaceDecision)}Design all ${stories(report.total)} and replace the current pages?${by}`,
        status: 'pending'
      }
    )
    if (front) session = { ...front, messageId: askId! }
  } catch (err) {
    console.error('News review failed:', err)
    pending = null
    dropSession()
    useChat.getState().replace(typingId!, {
      role: 'ai',
      kind: 'text',
      text: err instanceof PageBudgetError ? err.message : 'Sorry, something went wrong while reading or laying out the news. Please try again.'
    })
  } finally {
    useChat.getState().setBusy(false)
  }
}

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/** The front page designed clip by clip: what was planned, what is done, and the story being asked about. */
interface FrontSession {
  /** The permission message whose answer moves the session on. */
  messageId: string
  plan: PlannedDesign | undefined
  categoryOf: Record<string, NewsCategory>
  ids: string
  run: number | undefined
  pageId: string
  clips: FrontClip[]
  /** The empty box drawn for each story still to be designed. */
  boxes: Record<string, string>
  index: number
  done: { newsId: string; rest: FrontRest | null }[]
  /**
   * The story on the page waiting for an answer: its blocks (none = it didn't fit its box), the
   * box it was fitted to, the blocks' bounds then (so a move or resize since is fitted again) and
   * its arrangement.
   */
  current: { blockIds: string[]; rect: Rect; bounds: Rect | null; variant: number; variants: number; rest: FrontRest | null } | null
}

let session: FrontSession | null = null
let colorSession: { messageId: string; pageIds: string[] } | null = null

const CLIP_FILL = '#eef2f7'
const CLIP_INK = '#5b6b80'

/** An empty box where a story will go, on the page so the editor can move or resize it first. */
function clipBox(clip: FrontClip): TextBlock {
  const { setup } = useDocument.getState().doc
  const text = `News ${clip.n}${clip.lead ? ' · lead' : ''}\n${clip.headline}`
  const b = makeText('textbox', setup, { x: clip.x, y: clip.y, layerId: activeLayerId() }, text)
  return {
    ...b,
    w: clip.w,
    h: clip.h,
    autoHeight: false,
    style: { ...b.style, fontSize: Math.round(setup.width / 40), bold: true, color: CLIP_INK, fill: CLIP_FILL, align: 'center', valign: 'middle', padding: 12 }
  }
}

const blocksOn = (pageId: string, ids: Iterable<string>): Block[] => {
  const wanted = new Set(ids)
  return findPage(useDocument.getState().doc, pageId)?.blocks.filter((b) => wanted.has(b.id)) ?? []
}

function boundsOf(blocks: readonly Block[]): Rect | null {
  if (!blocks.length) return null
  const x = Math.min(...blocks.map((b) => b.x))
  const y = Math.min(...blocks.map((b) => b.y))
  return { x, y, w: Math.max(...blocks.map((b) => b.x + b.w)) - x, h: Math.max(...blocks.map((b) => b.y + b.h)) - y }
}

/** Replaces blocks on the page (one undo step). The selection is cleared first so the edit monitor doesn't take this for the editor's change. */
function replaceOnPage(pageId: string, remove: Iterable<string>, add: readonly Block[]): void {
  useSelection.getState().clear()
  const gone = new Set(remove)
  useDocument.getState().commit((d) => addBlocks(removeBlocks(d, pageId, gone), pageId, add))
  if (add.length) useDesign.getState().remember(pageId, add)
}

/** Lays out the front page as empty boxes; null when there's no empty front page to lay out. */
async function layoutFront(
  news: readonly NewsItem[],
  categoryOf: Record<string, NewsCategory>,
  plan: PlannedDesign | undefined,
  run?: number
): Promise<Omit<FrontSession, 'messageId'> | null> {
  const laid = await designNews(news, categoryOf, plan, { run, layout: true })
  const clips = laid.clips ?? []
  const pageId = useDocument.getState().doc.pages[0]?.id
  if (!clips.length || !pageId) return null
  const boxes = clips.map(clipBox)
  replaceOnPage(pageId, [], boxes)
  useView.getState().set({ activePageId: pageId, editingId: null })
  requestAnimationFrame(() => scrollPageIntoView(pageId))
  return {
    plan,
    categoryOf,
    ids: newsIds(news),
    run: laid.run,
    pageId,
    clips,
    boxes: Object.fromEntries(clips.map((c, i) => [c.newsId, boxes[i]!.id])),
    index: 0,
    done: [],
    current: null
  }
}

function pagePlanText(pages: readonly number[] | undefined, spaceDecision?: EditionSpaceDecision | null): string {
  if (!pages?.length) return ''
  let text = `I measured all the news first and it needs ${plural(pages.length, 'page')}; I’ll create and use only those pages. `
  if (spaceDecision?.required) {
    text += `\n\n⚠️ [ఎడిషన్ స్పేస్ బ్యాలెన్సింగ్ నివేదిక]:\n${spaceDecision.message}\n` +
      spaceDecision.options.map((opt) => `  • ${opt.label}: ${opt.description}`).join('\n') +
      '\n'
  }
  return text
}

function layoutText(front: Omit<FrontSession, 'messageId'>, total: number): string {
  const names = front.clips.map((c) => `News ${c.n}${c.lead ? ' (lead)' : ''}`).join(', ')
  const inside = total - front.clips.length
  const first = front.clips[0]!
  return (
    `I’ve laid out the front page for ${stories(front.clips.length)}: ${names}. The empty boxes show where each one goes — ` +
    'move or resize any box if you like; each story is fitted to its box as it is when I design it. ' +
    (inside > 0 ? `${inside === 1 ? 'The other story goes' : `The other ${inside} stories go`} on the inside pages at the end. ` : '') +
    `\n\nShall I design News ${first.n}${first.lead ? ' (the lead)' : ''} in its box now?`
  )
}

/** Ends a clip-by-clip design, taking its empty boxes off the page. */
function dropSession(): void {
  const s = session
  session = null
  if (!s) return
  const left = blocksOn(s.pageId, Object.values(s.boxes)).map((b) => b.id)
  if (left.length) replaceOnPage(s.pageId, left, [])
}

/** The box a story is fitted to now: its empty box, or (when asked again) its last box moved and resized with the story. */
function boxOf(s: FrontSession, clip: FrontClip): Rect | null {
  const cur = s.current
  if (cur?.bounds) {
    const now = boundsOf(blocksOn(s.pageId, cur.blockIds))
    if (!now) return cur.rect
    return {
      x: cur.rect.x + now.x - cur.bounds.x,
      y: cur.rect.y + now.y - cur.bounds.y,
      w: cur.rect.w + now.w - cur.bounds.w,
      h: cur.rect.h + now.h - cur.bounds.h
    }
  }
  const box = blocksOn(s.pageId, [s.boxes[clip.newsId] ?? ''])[0]
  return box ? { x: box.x, y: box.y, w: box.w, h: box.h } : null
}

/** Designs the session's current story into `rect`; false when it doesn't fit there (its empty box stays). */
async function fillClip(s: FrontSession, clip: FrontClip, rect: Rect, variant: number): Promise<boolean> {
  const news = useDocument.getState().doc.news
  const steps = { run: s.run, clip: { newsId: clip.newsId, pageId: s.pageId, ...rect, variant } }
  const { fill } = await designNews(news, s.categoryOf, s.plan, steps)
  const old = s.current?.blockIds ?? []
  if (!fill) {
    if (old.length) {
      // Back to an empty box of the size it was given, for the editor to enlarge.
      const box = clipBox({ ...clip, ...rect })
      replaceOnPage(s.pageId, old, [box])
      s.boxes[clip.newsId] = box.id
    }
    s.current = { blockIds: [], rect, bounds: null, variant, variants: 1, rest: null }
    return false
  }
  replaceOnPage(s.pageId, [...old, s.boxes[clip.newsId] ?? ''], fill.blocks)
  delete s.boxes[clip.newsId]
  const blockIds = fill.blocks.map((b) => b.id)
  s.current = { blockIds, rect, bounds: boundsOf(fill.blocks), variant, variants: fill.variants, rest: fill.rest }
  return true
}

function clipQuestion(s: FrontSession, clip: FrontClip): string {
  const cur = s.current!
  const name = `News ${clip.n}${clip.lead ? ' (the lead)' : ''}`
  const next = s.clips[s.index + 1]
  if (!cur.blockIds.length) {
    return (
      `${name} doesn’t fit in its box — not even its headline and first lines. Make the box bigger and press Deny to try again, ` +
      'or Allow to send this story to the inside pages.'
    )
  }
  const which = cur.variants > 1 ? ` (arrangement ${(cur.variant % cur.variants) + 1} of ${cur.variants})` : ''
  const rest = cur.rest ? ' The rest of its text continues inside.' : ''
  const after = next ? `goes on to News ${next.n}` : 'then designs the inside pages'
  const again =
    cur.variants > 1
      ? 'Deny tries another arrangement in the same box'
      : 'Deny fits it again — this story has only one arrangement, so move or resize it first'
  return `${name} is designed in its box${which}.${rest}\n\nAllow keeps it and ${after}; ${again}.`
}

/** Moves the clip-by-clip design on after the editor answered about `s.current` (or about the layout). */
async function answerClip(s: FrontSession, allow: boolean): Promise<void> {
  const chat = useChat.getState()
  if (newsIds(useDocument.getState().doc.news) !== s.ids) {
    dropSession()
    chat.say('The news list changed while we were designing, so I stopped. Click “News completed” again to start over.')
    return
  }
  if (!s.current && !allow) {
    dropSession()
    chat.say('Okay, I took the empty boxes off and won’t touch the pages. Click “News completed” again whenever you want me to design.')
    return
  }

  let [typingId] = chat.push({ role: 'ai', kind: 'typing' })
  chat.setBusy(true)
  try {
    const skipped: string[] = []
    if (s.current && !allow) {
      const clip = s.clips[s.index]!
      const rect = boxOf(s, clip)
      if (rect) {
        await fillClip(s, clip, rect, s.current.blockIds.length ? s.current.variant + 1 : s.current.variant)
        return ask(s, typingId!, clip)
      }
      skipped.push(`News ${clip.n}`)
      s.current = null
      s.index++
    } else if (s.current) {
      const clip = s.clips[s.index]!
      if (s.current.blockIds.length) s.done.push({ newsId: clip.newsId, rest: s.current.rest })
      else {
        replaceOnPage(s.pageId, [s.boxes[clip.newsId] ?? ''], [])
        delete s.boxes[clip.newsId]
        skipped.push(`News ${clip.n}`)
      }
      s.current = null
      s.index++
    }
    for (; s.index < s.clips.length; s.index++) {
      const clip = s.clips[s.index]!
      const rect = boxOf(s, clip)
      if (!rect) {
        // The editor deleted its box: the story goes inside.
        delete s.boxes[clip.newsId]
        skipped.push(`News ${clip.n}`)
        continue
      }
      await fillClip(s, clip, rect, 0)
      return ask(s, typingId!, clip, skipped)
    }
    typingId = useChat.getState().replace(
      typingId!,
      { role: 'ai', kind: 'text', text: `The front page is done${skipped.length ? ` (${skipped.join(', ')} went inside)` : ''}. Now the inside pages…` },
      { role: 'ai', kind: 'typing' }
    )[1]
    await finishFront(s, typingId!)
  } catch (err) {
    console.error(err)
    useChat.getState().replace(typingId!, { role: 'ai', kind: 'text', text: 'Sorry, something went wrong while designing this story. Press Allow or Deny again to retry.' })
    reAsk(s)
  } finally {
    useChat.getState().setBusy(false)
  }
}

/** Shows the designed story and asks about it. */
function ask(s: FrontSession, typingId: string, clip: FrontClip, skipped: string[] = []): void {
  const note = skipped.length ? `${skipped.join(', ')} ${skipped.length === 1 ? 'goes' : 'go'} inside — ${skipped.length === 1 ? 'its' : 'their'} box was removed.\n\n` : ''
  const [askId] = useChat.getState().replace(typingId, { role: 'ai', kind: 'permission', text: note + clipQuestion(s, clip), status: 'pending' })
  s.messageId = askId!
  useSelection.getState().clear()
  useView.getState().set({ activePageId: s.pageId, editingId: null })
}

/** After an error: the same question again, so the editor can answer once more. */
function reAsk(s: FrontSession): void {
  const clip = s.clips[s.index]
  const text = clip && s.current ? clipQuestion(s, clip) : 'Shall I go on designing the front page?'
  const [askId] = useChat.getState().push({ role: 'ai', kind: 'permission', text, status: 'pending' })
  s.messageId = askId!
}

/** Every front-page story is in its box: the inside pages are designed, the art director looks at the front page. */
async function finishFront(s: FrontSession, typingId: string): Promise<void> {
  session = null
  const news = useDocument.getState().doc.news
  const result = await designNews(news, s.categoryOf, s.plan, { run: s.run, inside: { pageId: s.pageId, front: s.done } })
  let review: AiReview | null = null
  if (result.review && useModels.getState().online) {
    typingId = useChat.getState().replace(
      typingId,
      { role: 'ai', kind: 'text', text: 'Inside pages designed. Now the AI art director is looking at the front page…' },
      { role: 'ai', kind: 'typing' }
    )[1]!
    const image = await capturePage(result.review.pageId)
    review = image ? await reviewPage(image, result.review.page) : null
  }
  const undo = 'Ctrl+Z undoes the inside pages first, then the front-page stories one by one.'
  askForColor(typingId, doneText({ result, review, changed: [] }, s.plan, undo), result)
}

/** The user corrects a story's category: the page follows and the classifier learns from it. */
export function correctCategory(story: DesignedStory, to: NewsCategory): void {
  if (story.category === to) return
  setStoryCategory(story.pageId, story.newsId, to)
  const text = findNews(useDocument.getState().doc, story.newsId)?.text ?? story.headline
  useAiMemory.getState().learnCategory(text, story.category, to)
  sendFeedback(text, to, story.category)
  const name = story.newsN ? `News ${story.newsN}` : 'That story'
  useChat
    .getState()
    .say(
      `Got it — ${name} is ${CATEGORY_LABEL[to].en}, not ${CATEGORY_LABEL[story.category].en}. ` +
        'I’ve learned from this, so similar news will be sorted better next time.'
    )
}

const LAYOUT_LABEL: Record<LeadLayout, string> = {
  classic: 'classic (text | photos | text)',
  photoTop: 'big photo across the top',
  photoFirst: 'photo above the headline',
  photoSide: 'photo down one side',
  columns: 'text columns'
}

const ACCENT_LABEL: Record<AiAccent, string> = {
  none: 'set in black and white',
  label: 'gets its section colour',
  rule: 'gets its section colour and a colour line',
  strap: 'gets its subtitle on a red strap'
}

/** The plan with the art director's changes, and those changes in words; no words = nothing to change. */
function withFixes(plan: PlannedDesign, fixes: AiReviewFixes, news: readonly NewsItem[]): [PlannedDesign, string[]] {
  const name = (id: string): string => `News ${news.find((n) => n.id === id)?.n ?? '?'}`
  const stories = { ...plan.stories }
  const done: string[] = []
  let { leadId, layout } = plan
  if (fixes.lead_id && fixes.lead_id !== leadId && stories[fixes.lead_id]) {
    leadId = fixes.lead_id
    done.push(`${name(leadId)} is the lead now`)
  }
  const wanted = toLayout(fixes.lead_layout)
  if (wanted && wanted !== layout) {
    layout = wanted
    done.push(`lead arranged as ${LAYOUT_LABEL[wanted]}`)
  }
  if (fixes.drop_highlights && stories[leadId]?.highlights?.length) {
    stories[leadId] = { ...stories[leadId]!, highlights: [] }
    done.push('bullet box removed')
  }
  for (const [id, importance] of Object.entries(fixes.importance)) {
    const s = stories[id]
    if (!s || s.importance === importance) continue
    stories[id] = { ...s, importance }
    done.push(`${name(id)} ${importance > s.importance ? 'moved up' : 'moved down'}`)
  }
  for (const [id, headline] of Object.entries(fixes.headline)) {
    const s = stories[id]
    if (!s || s.headline === headline) continue
    stories[id] = { ...s, headline, headlineOptions: [] }
    done.push(`${name(id)} headline: “${headline}”`)
  }
  for (const [id, accent] of Object.entries(fixes.accent ?? {})) {
    const s = stories[id]
    if (!s || (s.accent ?? 'none') === accent) continue
    stories[id] = { ...s, accent }
    done.push(`${name(id)} ${ACCENT_LABEL[accent]}`)
  }
  for (const [id, caption] of Object.entries(fixes.caption ?? {})) {
    const s = stories[id]
    if (!s || (s.caption ?? '') === caption.trim()) continue
    stories[id] = { ...s, caption: caption.trim() }
    done.push(caption.trim() ? `${name(id)} photo caption: “${caption.trim()}”` : `${name(id)} photo caption removed`)
  }
  return [{ ...plan, leadId, layout, stories }, done]
}

interface Checked {
  result: DesignResult
  review: AiReview | null
  changed: string[]
}

/**
 * The AI art director looks at the designed front page with the guidelines. When it asks for
 * changes, the page is designed once more with them — unless the editor has touched it meanwhile.
 */
async function artDirector(result: DesignResult, plan: PlannedDesign | undefined, categoryOf: Record<string, NewsCategory>, news: readonly NewsItem[]): Promise<Checked> {
  const unchanged: Checked = { result, review: null, changed: [] }
  if (!result.review) return unchanged
  const designed = useDocument.getState().doc
  const image = await capturePage(result.review.pageId)
  const review = image ? await reviewPage(image, result.review.page) : null
  if (!review) return unchanged
  if (!plan) return { ...unchanged, review }
  const [fixed, changed] = withFixes(plan, review.fixes, news)
  if (!changed.length || useDocument.getState().doc !== designed || !useDocument.getState().undo()) return { ...unchanged, review }
  const again = await designNews(useDocument.getState().doc.news, categoryOf, fixed, { run: plan.run })
  return { result: again, review, changed }
}

/** What the art director said, for the chat. */
function reviewText({ review, changed }: Checked): string {
  if (!review) return ''
  const by = review.model ? ` (${review.model})` : ''
  const lines = [`The AI art director${by} checked the front page against your guidelines: ${review.score.toFixed(1)}/10.`]
  if (changed.length) lines.push(`I designed it again with its changes: ${changed.join('; ')}.`)
  const open = review.issues.filter((i) => i.severity !== 'low').slice(0, 6)
  if (open.length) lines.push(`${changed.length ? 'What it pointed out' : 'What it would fix'}:\n${open.map((i) => `• ${i.message}`).join('\n')}`)
  return `${lines.join('\n')}\n\n`
}

/** The summary after designing, for the chat. */
function doneText(checked: Checked, plan: PlannedDesign | undefined, undo = 'Ctrl+Z undoes the whole design.'): string {
  const { result } = checked
  const pages = result.pages.length > 1 ? `pages ${result.pages[0]}–${result.pages.at(-1)}` : `page ${result.pages[0]}`
  const spaceNotice = result.spaceDecision?.required
    ? `\n📐 [ఎడిషన్ స్పేస్ బ్యాలెన్సింగ్ నివేదిక]:\n${result.spaceDecision.message}\n` +
      result.spaceDecision.options.map((opt) => `  • ${opt.label}: ${opt.description}`).join('\n') +
      '\n\n'
    : ''
  return (
    `Done! Designed ${stories(result.stories)} on ${pages}. ` +
    (plan?.front?.length ? `The AI chose ${stories(plan.front.length)} for the front page; the rest are inside. ` : '') +
    (result.continued ? `${plural(result.continued, 'long story', 'long stories')} ${result.continued === 1 ? 'continues' : 'continue'} on the next page. ` : '') +
    (result.repeats.length
      ? `${result.repeats.map((r) => `News ${r.n}`).join(', ')} ${result.repeats.length === 1 ? 'was' : 'were'} the same as ` +
        `${result.repeats.map((r) => `News ${r.of}`).join(', ')}, so each is printed once. `
      : '') +
    '\n🎨 [ఎడిటోరియల్ ఆర్ట్ డైరెక్షన్]: అథెంటిక్ బ్లాక్ హెడ్‌లైన్స్, పేజీకి గరిష్టంగా 2 వార్తలకే నిర్దేశిత పాస్టెల్ బ్యాక్‌గ్రౌండ్ రంగులు (మిగిలినవి క్లీన్ వైట్ పేపర్), ఫోటో షేప్స్, పేజీల వారీగా U-Shape & L-Shape టెక్స్ట్ రాపింగ్ వర్తింపజేయబడ్డాయి.\n\n' +
    spaceNotice +
    'Click the designed-news icon (page with a sparkle) next to “News article” to see every designed story — click the pencil on any story you don’t like and fix it with the tools. ' +
    `I’ll watch your edits and learn from them. ${undo}\n\n` +
    reviewText(checked) +
    (result.notes.length ? `Please check:\n${result.notes.map((n) => `• ${n}`).join('\n')}\n\n` : '') +
    'The news list is now clear — your next news starts again from News 1.'
  )
}


/** Editorial styling: section colors applied to category kickers and boxed borders; headlines remain authoritative black. */
function applyMatchingColors(pageIds: readonly string[]): void {
  const wanted = new Set(pageIds)
  useDocument.getState().commit((doc) => ({
    ...doc,
    pages: doc.pages.map((page) => {
      if (!wanted.has(page.id)) return page
      return {
        ...page,
        blocks: page.blocks.map((block) => {
          if (!block.story || !CATEGORIES.includes(block.story.category as NewsCategory)) return block
          const accent = CATEGORY_COLOR[block.story.category as NewsCategory]
          if (block.type === 'shape' && block.story.role === 'panel') {
            // Keep the story background pastel fill intact; stroke with matching pastel border
            if (block.fill) {
              const strokeColor = PASTEL_BORDER_COLORS[block.fill] ?? accent
              return {
                ...block,
                stroke: strokeColor,
                strokeWidth: 1.5
              }
            }
            return block
          }
          if (block.type === 'text') {
            if (block.story.role === 'kicker') {
              return { ...block, style: { ...block.style, color: accent } }
            }
            if (block.story.role === 'headline') {
              // Maintain crisp white ink on solid reverse banners (e.g. red lead banner) and ensure center alignment
              if (block.style.fill && block.style.color === '#ffffff') {
                return { ...block, style: { ...block.style, align: 'center' } }
              }
              // Keep headlines in crisp, authoritative broadsheet black ink and centered
              return { ...block, style: { ...block.style, color: '#111111', fill: null, align: 'center' } }
            }
          }
          return block
        })
      }
    })
  }))
}

function askForColor(typingId: string, done: string, result: DesignResult): void {
  const doc = useDocument.getState().doc
  const pageIds = [...new Set(result.pages)].map((n) => doc.pages[n - 1]?.id).filter((id): id is string => !!id)
  const [, messageId] = useChat.getState().replace(
    typingId,
    { role: 'ai', kind: 'text', text: done },
    {
      role: 'ai',
      kind: 'permission',
      text: 'The page layout is complete. Shall I apply the editorial color theme (section colors on article borders, category labels, and headline accents, keeping clean white paper)?',
      status: 'pending'
    }
  )
  colorSession = messageId ? { messageId, pageIds } : null
}

export async function answerDesign(messageId: string, allow: boolean): Promise<void> {
  const chat = useChat.getState()
  if (chat.busy) return
  chat.update(messageId, (m) => (m.role === 'ai' && m.kind === 'permission' ? { ...m, status: allow ? 'allowed' : 'denied' } : m))
  chat.push({ role: 'me', text: allow ? 'Allow' : 'Deny' })

  if (colorSession?.messageId === messageId) {
    const pages = colorSession.pageIds
    colorSession = null
    if (allow) {
      applyMatchingColors(pages)
      chat.say('Editorial color theme applied: section borders, category labels, and headline accents are highlighted while keeping a clean white newspaper background. Ctrl+Z removes the color pass.')
    } else {
      chat.say('Okay — I kept the completed pages without the additional color theme.')
    }
    return
  }

  if (session) {
    if (session.messageId === messageId) return answerClip(session, allow)
    dropSession()
  }
  if (!allow) {
    chat.say('Okay, I won’t touch the pages. Click “News completed” again whenever you want me to design.')
    return
  }

  let [typingId] = chat.push({ role: 'ai', kind: 'typing' })
  chat.setBusy(true)
  try {
    const news = useDocument.getState().doc.news
    if (!news.length) {
      useChat.getState().replace(typingId!, { role: 'ai', kind: 'text', text: 'All news was removed, so there is nothing to design.' })
      return
    }
    const plan = pending?.ids === newsIds(news) ? pending : undefined
    pending = null
    const categoryOf = buildNewsReport(news, plan?.categoryOf).categoryOf
    const [first] = await Promise.all([designNews(news, categoryOf, plan, { run: plan?.run ?? previewRun }), wait(AI_REPLY_DELAY_MS / 2)])
    if (first.review && useModels.getState().online) {
      typingId = useChat.getState().replace(
        typingId!,
        { role: 'ai', kind: 'text', text: 'Designed. Now the AI art director is looking at the front page…' },
        { role: 'ai', kind: 'typing' }
      )[1]
    }
    const checked = await artDirector(first, plan, categoryOf, news)
    const doc = useDocument.getState().doc
    const pageIds = [...new Set(checked.result.pages)].map((n) => doc.pages[n - 1]?.id).filter((id): id is string => !!id)
    applyMatchingColors(pageIds)
    useChat.getState().replace(typingId!, { role: 'ai', kind: 'text', text: doneText(checked, plan) })
  } catch (err) {
    console.error(err)
    const errMessage = (err as Error)?.message || String(err)
    useChat.getState().replace(typingId!, { role: 'ai', kind: 'text', text: `Sorry, something went wrong while designing: ${errMessage}. The pages were not changed.` })
  } finally {
    useChat.getState().setBusy(false)
  }
}
