import { fitPreferences, readExamples, checkPageBudget, leadProfile, newsValue } from './editionPolicy'
/**
 * Auto-designs news stories onto pages: lead story big at the top, the rest
 * packed into the page columns (skyline packing). Every page is filled before
 * the next one starts: a story that doesn't fit whole into the room left starts
 * there and continues on the next page with "continued" lines. Website lines and
 * repeated text are cleaned out first, and news pasted twice is placed once.
 * Everything lands in one commit, so a single Undo removes the whole design.
 */
import { CATEGORIES, type NewsCategory } from '@/ai/categories'
import { cleanBatch } from '@/ai/cleanNews'
import { useAiMemory, type AiMemory, type StyleKey } from '@/ai/memory'
import { addBlocks, insertPage, updatePage } from '@/editor/model/docOps'
import { columnSpan, makeImage, makeShape, makeText, newPage } from '@/editor/model/defaults'
import type { Block, Doc, ImageBlock, ImageShape, NewsItem, PageSetup, Rect, StoryRole, TextBlock, TextRole, TextStyle } from '@/editor/model/types'
import { finishBatch } from '@/editor/news'
import { COLORFUL, colorfulness, measureColorfulness } from '@/editor/imageColor'
import { rotatedBounds } from '@/editor/model/geometry'
import { analyzePhotos, cutsFace, faceSafeRatios, isSoft, photoInfo } from '@/editor/photoInsight'
import { activeLayerId } from '@/editor/state'
import { scrollPageIntoView } from '@/editor/viewport'
import { uid } from '@/lib/ids'
import { useDesign } from '@/store/designStore'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { useView } from '@/store/viewStore'
import { useReporters } from '@/store/reportersStore'
import {
  BASE_WIDTH,
  BREAKING_IMPORTANCE,
  BREAKING_RED,
  DECK_INK,
  RULE_COLOR,
  bullets,
  CATEGORY_COLOR,
  LABEL_NEUTRAL,
  captionStyle,
  deckStyle,
  strapStyle,
  fitSize,
  headlineLook,
  highlightsStyle,
  MAJOR_TIER,
  splitHeadline,
  condenseHeadline,
  DAILY_BROADSHEET_PROFILE,
  isApprovedHeadlineColor,
  isApprovedHeadlineFont,
  ART_DIRECTOR_PALETTE,
  NEWSPAPER_PASTEL_TINTS,
  PASTEL_BORDER_COLORS
} from './paperStyle'
import { charsAbove, ensureFonts, measureLineWidth, measureText, textOverflow } from './textMeasure'
import { createMastheadBlocks, createFolioBlocks, MASTHEAD_HEIGHT, FOLIO_HEIGHT, HEADER_LOGO_ASSET_ID, useHeaderStore } from '@/header'

const STORY_GAP = 22
const INNER_GAP = 8
const HEADLINE_MAX = 180
/** Smallest piece of story text worth starting on a page (≈ 3 lines). */
const MIN_BODY = 60
/** A story taller than this share of the page gets more columns. */
const WIDEN_AT = 0.6
/** A story that doesn't fit whole starts in any gap with room for this many lines of its text. */
const START_LINES = 4
/** Size of that subheading, as a share of a normal headline. */
const JUMP_HEAD_SCALE = 0.7
/** Stories on the front page (lead included) when the AI didn't choose them; the rest of each continues inside. */
const FRONT_STORIES = 9
/** The AI's first-choice headline wins over an alternative that fits only this much better. */
const HEADLINE_FIRST_BONUS = 0.03
/** Thickness of the colour line over a story the AI gave a "rule" accent (at broadsheet width). */
const ACCENT_RULE = 3
/** A caption sits this close under its photo, so the two read as one. */
const CAPTION_GAP = 4
/** A portrait in a circle in a one-column story is this share of the column wide. */
const CIRCLE_SHARE = 0.75
/** Share of the spare room on a front-page column a story gets, by its clip. */
const CLIP_WEIGHT = { large: 3, medium: 2, small: 1 } as const
/** Height of the lead on the front page, as a share of the page… */
const LEAD_SHARE = 0.5
/** …growing up to this share when its headline, deck, photo and highlights need it. */
const LEAD_MAX_SHARE = 0.72
/** Lines of text the lead shows on the front page at least. */
const LEAD_MIN_LINES = 10
/** A front-page story shows at least this many lines of text before "continued on page N". */
const FRONT_MIN_LINES = 4
/** Stories at least this important (or the lead) get a deck band when the AI wrote one. */
const DECK_IMPORTANCE = 7
/** Lines of a subtitle: 2, or 3 for the lead and major stories. */
const DECK_LINES = 2
const DECK_MAX_LINES = 3
/** The subtitle sits this much closer to its headline, and this much further from what follows. */
const DECK_GAP = 4
/** Colour accents a page takes before further section labels go neutral (breaking/lead accents, fact boxes, colourful photos, label colours). */
const PAGE_ACCENTS = 4
/** A photo is shown at most this many times its own pixel width (page units are CSS pixels, 1/96 inch). */
const MAX_UPSCALE = 1.25
/** A soft (blurry) photo is never enlarged, and is shown at most this share of its pixel width. */
const SOFT_UPSCALE = 0.75
/** Tallest photo frame (height ÷ width) a story's photo gets, and how tall it may go to keep faces whole. */
const PHOTO_RATIO_MAX = 1.2
/** An empty strip at a column's foot shorter than this is normal breathing space. */
const FOOT_SLACK = 12
/** To close an empty foot, each gap between the stories above opens by at most this much. */
const MAX_GAP_OPEN = 12
/** An empty foot taller than this share of the page is reported to the editor. */
const EMPTY_FOOT = 0.06
const MM_PER_PX = 25.4 / 96
/** Lead text shorter than this can't fill the three text frames of the classic lead. */
const SHORT_LEAD = 900
/** Front pages with this many stories or fewer give the lead the full page width. */
const WIDE_LEAD_STORIES = 3
/** Only a long read (characters) in a feature section opens with a big first letter; hard news never does. */
const LONG_READ = 2500
const FEATURE_CATEGORIES: ReadonlySet<NewsCategory> = new Set(['movies', 'health', 'education', 'technology', 'agriculture'])
/** Telugu virama: a first letter that is a conjunct may be cut apart by the drop cap. */
const VIRAMA = '\u0c4d'

/**
 * How the front-page lead is arranged under (or over) its headline:
 * - classic: text | photos | text, like Eenadu's big stories
 * - photoTop: headline, a wide photo across the story, then the text in columns
 * - photoFirst: the photo on top, the headline under it, then the text
 * - photoSide: the photo (and highlights) down one side, the text beside and under it
 * - columns: no photo — the text in columns, highlights in a side column
 */
export type LeadLayout = 'classic' | 'photoTop' | 'photoFirst' | 'photoSide' | 'columns'
export const LEAD_LAYOUTS: readonly LeadLayout[] = ['classic', 'photoTop', 'photoFirst', 'photoSide', 'columns']

let designRuns = 0

function hash(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return h >>> 0
}

const jumpTo = (page: number): string => `(మిగతా ${page}వ పేజీలో...)`
const jumpFrom = (page: number): string => `${page}వ పేజీ తరువాయి`

const typeSettings = {
  compact: { delta: -1, lineHeight: 1.36, paragraphSpacing: 2 },
  balanced: { delta: -0.5, lineHeight: 1.41, paragraphSpacing: 3 },
  open: { delta: 1, lineHeight: 1.53, paragraphSpacing: 6 },
  large: { delta: 2, lineHeight: 1.53, paragraphSpacing: 6 },
  feature: { delta: 4, lineHeight: 1.58, paragraphSpacing: 6 }
}
export type Density = 'standard' | keyof typeof typeSettings
export interface DesignResult {
  density?: Density
  faults?: number
  trials?: { density: string; pages: number; faults: number; slack: number }[]
  stories: number
  /** 1-based page numbers that received stories. */
  pages: number[]
  /** Stories too long for one page, continued on the next. */
  continued: number
  /** News pasted twice and placed once: news number of the copy and of the one kept. */
  repeats: { n: number; of: number }[]
  /** Problems the final page still has (cut faces, soft or enlarged photos, empty space), for the editor. */
  notes: string[]
  /** The first designed page and its measurements in words, for the art director's check. */
  review: { pageId: string; page: string } | null
  /** The run whose choices (lead side, photo first…) the later steps of a clip-by-clip design repeat. */
  run?: number
  /** Layout step: the front page's clips, in the order they are designed. */
  clips?: FrontClip[]
  /** Clip step: the story's blocks (not yet on the page), how many arrangements it has, and the text that goes inside. */
  fill?: { blocks: Block[]; variants: number; rest: FrontRest | null } | null
  /** Detailed 2D remaining space and slack analytics for each page across the edition. */
  spaceReports?: PageSpaceReport[]
  /** Interactive decision proposal for the editor when the final page is underfilled. */
  spaceDecision?: EditionSpaceDecision | null
}

export interface PageSpaceReport {
  pageN: number
  pageId: string
  totalHeight: number
  usedHeight: number
  slackHeight: number
  emptyPercentage: number
  columnFeetMm: number[]
  unfilledColumns: number
}

export interface EditionSpaceDecision {
  required: boolean
  lastPageN: number
  emptyPercentage: number
  message: string
  suggestedAction: 'compact_pages' | 'expand_images' | 'add_news' | 'keep_compact'
  options: Array<{
    id: 'compact_pages' | 'expand_images' | 'add_news' | 'keep_compact'
    label: string
    description: string
  }>
}

/** One story's box on the front page, drawn empty first so the editor can move or resize it. */
export interface FrontClip {
  newsId: string
  n: number
  headline: string
  lead: boolean
  x: number
  y: number
  w: number
  h: number
}

/** A front-page story's text that continues inside, and its "(continued on page N)" block. */
export interface FrontRest {
  body: string
  jumpId: string
}

/**
 * Clip-by-clip design of the front page. `layout`: only plan the clips. `clip`: design one story to
 * fill its clip (`variant` > 0 = another arrangement). `inside`: the front page is done; design the
 * continued parts and the other stories on the following pages. Only `inside` changes the document.
 */
export interface DesignSteps {
  density?: Density
  run?: number
  /** Measures and lays out the whole edition without changing the document. */
  dryRun?: boolean
  layout?: boolean
  clip?: { newsId: string; pageId: string; x: number; y: number; w: number; h: number; variant: number }
  inside?: { pageId: string; front: { newsId: string; rest: FrontRest | null }[] }
}

export type EditionMode = 'lead_dominant' | 'image_led' | 'balanced'
export type CompositionType = 'lead' | 'secondary' | 'feature' | 'image_led' | 'brief' | 'sidebar' | 'strip'
export type ImageTreatment = 'full_width' | 'side_by_side' | 'hero_with_companions' | 'collage_grid' | 'inset_portrait' | 'l_shape' | 'u_shape' | 'none'

/** What the AI server decided for each story (see planNews). */
export interface DesignPlan {
  leadId: string
  /** The AI's choice of lead arrangement; used when the lead's photos suit it. */
  layout?: LeadLayout | null
  editionMode?: EditionMode
  intentNotes?: string[]
  /** The stories the AI put on the front page, most prominent first; empty = FRONT_STORIES by importance. */
  front?: string[]
  stories: Record<
    string,
    {
      importance: number
      headline: string
      area: number | null
      text?: string
      jumpHead?: string
      repeatOf?: string | null
      deck?: string
      highlights?: string[]
      clip?: Clip | null
      /** Shorter and longer headlines in the same style; each story prints the one that fits its space. */
      headlineOptions?: string[]
      /** The AI's outline for the photo; a circle (a portrait) is printed small with the text wrapped around it. */
      photoShape?: ImageShape
      accent?: Accent
      /** "Breaking"-style label printed white on red; empty for almost every story. */
      tag?: string
      /** One line under the photo: who, what, where. */
      caption?: string
      composition?: CompositionType
      imageTreatment?: ImageTreatment
      layoutIntent?: string
      columnsRecommended?: number | null
    }
  >
}

/** Space a front-page story gets, as the AI judged it. */
export type Clip = 'large' | 'medium' | 'small'

/**
 * The AI's colour for a story: none, its house-colour section label, the label and a colour line
 * over the story, or its subtitle as Eenadu's strap (white on a red band under the headline).
 */
export type Accent = 'none' | 'label' | 'rule' | 'strap' | 'highlight' | 'reverse_banner'

/** Layout is deliberately colour-neutral; the separate final colour pass needs editor approval. */
function neutralBlocks(blocks: readonly Block[]): Block[] {
  return blocks.map((block) => {
    if (!block.story) return block
    if (block.story.newsId === '__masthead__' || block.story.newsId?.startsWith('__folio_')) return block
    if (block.type === 'shape') {
      if (block.story.role === 'panel') return { ...block, fill: block.fill ?? null, stroke: block.stroke ?? RULE_COLOR, strokeWidth: block.strokeWidth ?? 1 }
      return block.story.role === 'accent' ? { ...block, fill: LABEL_NEUTRAL } : block
    }
    if (block.type !== 'text') return block
    switch (block.story.role) {
      case 'headline':
      case 'eyebrow': {
        if (block.style.fill && block.style.color === '#ffffff') return block
        return { ...block, style: { ...block.style, color: '#111111', fill: null, align: 'center' } }
      }
      case 'highlights':
        return { ...block, style: { ...block.style, color: '#111111', fill: null, bulletColor: LABEL_NEUTRAL } }
      case 'kicker':
      case 'tag':
        return { ...block, style: { ...block.style, color: LABEL_NEUTRAL, fill: null } }
      case 'deck':
        return { ...block, style: { ...block.style, color: DECK_INK, fill: null } }
      case 'jump':
        return { ...block, style: { ...block.style, color: LABEL_NEUTRAL, fill: null } }
      default:
        return block
    }
  })
}

interface Story {
  item: NewsItem
  category: NewsCategory
  headline: string
  /** The headline as printed: small lead-in line (may be empty) and the big main line. */
  eyebrow: string
  main: string
  body: string
  importance: number
  /** Share of the page this kind of story gets in the reference papers. */
  area: number | null
  deck: string
  highlights: string[]
  /** The photo goes above the headline instead of under it. */
  photoFirst: boolean
  /** Headline loudness, 0 (small) to MAJOR_TIER: from importance and rank, so the page has rhythm. */
  tier: number
  clip: Clip | null
  /** Short subheading where the story continues inside; empty = print the same headline again. */
  jumpHead: string
  /** The AI's other headlines, split like `eyebrow`/`main`; header() prints whichever fits best. */
  options: { eyebrow: string; main: string }[]
  /** Outline of the photo, checked against the photo itself before the layout (see designNews). */
  shape: ImageShape
  accent: Accent
  tag: string
  caption: string
  composition: CompositionType
  imageTreatment: ImageTreatment
  layoutIntent: string
  columnsRecommended: number | null
  hasBullets?: boolean
}

/** The headline the reporter wrote: a short first line followed by more lines. */
function ownHeadline(text: string): { headline: string; body: string } | null {
  const lines = text.trim().split(/\n+/).map((l) => l.trim()).filter(Boolean)
  if (lines.length > 1 && lines[0]!.length <= 260) {
    return { headline: lines[0]!, body: lines.slice(1).join('\n') }
  }
  return null
}

/** First line (if the story has several) or first complete sentence becomes the headline without mid-sentence truncation. */
function splitStory(text: string): { headline: string; body: string } {
  const clean = text.trim()
  const own = ownHeadline(clean)
  if (own) return own
  if (clean.length <= HEADLINE_MAX) return { headline: clean, body: '' }
  // Look for first complete sentence (. ! ? ।) up to 240 chars:
  const sentence = clean.match(/^(.{10,240}?[.!?।])(?:\s+|$)/s)
  if (sentence) {
    return { headline: sentence[1]!.trim(), body: clean.slice(sentence[0]!.length).trim() }
  }
  // Look for clause break (.. or - or —) up to 200 chars:
  const clause = clean.match(/^(.{15,200}?)(?:\.{2,}|[-–—])(?:\s+|$)/s)
  if (clause) {
    return { headline: clause[1]!.trim(), body: clean.slice(clause[0]!.length).trim() }
  }
  // Otherwise, cleanly find word boundary around HEADLINE_MAX without slicing words:
  const cut = clean.slice(0, HEADLINE_MAX)
  const space = cut.lastIndexOf(' ')
  const headText = (space > 30 ? cut.slice(0, space) : cut).trim()
  return { headline: `${headText}.`, body: clean.slice(headText.length).trim() }
}

/** The AI's newspaper headline replaces the website's; without one, the first line is the headline. */
function makeStory(item: NewsItem, category: NewsCategory, planned?: DesignPlan['stories'][string]): Story {
  const text = item.text.trim()
  const userHeadline = item.headline?.trim()
  const userDeck = item.deck?.trim()

  const own = ownHeadline(text)
  // Without an AI model the server's "headline" is just the start of the text.
  const written = planned?.headline && !text.startsWith(planned.headline) ? planned.headline : ''
  const parts = userHeadline
    ? { headline: userHeadline, body: text }
    : written
      ? { headline: written, body: own?.body ?? text }
      : (own ?? splitStory(text))

  const condensed = condenseHeadline(parts.headline)
  const chosen = splitHeadline(condensed)
  parts.headline = chosen.eyebrow ? `${chosen.eyebrow}: ${chosen.main}` : chosen.main
  const options = (planned?.headlineOptions ?? [])
    .map((opt) => splitHeadline(condenseHeadline(opt)))
    .filter((o) => o.main && o.main !== chosen.main)
  const importance = planned?.importance ?? newsValue(parts.headline, parts.body)
  const composition: CompositionType = planned?.composition ?? (
    importance >= 8
      ? (item.images.length >= 2 || category === 'movies' || category === 'sports' ? 'feature' : 'secondary')
      : importance <= 3
        ? 'brief'
        : 'secondary'
  )
  const imageTreatment: ImageTreatment = planned?.imageTreatment ?? (
    item.images.length >= 4 ? 'collage_grid' :
    item.images.length === 3 ? 'hero_with_companions' :
    item.images.length === 2 ? 'side_by_side' :
    item.images.length === 1 ? (planned?.photoShape === 'circle' ? 'inset_portrait' : 'full_width') :
    'none'
  )
  return {
    item,
    category,
    importance,
    area: planned?.area ?? null,
    ...parts,
    ...chosen,
    deck: userDeck || (planned?.deck?.trim() ?? ''),
    highlights: planned?.highlights?.filter((h) => h.trim()) ?? [],
    photoFirst: false,
    tier: 1,
    clip: planned?.clip ?? inferClip(importance),
    jumpHead: planned?.jumpHead?.trim() ?? '',
    options,
    shape: (item.images.length && planned?.photoShape) || 'rectangle',
    // A general story has no section colour; the red strap, highlight panel or reverse banner isn't a section colour.
    accent: category === 'general' && planned?.accent !== 'strap' && planned?.accent !== 'highlight' && planned?.accent !== 'reverse_banner' ? 'none' : (planned?.accent ?? 'none'),
    tag: planned?.tag?.trim() ?? '',
    caption: item.images.length ? (planned?.caption?.trim() ?? '') : '',
    composition,
    imageTreatment,
    layoutIntent: planned?.layoutIntent ?? 'standard',
    columnsRecommended: planned?.columnsRecommended ?? null,
    hasBullets: false
  }
}

/**
 * Extracts 4 to 7 concise, readable bullet points from a Telugu/English news story.
 * Matches authentic broadsheet highlight boxes (ముఖ్యాంశాలు / ప్రధానాంశాలు).
 */
export function extractStoryBullets(story: Story): string[] {
  if (story.highlights && story.highlights.length >= 3) {
    return story.highlights.slice(0, 4)
  }
  const cleanBody = (story.body || story.item.text || '').trim()
  if (!cleanBody) return []

  // 1. Check if the text already contains bullet points or list items:
  const lines = cleanBody.split(/\n+/).map((l) => l.trim()).filter(Boolean)
  const explicitBullets = lines
    .filter((l) => /^[•■●▶►▪\-*]|\d+[\.)]\s*/.test(l))
    .map((l) => l.replace(/^[•■●▶►▪\-*]|\d+[\.)]\s*/, '').trim())
    .filter((l) => l.length >= 8 && l.length <= 160)

  if (explicitBullets.length >= 3) {
    return explicitBullets.slice(0, Math.min(4, explicitBullets.length))
  }

  // 2. Otherwise split into sentences by full stops (. ! ? ।):
  const rawSentences = cleanBody
    .split(/(?<=[.!?।])\s+|\n+/)
    .map((s) => s.trim().replace(/^[•■●▶►▪\-*]\s*/, ''))
    .filter((s) => s.length >= 10 && s.length <= 150)

  if (rawSentences.length >= 3) {
    return rawSentences.slice(0, Math.min(4, Math.max(3, rawSentences.length)))
  }

  // 3. Fallback: clauses / lines
  if (lines.length >= 2) {
    return lines.slice(0, Math.min(4, lines.length))
  }
  return [story.main || 'ప్రధానాంశాల నివేదిక']
}

/**
 * Headline tiers: the top quarter of the stories (by importance, then length) major, then
 * important, normal and small — never higher than the AI's importance allows.
 */
/** When the AI omitted clip, importance still says how much of the page the story should take. */
function inferClip(importance: number): Clip | null {
  if (!importance) return null
  if (importance >= 8) return 'large'
  if (importance <= 3) return 'small'
  return 'medium'
}

function assignTiers(stories: Story[]): void {
  const [lead, ...rest] = stories
  if (lead) lead.tier = MAJOR_TIER
  const ranked = [...rest].sort((a, b) => b.importance - a.importance || b.item.text.length - a.item.text.length)
  ranked.forEach((s, i) => {
    const place = i / ranked.length
    const byRank = place < 0.25 ? 3 : place < 0.55 ? 2 : place < 0.8 ? 1 : 0
    const byImportance = s.importance >= 8 ? 3 : s.importance >= 6 ? 2 : s.importance >= 4 ? 1 : 0
    s.tier = Math.min(MAJOR_TIER, s.importance ? Math.min(byRank, byImportance) : byRank)
    // The headline matches the clip the AI gave the story.
    if (s.clip === 'large') s.tier = Math.max(s.tier, 2)
    if (s.clip === 'small') s.tier = Math.min(s.tier, 1)
  })
}

/**
 * Authentic Telugu broadsheet editorial art direction:
 * Injects visual hierarchy, section accent banners, soft background tint panels,
 * diverse cutout photo shapes, and L/U-shape wrap intents across stories.
 */
function applyEditorialArtDirection(stories: Story[], columns = 6, run = 0, frontLimit = FRONT_STORIES): void {
  if (!stories.length) return
  const [lead, ...others] = stories

  // 1. Lead story styling:
  if (lead) {
    lead.tier = MAJOR_TIER
    if (lead.accent === 'none') {
      if (lead.deck) {
        lead.accent = 'strap' // Eenadu white-on-red band under headline
      } else if (lead.importance >= 7 || lead.category === 'sports' || lead.category === 'movies') {
        lead.accent = 'reverse_banner' // Solid category-colored banner with white text
      } else {
        lead.accent = 'rule' // Section rule line over headline
      }
    }
    if (!lead.tag && lead.importance >= 8) {
      lead.tag = 'ప్రత్యేకం'
    }
  }

  // 2. Feature / highlight panel:
  // In Telugu papers, at least one prominent secondary feature on the front page
  // and at least one story on inside pages gets a tinted background panel (CATEGORY_TINT):
  const frontOthers = stories.slice(1, frontLimit)
  const insideStories = stories.slice(frontLimit)

  // Guarantee secondary features on the front page get tinted boxes (e.g. Light Blue & Light Green):
  const frontTarget = Math.min(2, Math.max(1, frontOthers.length))
  let frontBoxed = frontOthers.filter((s) => s.layoutIntent === 'boxed').length
  if (frontBoxed < frontTarget && frontOthers.length > 0) {
    for (const candidate of frontOthers) {
      if (candidate.accent !== 'reverse_banner' && candidate.layoutIntent !== 'boxed') {
        candidate.layoutIntent = 'boxed'
        frontBoxed++
        if (frontBoxed >= frontTarget) break
      }
    }
  }

  // Inside stories preference for boxed panels (at most 2 per page will receive pastel panels):
  if (insideStories.length > 0) {
    for (let i = 0; i < insideStories.length; i += 3) {
      const group = insideStories.slice(i, i + 3)
      if (!group.some((s) => s.layoutIntent === 'boxed')) {
        const candidate =
          group.find(
            (s) =>
              s.category === 'business' ||
              s.category === 'health' ||
              s.category === 'education' ||
              s.category === 'sports' ||
              s.category === 'movies' ||
              s.category === 'agriculture' ||
              s.importance >= 6
          ) ?? group[0]!
        candidate.layoutIntent = 'boxed'
      }
    }
  }

  // 3. Reverse banner for a secondary visual story if lead does not already have reverse_banner:
  const hasReverse = stories.some((s) => s.accent === 'reverse_banner')
  if (!hasReverse && others.length >= 2) {
    const visual = others.find((s) => s.accent === 'none' && (s.category === 'sports' || s.category === 'movies' || s.category === 'politics') && s.importance >= 6)
    if (visual) visual.accent = 'reverse_banner'
  }

  // 4. Image shapes variety:
  // Assign distinctive editorial cutout shapes (arch, rounded, circle, oval) across stories:
  for (const s of stories) {
    if (s.item.images.length === 0) continue
    if (s.shape && s.shape !== 'rectangle') continue
    if (s === lead) {
      s.shape = s.category === 'movies' || s.category === 'sports' ? 'rounded' : 'rectangle'
    } else if (s.category === 'movies' || s.category === 'health' || s.category === 'agriculture') {
      s.shape = s.item.n % 2 === 0 ? 'arch' : 'rounded'
    } else if (s.category === 'business' || s.category === 'politics' || s.importance >= 7) {
      s.shape = s.body.length < 250 ? 'circle' : 'rounded'
    } else {
      s.shape = s.item.n % 3 === 0 ? 'rounded' : 'rectangle'
    }
  }

  // 5. Paragraph wrap shapes (U-shape and L-shape distribution across pages):
  // User requirements:
  // - Page 1: BOTH an L-shape paragraph and a U-shape paragraph.
  //   IMPORTANT: "every time lead news ni U shape vadu change avvali every time lead news U shape ante fixed layout la untadi kada idi okati change cheyu page 1 lo ea news aina sare lead news ani fixed ga pettodu ra"
  //   Lead news is NOT rigidly fixed to U-shape! Any news on Page 1 can get U-shape, and another gets L-shape!
  //   The shapes rotate and vary across design runs and stories so the layout stays fresh and authentic.
  // - Page 2: ONLY U-shape paragraph (Even pages: U-shape only).
  // - Page 3: ONLY L-shape paragraph (Odd pages >= 3: L-shape only).
  // - Remaining pages alternate: Even pages -> U-shape; Odd pages -> L-shape.

  const frontStoriesWithImages = [lead, ...frontOthers].filter((s): s is Story => !!s && s.item.images.length > 0)

  if (frontStoriesWithImages.length === 1) {
    const s = frontStoriesWithImages[0]!
    s.photoFirst = false
    s.layoutIntent = 'u_shape'
    s.columnsRecommended = Math.max(2, Math.min(columns, s === lead ? Math.round((columns * 2) / 3) : 3))
    // Also assign L-shape to another front story (without image) so Page 1 always has BOTH U and L:
    const otherFront = frontOthers.find((o) => o !== s)
    if (otherFront) {
      otherFront.layoutIntent = 'l_shape'
      otherFront.columnsRecommended = 2
    }
  } else if (frontStoriesWithImages.length >= 2) {
    // Both U-shape and L-shape on Page 1.
    const uIndex = (run + 1) % frontStoriesWithImages.length
    let lIndex = run % frontStoriesWithImages.length
    if (lIndex === uIndex) {
      lIndex = (uIndex + 1) % frontStoriesWithImages.length
    }

    frontStoriesWithImages.forEach((s, idx) => {
      s.photoFirst = false
      if (idx === uIndex) {
        s.layoutIntent = 'u_shape'
        s.columnsRecommended = Math.max(2, Math.min(columns, s === lead ? Math.round((columns * 2) / 3) : 3))
      } else if (idx === lIndex) {
        s.layoutIntent = 'l_shape'
        s.columnsRecommended = 2
      } else {
        s.layoutIntent = 'standard'
      }
    })
  } else if (frontOthers.length > 0) {
    // No images on front page: assign L-shape (without image) to a front story
    frontOthers[0]!.layoutIntent = 'l_shape'
    frontOthers[0]!.columnsRecommended = 2
  }

  // Inside stories: Alternate between U-shape (even pages: Page 2, Page 4...)
  // and L-shape (odd pages >= 3: Page 3, Page 5...).
  // L-shape can be with image OR without image!
  if (insideStories.length > 0) {
    for (let i = 0; i < insideStories.length; i += 3) {
      const pageGroup = insideStories.slice(i, i + 3)
      const pageN = 2 + Math.floor(i / 3)
      if (pageN % 2 === 0) {
        // Even page (Page 2, 4...): ONLY U-shape for story with image
        const imgStory = pageGroup.find((s) => s.item.images.length > 0)
        if (imgStory) {
          imgStory.photoFirst = false
          imgStory.layoutIntent = 'u_shape'
          imgStory.columnsRecommended = Math.min(3, columns)
        }
      } else {
        // Odd page (Page 3, 5...): ONLY L-shape! (WITH or WITHOUT image)
        const candidate = pageGroup.find((s) => s.item.images.length > 0) ?? pageGroup[0]
        if (candidate) {
          candidate.photoFirst = false
          candidate.layoutIntent = 'l_shape'
          candidate.columnsRecommended = 2
        }
      }
    }
  }

  // 6. Guarantee at least ONE bullet points news story on EVERY page:
  // User requirement: "see this ila bullets points tho oka news aina ravali ra any page"
  // Page 1:
  const frontBulletStory = frontOthers.find((s) => s.layoutIntent === 'l_shape') ?? frontOthers[frontOthers.length - 1]
  if (frontBulletStory) {
    frontBulletStory.hasBullets = true
    frontBulletStory.highlights = extractStoryBullets(frontBulletStory)
  }

  // Inside pages:
  for (let i = 0; i < insideStories.length; i += 3) {
    const pageGroup = insideStories.slice(i, i + 3)
    const bulletCandidate = pageGroup.find((s) => s.layoutIntent === 'l_shape') ?? pageGroup[pageGroup.length - 1]
    if (bulletCandidate) {
      bulletCandidate.hasBullets = true
      bulletCandidate.highlights = extractStoryBullets(bulletCandidate)
    }
  }
}

/** Widest a photo may be shown without enlarging it too much; a soft photo is kept smaller (unknown size: no limit). */
function photoMaxW(assetId: string): number {
  const w = useDocument.getState().assets[assetId]?.w
  return w ? w * (isSoft(assetId) ? SOFT_UPSCALE : MAX_UPSCALE) : Infinity
}

/**
 * Lead arrangements that suit the lead's photos and length, best first. `photoW` is how wide
 * each photo is shown in an arrangement: a photo too small for the big ones gets a smaller slot.
 */
function leadLayouts(story: Story, photoW: (layout: LeadLayout) => number): LeadLayout[] {
  const photos = story.item.images.slice(0, 2)
  const short = story.body.length < SHORT_LEAD
  if (!photos.length) return short ? ['columns'] : ['columns', 'classic']
  let fits: LeadLayout[]
  if (photos.length > 1) {
    fits = short ? ['classic', 'photoTop', 'photoFirst', 'photoSide'] : ['classic', 'photoTop', 'photoFirst', 'photoSide']
  } else {
    const asset = useDocument.getState().assets[photos[0]!]
    const aspect = asset?.w && asset.h ? asset.w / asset.h : 1.5
    fits =
      aspect >= 1.35
        ? ['classic', 'photoTop', 'photoFirst', 'photoSide']
        : aspect < 0.95
          ? ['classic', 'photoSide']
          : ['classic', 'photoSide', 'photoTop']
    if (short) fits = fits.filter((l) => l !== 'classic')
  }
  if (story.layoutIntent === 'l_shape' && !fits.includes('photoSide')) {
    fits.push('photoSide')
  }
  const sharp = fits.filter((l) => photos.every((id) => photoW(l) <= photoMaxW(id)))
  return sharp.length ? sharp : [fits.reduce((a, b) => (photoW(b) < photoW(a) ? b : a))]
}

/**
 * With a plan: its lead, then its front page in the AI's order, then the most important first.
 * Offline: stable news-value order, with submission order breaking ties.
 */
function orderStories(stories: Story[], plan?: DesignPlan): Story[] {
  if (plan) {
    const lead = stories.find((s) => s.item.id === plan.leadId) ?? stories.reduce((a, b) => (b.importance > a.importance ? b : a))
    const front = plan.front ?? []
    const place = (s: Story): number => (front.includes(s.item.id) ? front.indexOf(s.item.id) : front.length)
    const rest = stories
      .filter((s) => s !== lead)
      .sort(
        (a, b) =>
          place(a) - place(b) ||
          b.importance - a.importance ||
          CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) ||
          b.item.text.length - a.item.text.length
      )
    return [lead, ...rest]
  }
  return [...stories].sort((a, b) => b.importance - a.importance)
}

/**
 * Longest start of `text` (cut between words) that fits a `maxH` tall frame `w`
 * wide, and the rest. The cut is found on a one-column layout (a frame with n
 * balanced columns holds about n columns' worth of lines), then verified.
 */
function splitToFit(text: string, style: TextStyle, w: number, maxH: number): [string, string] {
  const cols = Math.max(1, style.columns)
  const pad = style.padding
  const lineH = style.fontSize * style.lineHeight
  const lines = Math.floor((maxH - 2 * pad + 2) / lineH)
  if (lines < 1) return ['', text]
  const colW = (w - 2 * pad - (cols - 1) * style.columnGap) / cols
  let cut = charsAbove(text, style, colW + 2 * pad, pad + cols * lines * lineH)
  if (cut >= text.length) {
    if (measureText(text, style, w) <= maxH) return [text.trim(), '']
    cut = text.length - 1
  }
  for (let tries = 0; tries < 8; tries++) {
    let end = cut
    while (end > 0 && !/\s/.test(text[end]!)) end--
    if (end <= 0) return ['', text]
    const head = text.slice(0, end).trim()
    if (measureText(head, style, w) <= maxH) {
      const full = fillFrom(text, style, w, maxH, end)
      return [text.slice(0, full).trim(), text.slice(full).trim()]
    }
    cut = Math.floor(end * 0.96)
  }
  return ['', text]
}

/** Longest start of `text` (cut between words, at least `fits` long) that fits — so no frame ends lines short. */
function fillFrom(text: string, style: TextStyle, w: number, maxH: number, fits: number): number {
  if (measureText(text, style, w) <= maxH) return text.length
  let lo = fits
  let hi = text.length
  while (hi - lo > 1) {
    const half = Math.floor((lo + hi) / 2)
    let mid = half
    while (mid < hi && !/\s/.test(text[mid]!)) mid++
    if (mid >= hi) {
      mid = half
      while (mid > lo && !/\s/.test(text[mid]!)) mid--
      if (mid <= lo) break
    }
    if (measureText(text.slice(0, mid).trim(), style, w) <= maxH) lo = mid
    else hi = mid
  }
  return lo
}

export type TextWrapMode = 'none' | 'u_shape' | 'l_shape' | 'inset'

/** Story blocks stacked top to bottom (y relative to the part's top). */
interface Part {
  blocks: Block[]
  height: number
  /** A story's own top (not a "continued" heading): its text opens with the small title run in. */
  opens?: boolean
  wrapMode?: TextWrapMode
}

/** The story text opens naturally without duplicate headline phrases. */
const runIn = (_story: Story, _top: Part): string => ''

type RoleStyles = Record<StyleKey, TextStyle>

/** Look of each story part governed by the publication profile, with verified memory safeguards. */
function roleStyles(setup: PageSetup, memory: AiMemory): RoleStyles {
  const profile = DAILY_BROADSHEET_PROFILE
  const defaults: RoleStyles = {
    kicker: {
      ...baseStyle(setup, 'section'),
      fontFamily: profile.kicker.fontFamily,
      bold: profile.kicker.bold,
      fontSize: profile.kicker.fontSize,
      color: profile.kicker.color
    },
    leadHeadline: {
      ...baseStyle(setup, 'headline'),
      fontFamily: profile.leadHeadline.fontFamily,
      bold: profile.leadHeadline.bold,
      fontSize: profile.leadHeadline.fontSize,
      lineHeight: Math.max(profile.leadHeadline.lineHeight, 1.2),
      padding: Math.max(baseStyle(setup, 'headline').padding, 4),
      color: profile.leadHeadline.color,
      align: 'center'
    },
    headline: {
      ...baseStyle(setup, 'headline'),
      fontFamily: profile.standardHeadline.fontFamily,
      bold: profile.standardHeadline.bold,
      fontSize: profile.standardHeadline.fontSize,
      lineHeight: Math.max(profile.standardHeadline.lineHeight, 1.2),
      padding: Math.max(baseStyle(setup, 'headline').padding, 4),
      color: profile.standardHeadline.color,
      align: 'center'
    },
    // Set tight, like a daily broadsheet.
    body: {
      ...baseStyle(setup, 'body'),
      fontFamily: profile.body.fontFamily,
      fontSize: 14,
      lineHeight: 1.45,
      paragraphSpacing: 4,
      align: 'left',
      color: profile.body.color
    }
  }

  // Precedence: Mandatory Safeguards > Publication Profile > Story Role > Valid Preferences > Inferred Memory
  for (const key of Object.keys(defaults) as StyleKey[]) {
    const mem = memory.styles[key]
    if (!mem) continue
    const safeMem = { ...mem }
    if (key === 'headline' || key === 'leadHeadline') {
      if (safeMem.fontFamily && !isApprovedHeadlineFont(safeMem.fontFamily)) {
        delete safeMem.fontFamily
      }
      if (safeMem.color && !isApprovedHeadlineColor(safeMem.color)) {
        delete safeMem.color
      }
    }
    defaults[key] = { ...defaults[key], ...safeMem }
  }
  return defaults
}

const baseStyle = (setup: PageSetup, role: TextRole): TextStyle => makeText(role, setup, { x: 0, y: 0, layerId: '' }).style

interface BuildContext {
  setup: PageSetup
  layerId: string
  styles: RoleStyles
  memory: AiMemory
  /** Page width ÷ broadsheet width: headline sizes follow the paper size. */
  scale: number
  /** Look of the subtitle's letters. */
  subtitle: TextStyle
}

/** A feature lead long enough to open with a big first letter, whose first letter renders whole (no dateline, no conjunct). */
function dropCapFits(story: Story): boolean {
  if (!FEATURE_CATEGORIES.has(story.category) || story.importance >= BREAKING_IMPORTANCE || story.body.length < LONG_READ) return false
  const text = story.body.trimStart()
  if (/^[^.!?\n:]{2,30}:\s/.test(text)) return false
  const first = new Intl.Segmenter('te', { granularity: 'grapheme' }).segment(text)[Symbol.iterator]().next().value?.segment ?? ''
  return /^\p{L}/u.test(first) && !first.includes(VIRAMA)
}

/**
 * Body text flows in one text column per page column, like a printed paper: left-aligned with
 * natural tight spacing between words so no unsightly gaps open.
 */
function bodyStyle(ctx: BuildContext, span: number, story: Story, drop = false): TextStyle {
  const style = ctx.styles.body
  return {
    ...style,
    align: 'justify',
    columns: span,
    columnGap: Math.round(ctx.setup.gutter),
    dropCap: drop && dropCapFits(story)
  }
}

const jumpStyle = (ctx: BuildContext, align: TextStyle['align'] = 'right'): TextStyle => ({
  ...ctx.styles.kicker,
  fontSize: 12,
  bold: true,
  italic: false,
  color: '#334155',
  fill: null,
  padding: 0,
  align
})

/** "Breaking"-style label: bold white on red, larger than the section label so thin Telugu strokes survive reversed out. */
const tagStyle = (ctx: BuildContext): TextStyle => ({
  ...ctx.styles.kicker,
  fontSize: Math.max(16, ctx.styles.kicker.fontSize + 2),
  bold: true,
  italic: false,
  color: '#ffffff',
  fill: BREAKING_RED,
  padding: 4,
  align: 'left'
})

/**
 * The longest start of `text` that fits with a continuation marker "(మిగతా Nవ పేజీలో...)" at the paragraph edge.
 * Reserves room for the jump line block (INNER_GAP + jumpH + cushion = 36px) so that text and jump block
 * fit strictly inside maxH without overflowing the page edge, and guarantees clean flow onto Page 2.
 */
function splitWithJump(text: string, style: TextStyle, w: number, maxH: number, _ctx: BuildContext): [string, string] {
  const JUMP_RESERVE = 36
  const targetH = Math.max(0, maxH - JUMP_RESERVE)
  const [now, later] = splitToFit(text, style, w, targetH)
  if (!now) return ['', text]
  if (measureText(now, style, w) <= targetH) {
    return [now, later]
  }
  const cut = fillFrom(now, style, w, targetH, Math.max(0, now.length - 20))
  let head = now.slice(0, cut).trim()
  while (head && measureText(head, style, w) > targetH) {
    const lastSpace = head.lastIndexOf(' ')
    if (lastSpace <= 0) break
    head = head.slice(0, lastSpace).trim()
  }
  const rest = text.slice(head.length).trim()
  return [head, rest]
}

/** Adds blocks under `from`, `span` columns wide (narrower blocks are right-aligned). */
function stacker(story: Story, lead: boolean, span: number, ctx: BuildContext, from?: Part) {
  const w = columnSpan(ctx.setup, span)
  const at = { x: 0, y: 0, layerId: ctx.layerId }
  const blocks = [...(from?.blocks ?? [])]
  let y = from?.blocks.length ? from.height + INNER_GAP : 0
  const contentH = ctx.setup.height - ctx.setup.margins.top - ctx.setup.margins.bottom
  const place = (b: Block, h: number, role: StoryRole, bw = w): void => {
    blocks.push({ ...b, x: w - bw, y, w: bw, h, story: { newsId: story.item.id, role, lead, category: story.category } })
    y += h + INNER_GAP
  }
  /** The photo's caption, tight under the photo just placed. */
  const caption = (align: TextStyle['align']): void => {
    if (!story.caption) return
    const style: TextStyle = { ...captionStyle(ctx.styles.body), align }
    y -= INNER_GAP - CAPTION_GAP
    place({ ...makeText('caption', ctx.setup, at, story.caption), style }, measureText(story.caption, style, w), 'caption')
  }
  return {
    text(role: TextRole, content: string, style: TextStyle, storyRole: StoryRole, bw = w): void {
      const block: TextBlock = { ...makeText(role, ctx.setup, at, content), style }
      place(block, measureText(content, style, bw), storyRole, bw)
      if (role === 'headline') y += 4
    },
    /** Extra space (or less, when negative) before the next block. */
    gap(h: number): void {
      y += h
    },
    /** A thin colour line across the story, close above what follows. */
    bar(color: string, h: number): void {
      const shape = { ...makeShape('rect', ctx.setup, at), fill: color, stroke: null, strokeWidth: 0 }
      blocks.push({ ...shape, x: 0, y, w, h, story: { newsId: story.item.id, role: 'accent', lead, category: story.category } })
      y += h + INNER_GAP / 2
    },
    /** A label only as wide as its text, at the left. */
    tag(content: string, style: TextStyle, storyRole: StoryRole): void {
      const bw = Math.min(w, measureLineWidth(content, style) + 2)
      const h = measureText(content, style, bw)
      blocks.push({ ...makeText('section', ctx.setup, at, content), style, x: 0, y, w: bw, h, story: { newsId: story.item.id, role: storyRole, lead, category: story.category } })
      y += h + INNER_GAP
    },
    image(assetId: string, lead: boolean): void {
      this.images([assetId], lead)
    },
    images(assetIds: string[], lead: boolean): void {
      if (!assetIds.length) return
      const count = Math.min(4, assetIds.length)
      if (count === 1) {
        const assetId = assetIds[0]!
        const asset = useDocument.getState().assets[assetId]
        const img = makeImage(ctx.setup, at, assetId, asset?.w ?? 0, asset?.h ?? 0, 'cover')
        const natural = img.naturalW && img.naturalH ? img.naturalH / img.naturalW : 0.66
        const outline = lead ? 'rectangle' : story.shape
        if (outline === 'circle' || outline === 'oval') {
          const d = Math.round(w * CIRCLE_SHARE)
          blocks.push({ ...img, shape: outline, x: Math.round((w - d) / 2), y, w: d, h: d, story: { newsId: story.item.id, role: 'image', lead, category: story.category } })
          y += d + INNER_GAP
          caption('center')
          return
        }
        // Natural aspect ratio preservation prevents cropping of text or faces
        const maxH = Math.round(contentH * (lead ? 0.45 : 0.4))
        const finalH = Math.min(maxH, Math.round(w * natural))
        place(outline !== 'rectangle' ? { ...img, shape: outline } : img, finalH, 'image')
        caption('left')
        return
      }

      const gutter = ctx.setup.gutter
      if (count === 2) {
        if (span >= 2) {
          const a0 = useDocument.getState().assets[assetIds[0]!]
          const a1 = useDocument.getState().assets[assetIds[1]!]
          const r0 = a0?.w && a0.h ? a0.h / a0.w : 0.5625
          const r1 = a1?.w && a1.h ? a1.h / a1.w : 0.5625
          // Proportional widths so both photos share identical row height without cropping horizontal edges
          const invSum = (1 / r0) + (1 / r1)
          const availableW = w - gutter
          const naturalRowH = availableW / invSum
          const maxRowH = Math.round(w * (lead ? 0.45 : 0.55))
          const imgH = Math.round(Math.min(maxRowH, naturalRowH))
          const w0 = Math.round(imgH / r0)
          const w1 = availableW - w0
          const widths = [w0, w1]

          let curX = 0
          assetIds.slice(0, 2).forEach((id, i) => {
            const asset = i === 0 ? a0 : a1
            const img = makeImage(ctx.setup, at, id, asset?.w ?? 0, asset?.h ?? 0)
            const thisW = widths[i]!
            blocks.push({
              ...img,
              x: curX,
              y,
              w: thisW,
              h: imgH,
              story: { newsId: story.item.id, role: 'image', lead, category: story.category }
            })
            curX += thisW + gutter
          })
          y += imgH + INNER_GAP
          caption('left')
        } else {
          assetIds.slice(0, 2).forEach((id) => {
            const asset = useDocument.getState().assets[id]
            const img = makeImage(ctx.setup, at, id, asset?.w ?? 0, asset?.h ?? 0)
            const r = asset?.w && asset.h ? asset.h / asset.w : 0.5625
            const imgH = Math.round(w * Math.min(0.65, r))
            blocks.push({
              ...img,
              x: 0,
              y,
              w,
              h: imgH,
              story: { newsId: story.item.id, role: 'image', lead, category: story.category }
            })
            y += imgH + INNER_GAP / 2
          })
          y += INNER_GAP / 2
          caption('left')
        }
      } else if (count === 3) {
        if (span >= 3) {
          const assets3 = assetIds.slice(0, 3).map((id) => useDocument.getState().assets[id])
          const aspects3 = assets3.map((a) => (a?.w && a.h ? a.h / a.w : 0.5625))
          const invSum3 = aspects3.reduce((s, r) => s + (r > 0 ? 1 / r : 1.7778), 0)
          const availableW3 = w - 2 * gutter
          const naturalRowH3 = availableW3 / invSum3
          const maxRowH3 = Math.round(w * 0.42)
          const imgH = Math.round(Math.min(maxRowH3, naturalRowH3))

          let curX = 0
          assetIds.slice(0, 3).forEach((id, i) => {
            const asset = assets3[i]
            const r = aspects3[i]!
            const imgW = Math.round(imgH / r)
            const thisW = i === 2 ? (w - curX) : imgW
            const img = makeImage(ctx.setup, at, id, asset?.w ?? 0, asset?.h ?? 0)
            blocks.push({
              ...img,
              x: curX,
              y,
              w: thisW,
              h: imgH,
              story: { newsId: story.item.id, role: 'image', lead, category: story.category }
            })
            curX += thisW + gutter
          })
          y += imgH + INNER_GAP
          caption('left')
        } else {
          const topH = Math.round(w * 0.52)
          const asset0 = useDocument.getState().assets[assetIds[0]!]
          blocks.push({
            ...makeImage(ctx.setup, at, assetIds[0]!, asset0?.w ?? 0, asset0?.h ?? 0),
            x: 0,
            y,
            w,
            h: topH,
            story: { newsId: story.item.id, role: 'image', lead, category: story.category }
          })
          y += topH + INNER_GAP / 2

          const eachW = Math.round((w - gutter) / 2)
          const subH = Math.round(eachW * 0.65)
          assetIds.slice(1, 3).forEach((id, i) => {
            const asset = useDocument.getState().assets[id]
            blocks.push({
              ...makeImage(ctx.setup, at, id, asset?.w ?? 0, asset?.h ?? 0),
              x: i * (eachW + gutter),
              y,
              w: eachW,
              h: subH,
              story: { newsId: story.item.id, role: 'image', lead, category: story.category }
            })
          })
          y += subH + INNER_GAP
          caption('left')
        }
      } else if (count >= 4) {
        const eachW = Math.round((w - gutter) / 2)
        const eachH = Math.round(eachW * 0.68)
        assetIds.slice(0, 4).forEach((id, i) => {
          const row = Math.floor(i / 2)
          const col = i % 2
          const asset = useDocument.getState().assets[id]
          blocks.push({
            ...makeImage(ctx.setup, at, id, asset?.w ?? 0, asset?.h ?? 0),
            x: col * (eachW + gutter),
            y: y + row * (eachH + INNER_GAP / 2),
            w: eachW,
            h: eachH,
            story: { newsId: story.item.id, role: 'image', lead, category: story.category }
          })
        })
        y += eachH * 2 + INNER_GAP / 2 + INNER_GAP
        caption('left')
      }
    },
    inset(assetId: string, text: string, beside: TextStyle): string {
      const asset = useDocument.getState().assets[assetId]
      const d = columnSpan(ctx.setup, 1)
      const besideW = w - d - ctx.setup.gutter
      const ref = (role: StoryRole) => ({ story: { newsId: story.item.id, role, lead, category: story.category } })
      blocks.push({ ...makeImage(ctx.setup, at, assetId, asset?.w ?? 0, asset?.h ?? 0, 'contain'), shape: 'circle', x: 0, y, w: d, h: d, ...ref('image') })
      const [now, later] = splitToFit(text, beside, besideW, d)
      let h = d
      if (now) {
        const th = measureText(now, beside, besideW)
        blocks.push({ ...makeText('body', ctx.setup, at, now), style: beside, x: w - besideW, y, w: besideW, h: th, ...ref('body') })
        h = Math.max(h, th)
      }
      y += h + INNER_GAP
      return now ? later : text
    },
    /**
     * L-shape layout: Photo on right (imgSpan columns), text on left, matching user reference screenshot.
     * Snaps photo height to exact integer multiples of text line-height so text and photo end
     * at the exact same baseline with zero gap before continuation text.
     */
    lShape(assetId: string, text: string, imgSpan: number): string {
      const asset = useDocument.getState().assets[assetId]
      const imgW = columnSpan(ctx.setup, imgSpan)
      const natural = asset?.w && asset.h ? asset.h / asset.w : 0.66
      const besideCols = Math.max(1, span - imgSpan)
      const besideW = columnSpan(ctx.setup, besideCols)
      const besideStyle = bodyStyle(ctx, besideCols, story)
      const lineH = besideStyle.fontSize * besideStyle.lineHeight

      // Snap photo height to exact integer multiple of lines of text (e.g. 5-8 lines)
      const rawH = Math.min(columnSpan(ctx.setup, 1) * 2.2, Math.max(imgW * 0.5, imgW * natural))
      const targetLines = Math.max(4, Math.round(rawH / lineH))
      const imgH = Math.round(targetLines * lineH)

      const outline = story.shape ?? 'rectangle'
      const img = makeImage(ctx.setup, at, assetId, asset?.w ?? 0, asset?.h ?? 0, 'cover')

      // Photo on the RIGHT (w - imgW), Text on the LEFT (0) matching user reference screenshot
      const imgX = w - imgW
      const textX = 0
      blocks.push({
        ...img,
        shape: outline,
        x: imgX,
        y,
        w: imgW,
        h: imgH,
        story: { newsId: story.item.id, role: 'image', lead, category: story.category }
      })

      const [now, later] = splitToFit(text, besideStyle, besideW, imgH)
      let th = imgH
      if (now) {
        th = Math.max(imgH, measureText(now, besideStyle, besideW))
        blocks.push({
          ...makeText('body', ctx.setup, at, now),
          style: besideStyle,
          x: textX,
          y,
          w: besideW,
          h: th,
          story: { newsId: story.item.id, role: 'body', lead, category: story.category }
        })
      }
      // Zero gap before continuation line so it flows seamlessly on the next line
      y += Math.max(imgH, th)
      if (story.caption) {
        caption('right')
      }
      return now ? later : text
    },
    /**
     * L-shape layout without Image: Editorial Bullet Points / Highlights box on left (sideSpan columns),
     * text beside it on right, and text continuing across full width underneath.
     * Fulfills user requirement: "L shape with image ye kadu without image kuda ravochu".
     */
    lShapeText(text: string, sideSpan: number): string {
      const bulletPoints = extractStoryBullets(story)
      const bulletsText = bullets(bulletPoints)

      const sideCols = sideSpan
      const sideW = columnSpan(ctx.setup, sideCols)
      const besideCols = Math.max(1, span - sideCols)
      const besideW = columnSpan(ctx.setup, besideCols)

      const sideStyle: TextStyle = {
        ...highlightsStyle(ctx.styles.body),
        fontSize: Math.max(12, Math.round(ctx.styles.body.fontSize * 0.95)),
        lineHeight: 1.45,
        fill: '#faf2e6', // Warm cream background from user screenshot
        color: '#111111',
        bold: true,
        padding: 8,
        align: 'left',
        paragraphSpacing: 4
      }

      const besideStyle = bodyStyle(ctx, besideCols, story)
      const lineH = besideStyle.fontSize * besideStyle.lineHeight
      const measuredH = measureText(bulletsText, sideStyle, sideW)
      const minH = Math.round(columnSpan(ctx.setup, 1) * 0.85)
      const maxH = Math.round(columnSpan(ctx.setup, 1) * 2.0)
      const rawH = Math.round(Math.min(maxH, Math.max(minH, measuredH)))
      const targetLines = Math.max(4, Math.round(rawH / lineH))
      const sideH = Math.round(targetLines * lineH)

      blocks.push({
        ...makeText('body', ctx.setup, at, bulletsText),
        style: sideStyle,
        x: 0,
        y,
        w: sideW,
        h: sideH,
        story: { newsId: story.item.id, role: 'highlights', lead, category: story.category }
      })

      const [now, later] = splitToFit(text, besideStyle, besideW, sideH)
      let th = sideH
      if (now) {
        th = Math.max(sideH, measureText(now, besideStyle, besideW))
        blocks.push({
          ...makeText('body', ctx.setup, at, now),
          style: besideStyle,
          x: w - besideW,
          y,
          w: besideW,
          h: th,
          story: { newsId: story.item.id, role: 'body', lead, category: story.category }
        })
      }
      y += Math.max(sideH, th)
      return now ? later : text
    },
    /**
     * Dedicated bullet points story box (matching user screenshot with cream tint and round bullets).
     * Fulfills user requirement: "see this ila bullets points tho oka news aina ravali ra any page".
     */
    bulletList(_text: string): string {
      const bulletPoints = extractStoryBullets(story)
      const bulletsText = bullets(bulletPoints)

      const boxStyle: TextStyle = {
        ...highlightsStyle(ctx.styles.body),
        fill: '#faf2e6', // Cream tint from user screenshot
        color: '#111111',
        bold: true,
        padding: 10,
        align: 'left',
        paragraphSpacing: 6,
        lineHeight: 1.45
      }

      const h = measureText(bulletsText, boxStyle, w)
      blocks.push({
        ...makeText('body', ctx.setup, at, bulletsText),
        style: boxStyle,
        x: 0,
        y,
        w,
        h,
        story: { newsId: story.item.id, role: 'highlights', lead, category: story.category }
      })
      y += h + Math.max(4, ctx.styles.body.paragraphSpacing || 4)
      return _text
    },
    /**
     * U-shape layout: Text on left, Photo in middle, Text on right, and text continuing across full width underneath.
     * Supports both broadsheet lead spans (3-6 columns) and compact 2-column secondary/inside stories.
     */
    uShape(assetId: string, text: string): string {
      const asset = useDocument.getState().assets[assetId]
      const gutter = ctx.setup.gutter
      const natural = asset?.w && asset.h ? asset.h / asset.w : 0.66

      let leftW: number
      let rightW: number
      let imgW: number
      let centerX: number
      let rightX: number
      let leftStyle: TextStyle
      let rightStyle: TextStyle

      if (span <= 2) {
        const totalW = columnSpan(ctx.setup, span)
        imgW = Math.round((totalW - 2 * gutter) * 0.42)
        leftW = Math.floor((totalW - imgW - 2 * gutter) / 2)
        rightW = totalW - imgW - 2 * gutter - leftW
        centerX = leftW + gutter
        rightX = centerX + imgW + gutter
        leftStyle = bodyStyle(ctx, 1, story)
        rightStyle = bodyStyle(ctx, 1, story)
      } else {
        const colW = columnSpan(ctx.setup, 1)
        const imgCols = span >= 6 ? 2 : span >= 4 ? 2 : 1
        const sideCols = Math.max(1, Math.floor((span - imgCols) / 2))
        const leftCols = sideCols
        const rightCols = Math.max(1, span - imgCols - leftCols)

        leftW = columnSpan(ctx.setup, leftCols)
        rightW = columnSpan(ctx.setup, rightCols)
        imgW = columnSpan(ctx.setup, imgCols)
        centerX = leftCols * (colW + gutter)
        rightX = (leftCols + imgCols) * (colW + gutter)
        leftStyle = bodyStyle(ctx, leftCols, story)
        rightStyle = bodyStyle(ctx, rightCols, story)
      }

      const lineH = leftStyle.fontSize * leftStyle.lineHeight
      const rawH = Math.round(Math.min(imgW * 1.5, Math.max(imgW * 0.45, imgW * natural)))
      const targetLines = Math.max(4, Math.round(rawH / lineH))
      const imgH = Math.round(targetLines * lineH)

      const [leftText, restAfterLeft] = splitToFit(text, leftStyle, leftW, imgH)
      const [rightText, later] = splitToFit(restAfterLeft, rightStyle, rightW, imgH)
      const lh = leftText ? measureText(leftText, leftStyle, leftW) : 0
      const rh = rightText ? measureText(rightText, rightStyle, rightW) : 0
      const sideMaxH = Math.max(lh, rh)
      const finalImgH = sideMaxH >= lineH * 3 && sideMaxH < imgH ? Math.round(sideMaxH) : imgH
      let maxH = Math.max(finalImgH, sideMaxH)
      if (leftText) {
        blocks.push({
          ...makeText('body', ctx.setup, at, leftText),
          style: leftStyle,
          x: 0,
          y,
          w: leftW,
          h: lh,
          story: { newsId: story.item.id, role: 'body', lead, category: story.category }
        })
      }
      const img = makeImage(ctx.setup, at, assetId, asset?.w ?? 0, asset?.h ?? 0, 'cover')
      blocks.push({
        ...img,
        shape: story.shape ?? 'rectangle',
        x: centerX,
        y,
        w: imgW,
        h: finalImgH,
        story: { newsId: story.item.id, role: 'image', lead, category: story.category }
      })
      if (rightText) {
        blocks.push({
          ...makeText('body', ctx.setup, at, rightText),
          style: rightStyle,
          x: rightX,
          y,
          w: rightW,
          h: rh,
          story: { newsId: story.item.id, role: 'body', lead, category: story.category }
        })
      }
      y += maxH
      if (story.caption) {
        caption('center')
      }
      return later
    },
    part: (): Part => ({ blocks, height: Math.max(0, y - INNER_GAP) })
  }
}

export interface ExistingPageWrapCounts {
  uCount: number
  lCount: number
}

export function getStoryWrapMode(
  story: Story,
  span: number,
  _lead: boolean,
  pageN?: number,
  existingCounts?: ExistingPageWrapCounts
): TextWrapMode {
  if (!story.body) return 'none'

  const effectivePageN = pageN ?? 1
  const hasImages = story.item.images.length > 0
  const uCount = existingCounts?.uCount ?? 0
  const lCount = existingCounts?.lCount ?? 0

  if (effectivePageN === 1) {
    // Page 1: BOTH U-shape and L-shape allowed.
    // At most 1 U-shape and 1 L-shape on Page 1!
    if (uCount === 0 && hasImages && story.layoutIntent === 'u_shape' && span >= 2) return 'u_shape'
    if (lCount === 0 && story.layoutIntent === 'l_shape' && span >= 2) return 'l_shape'
    if (hasImages && story.shape === 'circle' && span >= 2) return 'inset'
    return 'none'
  }

  if (effectivePageN % 2 === 0) {
    // Even pages (Page 2, Page 4, etc.): ONLY U-shape allowed!
    // Maximum 1 U-shape per page to prevent repetitive clones!
    if (uCount === 0 && hasImages && span >= 2 && (story.layoutIntent === 'u_shape' || story.layoutIntent === 'standard')) {
      return 'u_shape'
    }
    return 'none'
  }

  // Odd pages >= 3 (Page 3, Page 5, etc.): ONLY L-shape allowed!
  // L-shape allowed WITH image OR WITHOUT image!
  // Maximum 1 L-shape per page!
  if (lCount === 0 && span >= 2 && (story.layoutIntent === 'l_shape' || story.layoutIntent === 'standard' || !story.layoutIntent)) {
    return 'l_shape'
  }
  return 'none'
}

/** The story's photo wraps text around it in an L-shape, U-shape, or inset circle. */
const insets = (
  story: Story,
  span: number,
  lead: boolean,
  pageN?: number,
  existingCounts?: ExistingPageWrapCounts
): boolean => getStoryWrapMode(story, span, lead, pageN, existingCounts) !== 'none'

/** Height of the wrap/inset pushing text out from under top. */
const insetSize = (
  story: Story,
  span: number,
  lead: boolean,
  setup: PageSetup,
  pageN?: number,
  existingCounts?: ExistingPageWrapCounts
): number => {
  const wrap = getStoryWrapMode(story, span, lead, pageN, existingCounts)
  if (wrap === 'inset') return columnSpan(setup, 1)
  if (wrap === 'l_shape' || wrap === 'u_shape') return columnSpan(setup, 1) * 1.5
  return 0
}

/**
 * The headline zone: the tier sets the size and the lines; of the AI's headlines, the one printed
 * at full size that fills its lines best is chosen (its first choice wins a near tie). A one-line
 * headline is centred, so what little room it leaves is shared by both sides.
 */
function fitHeadline(story: Story, span: number, lead: boolean, ctx: BuildContext): { eyebrow: string; main: string; size: number; style: TextStyle } {
  const w = columnSpan(ctx.setup, span)
  const profile = DAILY_BROADSHEET_PROFILE
  const learned = ctx.memory.styles[lead ? 'leadHeadline' : 'headline']
  const look = headlineLook(span, lead, story.tier, ctx.scale, { size: learned?.fontSize, color: learned?.color, fontFamily: learned?.fontFamily })
  const profileSpec = lead
    ? profile.leadHeadline
    : story.tier >= MAJOR_TIER
      ? profile.majorHeadline
      : story.tier <= 0
        ? profile.briefHeadline
        : profile.standardHeadline
  const baseFont = learned?.fontFamily && isApprovedHeadlineFont(learned.fontFamily) ? learned.fontFamily : profileSpec.fontFamily
  const style: TextStyle = {
    ...(lead ? ctx.styles.leadHeadline : ctx.styles.headline),
    fontFamily: baseFont,
    bold: profileSpec.bold,
    color: look.color
  }
  const linesAt = (text: string, size: number): number => {
    const s = { ...style, fontSize: size }
    return (measureText(text, s, w) - 2 * s.padding) / (size * s.lineHeight)
  }
  const choices = [{ eyebrow: story.eyebrow, main: story.main }, ...story.options].map((c, i) => {
    const size = fitSize(c.main, style, w, look.max, look.min, look.lines)
    const lines = Math.max(1, Math.round(linesAt(c.main, size)))
    const fill = Math.min(1, measureLineWidth(c.main, { ...style, fontSize: size }) / (lines * w))
    const overflows = lines > look.lines
    const score = (size / look.max) ** 2 * (0.75 + 0.25 * fill) * (overflows ? 0.5 : 1) + (i === 0 ? HEADLINE_FIRST_BONUS : 0)
    return { ...c, size, lines, fill, score }
  })
  const best = choices.reduce((a, b) => (b.score > a.score ? b : a))
  return { eyebrow: best.eyebrow, main: best.main, size: best.size, style: { ...style, align: 'center' } }
}

/**
 * Story top like Eenadu: section label (inside pages only), optional kicker above headline,
 * the main headline sized to fill the story's width, the deck band, photo and highlights.
 */
function header(story: Story, span: number, lead: boolean, ctx: BuildContext, _kicker = true, photo = true): Part {
  const s = stacker(story, lead, span, ctx)
  const w = columnSpan(ctx.setup, span)
  const part = (): Part => ({ ...s.part(), opens: true })
  // A colour the editor set by hand is the paper's own accent colour.
  const color = ctx.memory.styles.kicker?.color ?? CATEGORY_COLOR[story.category]
  const showDeck = !!story.deck && span > 1 && (lead || story.importance >= DECK_IMPORTANCE)
  // Without a subtitle to carry it, a strap becomes a colour line.
  const accent = story.accent === 'strap' && !showDeck ? 'rule' : story.accent
  if (accent === 'rule') s.bar(color, Math.max(2, Math.round(ACCENT_RULE * ctx.scale)))
  if (story.tag) s.tag(story.tag, tagStyle(ctx), 'tag')
  const isWrap =
    photo &&
    story.item.images.length > 0 &&
    (story.layoutIntent === 'u_shape' || story.layoutIntent === 'l_shape' || story.shape === 'circle' || insets(story, span, lead))
  const photoFirst = photo && !isWrap && story.photoFirst && story.item.images.length > 0
  if (photoFirst) s.images(story.item.images, lead)
  const { eyebrow, main, size, style: mainStyle } = fitHeadline(story, span, lead, ctx)
  story.eyebrow = eyebrow
  story.main = main

  // Render context kicker above headline if present and kicker is visible
  if (eyebrow && ctx.memory.showKicker) {
    const kickerStyle: TextStyle = {
      ...ctx.styles.kicker,
      fontSize: Math.max(12, Math.round(14 * ctx.scale)),
      color: story.accent === 'label' ? color : LABEL_NEUTRAL,
      bold: true,
      align: 'center'
    }
    s.tag(eyebrow, kickerStyle, 'kicker')
  }

  let appliedHeadlineStyle: TextStyle = {
    ...mainStyle,
    align: 'center',
    fontSize: size,
    color: '#111111',
    fill: null
  }
  if (accent === 'reverse_banner') {
    const bannerFill = story.importance >= BREAKING_IMPORTANCE
      ? ART_DIRECTOR_PALETTE.breakingRed
      : story.category === 'sports'
        ? ART_DIRECTOR_PALETTE.sportsOrange
        : story.category === 'movies'
          ? ART_DIRECTOR_PALETTE.cinemaMagenta
          : story.category === 'politics'
            ? ART_DIRECTOR_PALETTE.politicsCrimson
            : (CATEGORY_COLOR[story.category] || ART_DIRECTOR_PALETTE.breakingRed)
    appliedHeadlineStyle = {
      ...appliedHeadlineStyle,
      align: 'center',
      fill: bannerFill,
      color: ART_DIRECTOR_PALETTE.white,
      lineHeight: Math.max(appliedHeadlineStyle.lineHeight || 1.2, 1.25),
      padding: Math.max(10, Math.round(14 * ctx.scale))
    }
  }

  s.text('headline', main, appliedHeadlineStyle, 'headline')
  if (showDeck) {
    const plain = deckStyle(ctx.subtitle, mainStyle, size, ctx.styles.body.fontSize, ctx.scale)
    const style = accent === 'strap' ? strapStyle(plain, ctx.styles.body.fontSize, ctx.scale) : plain
    const lines = lead || story.tier >= MAJOR_TIER ? DECK_MAX_LINES : DECK_LINES
    const min = Math.min(style.fontSize, ctx.styles.body.fontSize)
    // Close under its headline, a little further from the photo or text below.
    s.gap(-DECK_GAP)
    s.text('subtitle', story.deck, { ...style, fontSize: fitSize(story.deck, style, w, style.fontSize, min, lines) }, 'deck')
    s.gap(DECK_GAP)
  }
  if (!photo) return part()
  if (story.item.images.length > 0 && !photoFirst && !isWrap) s.images(story.item.images, lead)
  if (lead && story.highlights.length) s.text('body', bullets(story.highlights), highlightsStyle(ctx.styles.body), 'highlights')
  return part()
}

/** Top of a continued story: a centred marker and the jump head (else the same headline as the first part). */
function continuationHeader(story: Story, span: number, fromPage: number, ctx: BuildContext): Part {
  const s = stacker(story, false, span, ctx)
  const w = columnSpan(ctx.setup, span)
  const sub: TextStyle = { ...ctx.styles.headline, align: 'center', fontSize: Math.round(ctx.styles.headline.fontSize * JUMP_HEAD_SCALE) }
  const continued = story.jumpHead || story.main
  const size = fitSize(continued, sub, w, sub.fontSize, Math.max(14, sub.fontSize * 0.72), 3)
  s.text('section', jumpFrom(fromPage), jumpStyle(ctx, 'center'), 'jump')
  s.text('headline', continued, { ...sub, fontSize: size }, 'headline')
  return s.part()
}

/** An inset portrait goes with the text under the story's own headline, not under a "continued" heading. */
const wrapsUnder = (
  top: Part,
  story: Story,
  span: number,
  lead: boolean,
  pageN?: number,
  existingCounts?: ExistingPageWrapCounts
): boolean =>
  insets(story, span, lead, pageN, existingCounts) && !top.blocks.some((b) => b.type === 'image' || b.story?.role === 'jump')

/** `text` under `top`; under the story's own top the text opens with the small title run in (not part of `text`). */
function withBody(
  top: Part,
  story: Story,
  text: string,
  span: number,
  lead: boolean,
  ctx: BuildContext,
  jump?: string,
  pageN?: number,
  existingCounts?: ExistingPageWrapCounts
): Part {
  const s = stacker(story, lead, span, ctx, top)
  const open = runIn(story, top)
  const all = open + text
  const isContinuation = top.blocks.some((b) => b.story?.role === 'jump')
  const wrapMode = wrapsUnder(top, story, span, lead, pageN, existingCounts)
    ? getStoryWrapMode(story, span, lead, pageN, existingCounts)
    : 'none'
  let rest = all
  if (wrapMode === 'inset') {
    rest = s.inset(story.item.images[0]!, all, { ...bodyStyle(ctx, span - 1, story), runIn: open.length })
  } else if (wrapMode === 'l_shape') {
    if (story.item.images.length > 0) {
      rest = s.lShape(story.item.images[0]!, all, 1)
    } else {
      rest = s.lShapeText(all, 1)
    }
  } else if (wrapMode === 'u_shape') {
    rest = s.uShape(story.item.images[0]!, all)
  } else if (story.hasBullets && !isContinuation) {
    if (!top.blocks.some((b) => b.type === 'image') && story.item.images.length > 0) {
      s.images(story.item.images, lead)
    }
    rest = s.bulletList(all)
  } else if (!isContinuation && !top.blocks.some((b) => b.type === 'image') && story.item.images.length > 0) {
    s.images(story.item.images, lead)
  }
  const isWrappedContinuation = rest !== all
  const style = {
    ...bodyStyle(ctx, span, story, lead && !open),
    runIn: rest === all ? open.length : 0,
    indent: isWrappedContinuation ? 0 : ctx.styles.body.indent
  }
  if (rest && jump) {
    s.text('body', rest, style, 'body')
    s.text('section', jump, jumpStyle(ctx, 'right'), 'jump')
    const p = s.part()
    p.wrapMode = wrapMode
    return p
  }
  if (rest) s.text('body', rest, style, 'body')
  if (jump) {
    s.text('section', jump, jumpStyle(ctx, 'right'), 'jump')
  }
  const p = s.part()
  p.wrapMode = wrapMode
  return p
}

/** Where a story part goes: page, top-left column and y, and how many columns wide. */
interface Spot {
  sheet: Sheet
  /** `sliver`: placing here leaves a strip too narrow for any story. */
  slot: { col: number; y: number; sliver?: boolean }
  span: number
}

/** Column skyline of one page: `tops[c]` = first free y in column c. */
interface Sheet {
  pageId: string
  pageN: number
  isNew: boolean
  tops: number[]
  blocks: Block[]
  uShapeCount?: number
  lShapeCount?: number
}

export interface LayoutGeometryIssues {
  outOfBounds: Block[]
  overlaps: [Block, Block][]
}

/** Checks generated story blocks against the page and each other, excluding intentional clip borders. */
export function validateLayoutGeometry(blocks: readonly Block[], width: number, height: number): LayoutGeometryIssues {
  const content = blocks.filter((block) => block.story && block.story.role !== 'panel')
  const bounds = new Map<Block, Rect>(content.map((block) => [block, rotatedBounds(block, block.rotation)]))
  const outOfBounds = content.filter((block) => {
    const rect = bounds.get(block)!
    return rect.x < -0.5 || rect.y < -0.5 || rect.x + rect.w > width + 0.5 || rect.y + rect.h > height + 0.5
  })
  const overlaps: [Block, Block][] = []
  for (let i = 0; i < content.length; i++) {
    const a = content[i]!
    const ar = bounds.get(a)!
    for (const b of content.slice(i + 1)) {
      if (a.story!.newsId === b.story!.newsId) continue
      const br = bounds.get(b)!
      if (ar.x < br.x + br.w - 1 && br.x < ar.x + ar.w - 1 && ar.y < br.y + br.h - 1 && br.y < ar.y + ar.h - 1) {
        overlaps.push([a, b])
      }
    }
  }
  return { outOfBounds, overlaps }
}

export async function designNews(
  news: readonly NewsItem[],
  categoryOf: Record<string, NewsCategory>,
  plan?: DesignPlan,
  steps: DesignSteps = {}
): Promise<DesignResult> {
  const doc0 = useDocument.getState().doc
  const { setup } = doc0
  if (!news.length) return { stories: 0, pages: [], continued: 0, repeats: [], notes: [], review: null }

  const aiRepeats = Object.fromEntries(
    Object.entries(plan?.stories ?? {}).flatMap(([id, s]) => (s.repeatOf ? [[id, s.repeatOf] as const] : []))
  )
  const batch = cleanBatch(
    news.map((n) => ({ id: n.id, text: plan?.stories[n.id]?.text || n.text })),
    aiRepeats
  )
  const byId = new Map(news.map((n) => [n.id, n]))
  const copiesOf = (id: string): NewsItem[] => news.filter((n) => batch.repeatOf.get(n.id) === id)
  const unique = news
    .filter((n) => !batch.repeatOf.has(n.id))
    .map((n) => ({
      ...n,
      text: batch.text.get(n.id)!,
      images: n.images.length ? n.images : (copiesOf(n.id).find((c) => c.images.length)?.images ?? [])
    }))
  const repeats = [...batch.repeatOf].map(([copy, kept]) => ({ n: byId.get(copy)!.n, of: byId.get(kept)!.n }))

  const rawStories = unique.map((item) => makeStory(item, categoryOf[item.id] ?? 'general', plan?.stories[item.id]))
  const { orderMode, pageLimit } = useReporters.getState()
  const preferences = fitPreferences(orderMode === 'ai' ? readExamples() : [])
  if (orderMode === 'ai') {
    for (const story of rawStories) {
      // Protect urgent stories and respect the planner's nominated lead and front list.
      if (story.importance < 9) {
        story.importance = Math.max(1, Math.min(8.99, story.importance + preferences.boost(story.item)))
      }
    }
  }
  const stories =
    orderMode === 'manual'
      ? rawStories
      : orderStories(rawStories, plan)
  const chosen = new Set(plan?.front ?? [])
  const leadStory = stories[0]!
  const visual = leadStory.category === 'sports' || leadStory.category === 'movies' ||
    leadStory.composition === 'feature' || leadStory.body.length < SHORT_LEAD
  const profile = leadProfile(leadStory.item.images.length, visual)
  const typicalLength = stories.slice(0, FRONT_STORIES).reduce((n, s) => n + s.body.length, 0) /
    Math.min(stories.length, FRONT_STORIES)
  const frontCount = chosen.size && orderMode === 'ai'
    ? stories.filter((s, i) => i === 0 || chosen.has(s.item.id)).length
    : Math.min(stories.length, leadStory.importance >= 9 ? 5 : typicalLength < 600 ? 9 : 7)
  const run = steps.run ?? designRuns++
  const pick = (key: string): number => hash(`${stories[0]!.item.id}|${stories[0]!.headline}|${run}|${key}`)
  stories.forEach((s, i) => (s.photoFirst = i > 0 && s.item.images.length > 0 && pick(s.item.id) % 3 === 0))
  assignTiers(stories)
  applyEditorialArtDirection(stories, setup.columns, run, frontCount)

  const memory = useAiMemory.getState()
  const styles = roleStyles(setup, memory)
  const density = steps.density ?? 'standard'
  if (density !== 'standard') {
    const { delta, lineHeight, paragraphSpacing } = typeSettings[density]
    styles.body = { ...styles.body, fontSize: Math.max(13, styles.body.fontSize + delta), lineHeight, paragraphSpacing }
  }
  const ctx: BuildContext = {
    setup,
    layerId: activeLayerId(),
    styles,
    memory,
    scale: setup.width / BASE_WIDTH,
    subtitle: baseStyle(setup, 'subtitle')
  }
  const fontStyles = [
    ...Object.values(styles),
    { ...styles.leadHeadline, fontFamily: DAILY_BROADSHEET_PROFILE.leadHeadline.fontFamily, bold: DAILY_BROADSHEET_PROFILE.leadHeadline.bold },
    { ...styles.headline, fontFamily: DAILY_BROADSHEET_PROFILE.standardHeadline.fontFamily, bold: DAILY_BROADSHEET_PROFILE.standardHeadline.bold },
    jumpStyle(ctx, 'left'),
    { ...ctx.subtitle, bold: true },
    highlightsStyle(styles.body)
  ]
  const fontSample = `${news.map((n) => `${n.headline ?? ''} ${n.text.slice(0, 200)}`).join(' ')} అఆఇఈఉఊఎఏఐఒఓఔకఖగఘచఛజఝటఠడఢణతథదధనపఫబభమయరలవశషసహాిీుూృెేైొోౌ్ంః`
  await Promise.all([
    ensureFonts(fontStyles, fontSample),
    measureColorfulness(unique.flatMap((n) => n.images)),
    analyzePhotos(unique.flatMap((n) => n.images))
  ])
  // A circle is only for one person's portrait: the photo must show exactly one face. The lead is never one.
  for (const [i, s] of stories.entries()) {
    const info = s.item.images[0] ? photoInfo(s.item.images[0]) : null
    if (s.shape === 'circle' && (i === 0 || (info && info.faces.length > 1))) s.shape = 'rectangle'
  }
  const { margins, columns, gutter } = setup
  const colW = (setup.width - margins.left - margins.right - gutter * (columns - 1)) / columns
  const colX = (c: number): number => Math.round(margins.left + c * (colW + gutter))
  const bottom = setup.height - margins.bottom
  const contentH = bottom - margins.top
  const leadSpan = columns >= 3 ? Math.round((columns * 2) / 3) : columns
  const restSpan = columns >= 4 ? 2 : 1
  const spanChoices = [...new Set([restSpan, 3, 4])].filter((s) => s >= restSpan && s <= columns)
  const jumpH = measureText(jumpTo(99), jumpStyle(ctx, 'right'), columnSpan(setup, restSpan))

  const headerConfig = useHeaderStore.getState().config
  const mastheadH = headerConfig.enabled ? MASTHEAD_HEIGHT : 0
  const folioH = headerConfig.enabled ? FOLIO_HEIGHT : 0
  const frontTop = margins.top + mastheadH + (mastheadH ? 10 : 0)
  const insideTop = margins.top + folioH + (folioH ? 8 : 0)

  const contentTop = (page: number) => page === 1 ? frontTop : insideTop
  const isBatchDesign = !steps.clip && !steps.inside
  const firstEmpty = doc0.pages.findIndex((p) => p.blocks.length === 0)
  const freePages = firstEmpty < 0 ? [] : doc0.pages.slice(firstEmpty).filter((p) => p.blocks.length === 0)
  const sheets: Sheet[] = []
  let newPages = 0
  const nextPageN = (): number => {
    if (isBatchDesign) return sheets.length + 1
    const existing = freePages[sheets.length]
    return existing ? doc0.pages.indexOf(existing) + 1 : doc0.pages.length + newPages + 1
  }
  const openSheet = (): Sheet => {
    const pageN = nextPageN()
    const existing = isBatchDesign ? doc0.pages[sheets.length] : freePages[sheets.length]
    const startTop = contentTop(pageN)
    const sheet: Sheet = {
      pageId: existing?.id ?? newPage().id,
      pageN,
      isNew: !existing,
      tops: Array.from({ length: columns }, () => startTop),
      blocks: [],
      uShapeCount: 0,
      lShapeCount: 0
    }
    if (!existing) newPages++
    sheets.push(sheet)
    return sheet
  }

  /**
   * True when a story at columns `col…col+span` from `y` would leave a free strip beside it
   * narrower than the narrowest story: nothing could ever fill it.
   */
  const leavesSliver = (sheet: Sheet, col: number, span: number, y: number): boolean => {
    const open = (c: number): boolean => sheet.tops[c]! + STORY_GAP <= y + 1 || sheet.tops[c] === (contentTop(sheet.pageN))
    let left = 0
    while (col - left - 1 >= 0 && open(col - left - 1)) left++
    let right = 0
    while (col + span + right < columns && open(col + span + right)) right++
    return (left > 0 && left < restSpan) || (right > 0 && right < restSpan)
  }

  /** Highest spot for `span` columns on a sheet (at equal height, one that leaves no unfillable strip), or null if `h` doesn't fit. */
  const findSlot = (sheet: Sheet, span: number, h: number): { col: number; y: number; sliver: boolean } | null => {
    let best: { col: number; y: number; sliver: boolean } | null = null
    for (let c = 0; c + span <= columns; c++) {
      const top = Math.max(...sheet.tops.slice(c, c + span))
      const y = top === contentTop(sheet.pageN) ? top : top + STORY_GAP
      if (y + h > bottom) continue
      const sliver = leavesSliver(sheet, c, span, y)
      if (!best || y < best.y - 1 || (Math.abs(y - best.y) <= 1 && best.sliver && !sliver)) best = { col: c, y, sliver }
    }
    return best
  }

  if (steps.clip) {
    const pageN = doc0.pages.findIndex((p) => p.id === steps.clip!.pageId) + 1
    sheets.push({ pageId: steps.clip.pageId, pageN, isNew: false, tops: Array.from({ length: columns }, () => margins.top), blocks: [], uShapeCount: 0, lShapeCount: 0 })
  } else openSheet()
  const put = (part: Part, spot: Spot): void => {
    const groupId = part.blocks.length > 1 ? uid('g') : null
    const x = colX(spot.slot.col)
    const maxAvailable = bottom - spot.slot.y
    for (const b of part.blocks) {
      const blockY = Math.round(b.y + spot.slot.y)
      let blockH = b.h
      if (blockY + blockH > bottom) {
        blockH = Math.max(20, bottom - blockY)
      }
      spot.sheet.blocks.push({ ...b, x: x + b.x, y: blockY, h: blockH, groupId })
    }
    const safePartH = Math.min(part.height, maxAvailable)
    for (let c = spot.slot.col; c < spot.slot.col + spot.span; c++) spot.sheet.tops[c] = spot.slot.y + safePartH

    // Track shapes placed on this sheet so no page has duplicate/repetitive shapes:
    if (part.wrapMode === 'u_shape') {
      spot.sheet.uShapeCount = (spot.sheet.uShapeCount ?? 0) + 1
    } else if (part.wrapMode === 'l_shape') {
      spot.sheet.lShapeCount = (spot.sheet.lShapeCount ?? 0) + 1
    }
  }
  const onNewSheet = (span: number, h: number): Spot => {
    const sheet = openSheet()
    return { sheet, span, slot: findSlot(sheet, span, h) ?? { col: 0, y: contentTop(sheet.pageN) } }
  }

  /**
   * Highest free spot on the earliest page (from `first` on) where `height(span)` fits,
   * trying every width in `spans` — so later stories fill the gaps left on earlier pages.
   */
  const bestSpot = (
    spans: number[],
    height: (span: number, sheet: Sheet) => number,
    first = 0,
    last = sheets.length
  ): Spot | null => {
    for (const sheet of sheets.slice(first, last)) {
      let best: Spot | null = null
      for (const span of spans) {
        const slot = findSlot(sheet, span, height(span, sheet))
        const better = slot && (!best || slot.y < best.slot.y - 1 || (Math.abs(slot.y - best.slot.y) <= 1 && best.slot.sliver && !slot.sliver))
        if (better) best = { sheet, slot, span }
      }
      if (best) return best
    }
    return null
  }

  /** The preferred width first, then the closest ones. */
  const spansFrom = (preferred: number): number[] =>
    [...new Set([preferred, ...spanChoices])].sort((a, b) => Math.abs(a - preferred) - Math.abs(b - preferred) || a - b)

  /** Rough body height in `span` text columns, from one single-column measurement. */
  const bodyEstimate = (body: string): ((span: number) => number) => {
    if (!body) return () => 0
    const single = measureText(body, { ...styles.body, columns: 1 }, colW)
    return (span) => INNER_GAP + single / span
  }

  /** Columns for a story that covers `area` of the page (about as wide as it is tall). */
  const learnedSpan = (area: number): number => Math.min(columns, Math.max(restSpan, Math.round(Math.sqrt(area) * columns)))

  /** Narrowest width at which the story stays reasonably short — at least as wide as similar stories in the reference papers. */
  const pickSpan = (story: Story, body: (span: number) => number): number => {
    if (story.columnsRecommended && spanChoices.includes(story.columnsRecommended)) {
      return story.columnsRecommended
    }
    if (story.composition === 'strip') {
      return columns
    }
    const wide = story.area ? spanChoices.filter((s) => s >= learnedSpan(story.area!)) : spanChoices
    let choices = wide.length ? wide : [spanChoices.at(-1)!]
    if (story.composition === 'feature' || story.composition === 'image_led') {
      const featureChoices = choices.filter((s) => s >= Math.min(3, columns))
      if (featureChoices.length) choices = featureChoices
    } else if (story.composition === 'brief' || story.composition === 'sidebar') {
      const briefChoices = choices.filter((s) => s <= restSpan)
      if (briefChoices.length) choices = briefChoices
    }
    const photo = story.item.images[0]
    if (photo) {
      // Never wider than the photo can be shown sharp; a major story's photo gets at least 3 columns.
      const sharp = choices.filter((s) => columnSpan(setup, s) <= photoMaxW(photo))
      choices = sharp.length ? sharp : [Math.min(...choices)]
      const big = choices.filter((s) => s >= 3)
      if (story.tier >= MAJOR_TIER && big.length) choices = big
    }
    if (story.clip === 'small') {
      const narrow = choices.filter((s) => s <= restSpan)
      if (narrow.length) choices = narrow
    } else if (story.clip === 'large') {
      const wide = choices.filter((s) => s >= Math.min(3, columns))
      if (wide.length) choices = wide
    }
    return choices.find((span) => header(story, span, false, ctx).height + body(span) <= contentH * WIDEN_AT) ?? choices.at(-1)!
  }

  let continued = 0

  const minStart = Math.max(MIN_BODY, START_LINES * styles.body.fontSize * styles.body.lineHeight)
  const lineH = styles.body.fontSize * styles.body.lineHeight
  /** Text an inset portrait pushes out from under `top`, as full-width height: one column of its height, plus line rounding. */
  const insetCost = (top: Part, story: Story, span: number, lead: boolean, pageN?: number, existingCounts?: ExistingPageWrapCounts): number =>
    wrapsUnder(top, story, span, lead, pageN, existingCounts) ? columnSpan(setup, 1) / span + INNER_GAP + 2 * lineH : 0

  /** Height of direct image placed in withBody when not wrapped and not a continuation. */
  const directImageCost = (top: Part, story: Story, span: number, pageN?: number, existingCounts?: ExistingPageWrapCounts): number => {
    const isContinuation = top.blocks.some((b) => b.story?.role === 'jump')
    if (isContinuation || top.blocks.some((b) => b.type === 'image') || story.item.images.length === 0) return 0
    if (wrapsUnder(top, story, span, false, pageN, existingCounts)) return 0
    const assetId = story.item.images[0]!
    const asset = useDocument.getState().assets[assetId]
    const natural = asset?.w && asset.h ? asset.h / asset.w : 0.66
    const w = columnSpan(setup, span)
    return Math.round(Math.min(w * 1.2, Math.max(w * 0.45, w * natural))) + INNER_GAP
  }

  /** Height of bullets box placed in withBody when story has bullets and not a continuation. */
  const bulletsBoxCost = (top: Part, story: Story, span: number): number => {
    const isContinuation = top.blocks.some((b) => b.story?.role === 'jump')
    if (isContinuation || !story.hasBullets) return 0
    const bulletPoints = extractStoryBullets(story)
    if (!bulletPoints.length) return 0
    const bulletsText = bullets(bulletPoints)
    const boxStyle: TextStyle = {
      ...highlightsStyle(styles.body),
      padding: 10,
      lineHeight: 1.45,
      paragraphSpacing: 6
    }
    const w = columnSpan(setup, span)
    return measureText(bulletsText, boxStyle, w) + Math.max(4, styles.body.paragraphSpacing || 4) + INNER_GAP
  }

  /**
   * Places `body` under `makeHead(span)` on the earliest page (from `first` on) that has room:
   * whole if it fits there, else started there and continued page after page, so no page is
   * left with a gap while a later one gets news. Returns the page it starts on.
   */
  const flow = (story: Story, body: string, makeHead: (span: number) => Part, spans: number[], first: number, lead = false): Sheet => {
    const estimate = bodyEstimate(body)
    const heads = new Map<number, Part>()
    const headAt = (span: number): Part => heads.get(span) ?? heads.set(span, makeHead(span)).get(span)!

    const countSheetShapes = (sh?: Sheet): ExistingPageWrapCounts => ({
      uCount: sh?.uShapeCount ?? 0,
      lCount: sh?.lShapeCount ?? 0
    })

    const wholes = new Map<string, Part | null>()
    const wholeAt = (span: number, targetSheet?: Sheet): Part | null => {
      const sh = targetSheet ?? sheets[first] ?? sheets[0]!
      const counts = countSheetShapes(sh)
      const key = `${span}:${sh.pageN}:${counts.uCount}:${counts.lCount}`
      if (!wholes.has(key)) {
        const short = headAt(span).height + estimate(span) <= contentH * 1.15
        wholes.set(
          key,
          short ? withBody(headAt(span), story, body, span, lead, ctx, undefined, sh.pageN, counts) : null
        )
      }
      return wholes.get(key)!
    }

    const wholeH = (span: number, targetSheet?: Sheet): number => wholeAt(span, targetSheet)?.height ?? Infinity
    const startNeed = (span: number, targetSheet?: Sheet): number => {
      const sh = targetSheet ?? sheets[first] ?? sheets[0]!
      const counts = countSheetShapes(sh)
      return (
        headAt(span).height +
        INNER_GAP +
        minStart +
        INNER_GAP +
        jumpH +
        directImageCost(headAt(span), story, span, sh.pageN, counts) +
        bulletsBoxCost(headAt(span), story, span)
      )
    }

    let found: Spot | null = null
    let whole = false
    for (let i = first; i < sheets.length && !found; i++) {
      const sh = sheets[i]!
      found = bestSpot(spans, (sp) => wholeH(sp, sh), i, i + 1)
      whole = found !== null
      found ??= bestSpot(spans, (sp) => startNeed(sp, sh), i, i + 1)
    }
    if (!found) {
      const nextN = nextPageN()
      const dummySheet: Sheet = {
        pageId: '',
        pageN: nextN,
        isNew: true,
        tops: Array.from({ length: columns }, () => (nextN === 1 ? frontTop : insideTop)),
        blocks: [],
        uShapeCount: 0,
        lShapeCount: 0
      }
      const fitsPage = spans.find((span) => wholeH(span, dummySheet) <= contentH)
      whole = fitsPage !== undefined
      found = whole ? onNewSheet(fitsPage!, wholeH(fitsPage!, dummySheet)) : onNewSheet(spans[0]!, startNeed(spans[0]!, dummySheet))
    }
    if (whole) {
      put(wholeAt(found.span, found.sheet)!, found)
      return found.sheet
    }

    let spot: Spot = found
    let start: Sheet | null = null
    const span = spot.span
    const w = columnSpan(setup, span)
    const head = headAt(span)
    let top = head
    let rest = body
    while (rest) {
      // The small title runs in before the text under the story's own top; withBody prints it again.
      const open = runIn(story, top)
      const style = { ...bodyStyle(ctx, span, story, lead && top === head && !open), runIn: open.length }
      const counts = countSheetShapes(spot.sheet)
      const imgCost = directImageCost(top, story, span, spot.sheet.pageN, counts)
      const bCost = bulletsBoxCost(top, story, span)
      const room = bottom - spot.slot.y - top.height - INNER_GAP - insetCost(top, story, span, lead && top === head, spot.sheet.pageN, counts) - imgCost - bCost
      const mayFit = estimate(span) * (rest.length / body.length) < room * 1.2
      let [now, later] = mayFit ? splitToFit(open + rest, style, w, room) : ['', open + rest]
      if (later) [now, later] = splitWithJump(open + rest, style, w, room, ctx)
      if (now.length > open.length) now = now.slice(open.length)
      else [now, later] = ['', rest]
      if (!now && spot.slot.y > contentTop(spot.sheet.pageN)) {
        // The text needs more room than estimated: this part goes to the next page with room.
        const need = top.height + INNER_GAP + minStart + INNER_GAP + jumpH + imgCost + bCost
        spot = bestSpot([span], () => need, sheets.indexOf(spot.sheet) + 1) ?? onNewSheet(span, need)
        continue
      }
      if (!now) {
        // A full page still couldn't start this frame: keep the story (never drop it) but cut at a word.
        const pageRoom = bottom - contentTop(spot.sheet.pageN) - top.height - INNER_GAP - insetCost(top, story, span, lead && top === head, spot.sheet.pageN, counts) - imgCost - bCost
        ;[now, later] = splitToFit(open + rest, style, w, Math.max(minStart, pageRoom))
        if (now.length > open.length) now = now.slice(open.length)
        else [now, later] = [rest, '']
      }
      start ??= spot.sheet
      const nextTop = continuationHeader(story, span, spot.sheet.pageN, ctx)
      const need = nextTop.height + INNER_GAP + minStart + INNER_GAP + jumpH
      const following = later ? bestSpot([span], () => need, sheets.indexOf(spot.sheet) + 1) : null
      const jump = later ? jumpTo(following?.sheet.pageN ?? nextPageN()) : undefined
      put(withBody(top, story, now, span, lead && top === head, ctx, jump, spot.sheet.pageN, counts), spot)
      if (!later) break
      if (top === head) continued++
      spot = following ?? onNewSheet(span, need)
      top = nextTop
      rest = later
    }
    return start!
  }

  const storySpans = (story: Story, body: string): number[] => spansFrom(pickSpan(story, bodyEstimate(body)))
  const wholeStory = (story: Story, first: number): Sheet =>
    flow(story, story.body, (span) => header(story, span, false, ctx), storySpans(story, story.body), first)

  /** A story's blocks on a sheet, their bounds and the page columns they cover. */
  interface StoryBox { blocks: Block[]; y0: number; y1: number; x0: number; x1: number; c0: number; c1: number }
  const storyBoxes = (sheet: Sheet): StoryBox[] => {
    const byId = new Map<string, StoryBox>()
    for (const b of sheet.blocks) {
      if (!b.story || b.story.role === 'panel' || b.story.newsId === '__masthead__' || b.story.newsId?.startsWith('__folio_')) continue
      const m = byId.get(b.story.newsId) ?? { blocks: [], y0: Infinity, y1: -Infinity, x0: Infinity, x1: -Infinity, c0: 0, c1: 0 }
      m.blocks.push(b)
      m.y0 = Math.min(m.y0, b.y)
      m.y1 = Math.max(m.y1, b.y + b.h)
      m.x0 = Math.min(m.x0, b.x)
      m.x1 = Math.max(m.x1, b.x + b.w)
      byId.set(b.story.newsId, m)
    }
    const step = colW + gutter
    for (const m of byId.values()) {
      m.c0 = Math.round((m.x0 - margins.left) / step)
      m.c1 = Math.round((m.x1 + gutter - margins.left) / step) - 1
    }
    return [...byId.values()]
  }

  /**
   * Gives every story a prepared clip border. The first/last clips reach the content edges and
   * neighbouring clips meet halfway through their gap, so even the final page is fully partitioned.
   */
  const addPanels = (sheet: Sheet): void => {
    const boxes = storyBoxes(sheet)

    // User requirement:
    // Exactly at most 2 news stories per page receive soft pastel background color.
    // ALL remaining news stories on that page must remain clean white paper (fill: null)!
    // Colors:
    // Page 1 (odd): Light Blue (#eaf2f8) & Light Green (#edf7ee)
    // Page 2 (even): Light Cream (#faf2e6) & Light Pink (#fdf0f2)
    // Page 3 (odd): Light Blue (#eaf2f8) & Light Green (#edf7ee)
    // Page 4 (even): Light Cream (#faf2e6) & Light Pink (#fdf0f2)
    const nonLeadBoxes = boxes.filter((b) => !b.blocks[0]?.story?.lead)
    const candidates = nonLeadBoxes.length ? nonLeadBoxes : boxes
    const isSingleReverseLead =
      boxes.length === 1 &&
      boxes[0]?.blocks[0]?.story?.lead &&
      storyById.get(boxes[0]?.blocks[0]?.story?.newsId ?? '')?.accent === 'reverse_banner'

    const targetBoxCount = isSingleReverseLead ? 0 : Math.min(2, candidates.length)

    const preferredIds: string[] = []
    for (const box of candidates) {
      const ref = box.blocks[0]?.story
      if (!ref) continue
      const storyObj = storyById.get(ref.newsId)
      if (storyObj && (storyObj.accent === 'highlight' || storyObj.composition === 'sidebar' || storyObj.layoutIntent === 'boxed')) {
        if (!preferredIds.includes(ref.newsId)) preferredIds.push(ref.newsId)
      }
    }

    for (const box of candidates) {
      if (preferredIds.length >= targetBoxCount) break
      const id = box.blocks[0]?.story?.newsId
      if (id && !preferredIds.includes(id)) {
        preferredIds.push(id)
      }
    }

    // STRICT CAP: exactly at most 2 stories per page!
    const boxedNewsIds = preferredIds.slice(0, targetBoxCount)
    const pageN = Math.max(1, sheet.pageN || 1)
    const isOddPage = pageN % 2 === 1
    const pageTints = isOddPage
      ? [NEWSPAPER_PASTEL_TINTS.lightBlue, NEWSPAPER_PASTEL_TINTS.lightGreen]
      : [NEWSPAPER_PASTEL_TINTS.lightCream, NEWSPAPER_PASTEL_TINTS.lightPink]

    const boxedNewsTints = new Map<string, string>()
    boxedNewsIds.forEach((id, k) => {
      boxedNewsTints.set(id, pageTints[k % pageTints.length]!)
    })

    const sheetTop = contentTop(sheet.pageN)
    const panels = boxes
      .filter((box) => {
        const ref = box.blocks[0]?.story
        return ref && boxedNewsTints.has(ref.newsId)
      })
      .map((box) => {
        const ref = box.blocks[0]!.story!
        const storyObj = storyById.get(ref.newsId)
        const assignedTint = boxedNewsTints.get(ref.newsId)!
        const strokeColor = PASTEL_BORDER_COLORS[assignedTint] ?? (storyObj ? (CATEGORY_COLOR[storyObj.category] ?? '#93c5fd') : '#93c5fd')
        const pad = 4
        const x = Math.max(margins.left, box.x0 - pad)
        const y = Math.max(sheetTop, box.y0 - pad)
        const w = Math.min(setup.width - margins.right - x, (box.x1 - box.x0) + 2 * pad)
        const isNearBottom = bottom - box.y1 < 60
        const h = isNearBottom
          ? Math.max((box.y1 - box.y0) + 2 * pad, bottom - y)
          : (box.y1 - box.y0) + 2 * pad

        return {
          ...makeShape('rounded', setup, { x, y, layerId: ctx.layerId }),
          w: Math.round(w),
          h: Math.round(h),
          radius: 4,
          fill: assignedTint,
          stroke: strokeColor,
          strokeWidth: 1.5,
          story: { ...ref, role: 'panel' as const }
        }
      })
    sheet.blocks = [...panels, ...sheet.blocks.filter((block) => block.story?.role !== 'panel')]
  }
  const shift = (box: StoryBox, dy: number): void => {
    for (const b of box.blocks) b.y += dy
    box.y0 += dy
    box.y1 += dy
  }
  const overlaps = (a: StoryBox, b: StoryBox): boolean => a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1 && a.y0 < b.y1 - 1 && b.y0 < a.y1 - 1
  const balanceColumns = (sheet: Sheet): void => {
    if (sheet.pageN === 1) return
    const score = (boxes: StoryBox[]): { max: number; squared: number } => {
      const feet = Array.from({ length: columns }, (_, c) => bottom - Math.max(margins.top, ...boxes.filter((b) => b.c0 <= c && c <= b.c1).map((b) => b.y1)))
      return { max: Math.max(...feet), squared: feet.reduce((sum, foot) => sum + foot * foot, 0) }
    }
    const better = (a: ReturnType<typeof score>, b: ReturnType<typeof score>): boolean =>
      a.max < b.max - 1 || (Math.abs(a.max - b.max) <= 1 && a.squared < b.squared - 1)

    // Each accepted move must improve the measured column-foot score; the cap bounds runtime.
    for (let pass = 0; pass < Math.min(12, sheet.blocks.length); pass++) {
      const boxes = storyBoxes(sheet)
      const current = score(boxes)
      let best: { box: StoryBox; col: number; dx: number; score: ReturnType<typeof score> } | null = null
      for (const box of boxes) {
        const span = box.c1 - box.c0 + 1
        for (let col = 0; col + span <= columns; col++) {
          if (col === box.c0) continue
          const x = colX(col)
          const dx = x - box.x0
          const moved = { ...box, x0: box.x0 + dx, x1: box.x1 + dx, c0: col, c1: col + span - 1 }
          if (moved.x0 < margins.left || moved.x1 > setup.width - margins.right) continue
          if (boxes.some((other) => other !== box && overlaps(moved, other))) continue
          const candidateScore = score(boxes.map((other) => (other === box ? moved : other)))
          if (better(candidateScore, current) && (!best || better(candidateScore, best.score))) {
            best = { box, col, dx, score: candidateScore }
          }
        }
      }
      if (!best) break
      for (const block of best.box.blocks) block.x += best.dx
    }
  }

  /** A story's single photo grows taller into empty room below it, up to the photo's own shape (so it is neither cropped more nor enlarged). */
  const growPhoto = (box: StoryBox, room: number): number => {
    const photos = box.blocks.filter((b): b is ImageBlock => b.type === 'image')
    const img = photos[0]
    if (photos.length !== 1 || !img || img.story?.lead || img.shape === 'circle' || !img.naturalW || !img.naturalH) return 0
    const aspect = img.naturalH / img.naturalW
    const tallest = img.w * Math.min(aspect, PHOTO_RATIO_MAX, img.assetId ? faceSafeRatios(img.assetId, aspect)[1] : Infinity)
    const add = Math.floor(Math.min(room, tallest - img.h))
    if (add < FOOT_SLACK / 2) return 0
    const below = img.y + img.h - 1
    for (const b of box.blocks) if (b !== img && b.y >= below) b.y += add
    img.h += add
    box.y1 += add
    return add
  }

  /** Every photo frame keeps the faces (or the main subject) in view, as the server found them. */
  const focusPhotos = (sheet: Sheet): void => {
    for (const b of sheet.blocks) {
      const info = b.type === 'image' && b.assetId ? photoInfo(b.assetId) : null
      if (b.type === 'image' && info) Object.assign(b, { focusX: info.focus[0], focusY: info.focus[1] })
    }
  }

  const nothing = { stories: 0, pages: [], continued: 0, repeats, notes: [], review: null, run }
  const jumps = new Map<string, string>()
  let leadArrangement: LeadLayout | null = null
  if (sheets[0]!.pageN === 1 && columns >= 2 && !steps.inside) {
    // Front page: lead plus up to FRONT_STORIES - 1 more, each with its headline and opening
    // paragraphs; whatever doesn't fit continues inside under a "continued from page 1" heading.
    const front = sheets[0]!
    const minBody = FRONT_MIN_LINES * styles.body.fontSize * styles.body.lineHeight
    const inside: { story: Story; body: string; jumpId?: string }[] = []

    /** The story cut to `room` at `slot` on the front page. Returns the height used, or null if not even its opening fits. */
    const frontPiece = (story: Story, span: number, lead: boolean, slot: Spot['slot'], room: number): number | null => {
      const head = header(story, span, lead, ctx, false)
      const whole = withBody(head, story, story.body, span, lead, ctx, undefined, 1)
      if (whole.height <= room) {
        put(whole, { sheet: front, slot, span })
        return whole.height
      }
      const bodyRoom = room - head.height - INNER_GAP
      if (bodyRoom < minBody) return null
      const open = runIn(story, head)
      const style = { ...bodyStyle(ctx, span, story, lead && !open), runIn: open.length }
      const cut = (fit: number): [Part | null, string] => {
        const [now, later] = splitWithJump(open + story.body, style, columnSpan(setup, span), fit, ctx)
        const mine = now.slice(open.length)
        return [mine ? withBody(head, story, mine, span, lead, ctx, later ? jumpTo(0) : undefined, 1) : null, later]
      }
      let fit = bodyRoom - insetCost(head, story, span, lead, 1)
      let [part, later] = cut(fit)
      // An inset portrait holds less text beside it than estimated: a line less until the story fits.
      while (part && part.height > room && fit > lineH) [part, later] = cut((fit -= lineH))
      if (!part || part.height > room) return null
      put(part, { sheet: front, slot, span })
      if (later) {
        inside.push({ story, body: later, jumpId: part.blocks.at(-1)!.id })
        continued++
      }
      return part.height
    }

    /**
     * The lead in the chosen arrangement (see LeadLayout). Classic is like Eenadu's big stories:
     * headline and deck across the top; below, the text runs down the first column (the small title
     * run in, else dateline and big first letter), under the photos side by side in the middle columns, and down the last column.
     * Every arrangement ends with the jump box when the text continues inside.
     */
    const leadModule = (story: Story, span: number, slot: Spot['slot'], room: number, layout: LeadLayout, mirror: boolean): number | null => {
      if (span < 3 || !story.body) return null
      const top = header(story, span, true, ctx, false, false)
      const W = columnSpan(setup, span)
      const one = columnSpan(setup, 1)
      const xOf = (col: number): number => col * (one + gutter)
      const photos = story.item.images.slice(0, 4)
      const at = { x: 0, y: 0, layerId: ctx.layerId }
      const blocks: Block[] = []
      const add = (b: Block, x: number, y: number, w: number, h: number, role: StoryRole | null): void => {
        const ref = role ? { story: { newsId: story.item.id, role, lead: true, category: story.category } } : {}
        blocks.push({ ...b, x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h), ...ref })
      }
      const addTop = (dy: number): number => {
        for (const b of top.blocks) blocks.push({ ...b, y: b.y + dy })
        return dy + top.height + INNER_GAP
      }
      let rest = story.body
      /** The small title, run in before the text of the first frame. */
      let open = runIn(story, top)
      let jumpId: string | undefined

      /** Dateline over a short rule at the start of the text; returns where the text starts. */
      const dateline = (x: number, y: number, w: number): number => {
        const found = rest.match(/^([^.!?\n:]{2,30}):\s+/)
        if (!found || found[1]!.trim().split(/\s+/).length > 4) return y
        const text = found[1]!.trim().replace(/\s*,\s*/g, ' – ')
        const style: TextStyle = { ...ctx.styles.kicker, fontSize: 15, bold: true, color: '#1a2233' }
        const h = measureText(text, style, w)
        add({ ...makeText('section', setup, at, text), style }, x, y, w, h, 'dateline')
        add({ ...makeShape('rect', setup, at), fill: '#1a2233', stroke: null, strokeWidth: 0 }, x, y + h + 2, w, 1, null)
        rest = rest.slice(found[0].length)
        return y + h + 3 + INNER_GAP
      }

      /** The photos side by side, `w` wide; returns their height. */
      const photoRow = (x: number, y: number, w: number, ratio: number, maxH: number): number => {
        if (!photos.length) return 0
        const assets = photos.map((id) => useDocument.getState().assets[id])
        const aspects = assets.map((a) => (a?.w && a.h ? a.h / a.w : ratio))
        // Calculate proportional widths so all photos share identical row height without cropping horizontal edges
        const invSum = aspects.reduce((sum, r) => sum + (r > 0 ? 1 / r : 1.7778), 0)
        const availableW = w - (photos.length - 1) * gutter
        const naturalH = availableW / invSum
        // Safe row height: do not exceed maxH or natural aspect
        const h = Math.round(Math.min(maxH, naturalH))

        let curX = x
        photos.forEach((id, i) => {
          const asset = assets[i]
          const r = aspects[i]!
          const imgW = photos.length === 1 ? w : Math.round(h / r)
          const actualW = i === photos.length - 1 ? (x + w - curX) : imgW
          add(makeImage(setup, at, id, asset?.w ?? 0, asset?.h ?? 0), curX, y, actualW, h, 'image')
          curX += actualW + gutter
        })
        if (!story.caption) return h
        const style = captionStyle(ctx.styles.body)
        const ch = measureText(story.caption, style, w)
        add({ ...makeText('caption', setup, at, story.caption), style }, x, y + h + CAPTION_GAP, w, ch, 'caption')
        return h + CAPTION_GAP + ch
      }

      /** Height ÷ width of the story's photos, respecting natural aspect ratio without side clipping. */
      const ratioOf = (min: number, max: number): number => {
        if (!photos.length) return (min + max) / 2
        const assets = photos.map((id) => useDocument.getState().assets[id]).filter(Boolean)
        const aspects = assets.map((a) => (a!.w && a!.h ? a!.h / a!.w : 0.5625))
        const avg = aspects.length ? aspects.reduce((s, a) => s + a, 0) / aspects.length : (min + max) / 2
        return Math.min(max, Math.max(min, avg))
      }

      /** The highlights as bullet points; returns where the next block starts. */
      const highlightsAt = (x: number, y: number, w: number): number => {
        if (!story.highlights.length) return y
        const style = highlightsStyle(ctx.styles.body)
        const text = bullets(story.highlights)
        const h = measureText(text, style, w)
        add({ ...makeText('body', setup, at, text), style }, x, y, w, h, 'highlights')
        return y + h + INNER_GAP
      }

      /** Centred "(continued on page N)" line when text is left; returns the bottom. */
      const jumpAt = (x: number, y: number, w: number): number => {
        if (!rest) return y
        const style = jumpStyle(ctx, 'right')
        const b: TextBlock = { ...makeText('section', setup, at, jumpTo(0)), style }
        add(b, x, y + INNER_GAP, w, jumpH, 'jump')
        jumpId = b.id
        return y + INNER_GAP + jumpH
      }

      /** Fills a text frame with as much of the remaining text as fits; returns its bottom. */
      const frame = (x: number, y: number, cols: number, w: number, maxH: number, drop: boolean): number => {
        if (!rest || maxH < minBody) return y
        const style = { ...bodyStyle(ctx, cols, story, drop && !open), runIn: open.length }
        const [now, later] = splitToFit(open + rest, style, w, maxH)
        if (now.length <= open.length) return y
        const h = measureText(now, style, w)
        add({ ...makeText('body', setup, at, now), style }, x, y, w, h, 'body')
        rest = later
        open = ''
        return y + h
      }

      /** The last text frame ends with a separate centred "(continued on page N)" line. */
      const lastFrame = (x: number, y: number, cols: number, w: number, maxH: number, drop: boolean): number => {
        if (!rest) return y
        const style = { ...bodyStyle(ctx, cols, story, drop && !open), runIn: open.length }
        const [now, later] = maxH >= minBody ? splitWithJump(open + rest, style, w, maxH, ctx) : ['', rest]
        if (now.length <= open.length) return jumpAt(x, y - INNER_GAP, w)
        const h = measureText(now, style, w)
        add({ ...makeText('body', setup, at, now), style }, x, y, w, h, 'body')
        rest = later
        open = ''
        if (later) {
          const jump = jumpStyle(ctx, 'right')
          const jh = measureText(jumpTo(0), jump, w)
          const b: TextBlock = { ...makeText('section', setup, at, jumpTo(0)), style: jump }
          add(b, x, y + h + 2, w, jh, 'jump')
          jumpId = b.id
          return y + h + 2 + jh
        }
        return y + h
      }

      /** Text across the whole story after `y`; returns the bottom. */
      const fullText = (y: number, drop: boolean): number => lastFrame(0, y, span, W, room - y, drop)

      let height: number
      if (layout === 'photoSide' && photos.length) {
        // L-Shape layout: Photo down one side, text beside it, and text continuing across full width underneath
        const y0 = addTop(0)
        const photoCols = Math.ceil(span / 2)
        const textCols = span - photoCols
        const xPhoto = mirror ? xOf(textCols) : 0
        const xText = mirror ? 0 : xOf(photoCols)
        const photoW = columnSpan(setup, photoCols)
        const textW = columnSpan(setup, textCols)
        const planned = Math.round(Math.min((room - y0) * 0.55, photoW * ratioOf(0.6, 1.15)))
        const besideEnd = frame(xText, y0, textCols, textW, planned, true)
        const sideEnd = highlightsAt(xPhoto, y0 + photoRow(xPhoto, y0, photoW, Infinity, planned) + INNER_GAP, photoW)
        height = fullText(Math.max(sideEnd, besideEnd + INNER_GAP), false)
      } else if (layout === 'columns' && story.highlights.length) {
        const y0 = addTop(0)
        const xSide = mirror ? xOf(span - 1) : 0
        const mainEnd = frame(mirror ? 0 : xOf(1), y0, span - 1, columnSpan(setup, span - 1), room - y0, true)
        const ySide = highlightsAt(xSide, y0, one)
        const sideEnd = lastFrame(xSide, ySide, 1, one, room - ySide, false)
        height = Math.max(mainEnd, sideEnd)
      } else if (layout === 'columns' || !photos.length) {
        height = fullText(addTop(0), true)
      } else if (span >= 3) {
        // Authentic Broadsheet U-Shape Layout (Default for Lead story with photos):
        // 1. Headline & Deck across all columns (span)
        // 2. Photo placed in center columns with edge-to-edge cover fit (no white bars)
        // 3. News text filled in Left column(s) up to photo height
        // 4. News text filled in Right column(s) up to photo height
        // 5. Remaining news text continues across ALL columns underneath the photo!
        const y0 = addTop(0)
        const imgCols = span >= 6 ? 2 : span >= 4 ? 2 : 1
        const sideCols = Math.max(1, Math.floor((span - imgCols) / 2))
        const leftCols = sideCols
        const rightCols = Math.max(1, span - imgCols - leftCols)

        const leftW = columnSpan(setup, leftCols)
        const imgW = columnSpan(setup, imgCols)
        const rightW = columnSpan(setup, rightCols)
        const xLeft = 0
        const xImg = xOf(leftCols)
        const xRight = xOf(leftCols + imgCols)

        const asset = useDocument.getState().assets[photos[0]!]
        const r = asset?.w && asset.h ? asset.h / asset.w : 0.62
        const maxH = Math.round((room - y0) * 0.45)
        const imgH = Math.round(Math.min(maxH, Math.max(imgW * 0.55, imgW * r)))

        // Add centered photo with cover fit (eliminates white side margins completely)
        add({ ...makeImage(setup, at, photos[0]!, asset?.w ?? 0, asset?.h ?? 0, 'cover'), shape: story.shape ?? 'rectangle' }, xImg, y0, imgW, imgH, 'image')

        let photoTotalH = imgH
        if (story.caption) {
          const capStyle = captionStyle(ctx.styles.body)
          const ch = measureText(story.caption, capStyle, imgW)
          add({ ...makeText('caption', setup, at, story.caption), style: capStyle }, xImg, y0 + imgH + CAPTION_GAP, imgW, ch, 'caption')
          photoTotalH = imgH + CAPTION_GAP + ch
        }

        // Left column(s) news text
        const yLeft = open ? y0 : dateline(0, y0, leftW)
        const leftMaxH = Math.max(minBody, photoTotalH - (yLeft - y0))
        const leftStyle = bodyStyle(ctx, leftCols, story, true)
        const [leftText, restAfterLeft] = splitToFit(open + rest, leftStyle, leftW, leftMaxH)
        let lh = 0
        if (leftText && leftText.length > open.length) {
          lh = measureText(leftText, leftStyle, leftW)
          add({ ...makeText('body', setup, at, leftText), style: leftStyle }, xLeft, yLeft, leftW, lh, 'body')
          rest = restAfterLeft
          open = ''
        }

        // Right column(s) news text
        const rightStyle = bodyStyle(ctx, rightCols, story, false)
        const [rightText, restAfterRight] = splitToFit(rest, rightStyle, rightW, photoTotalH)
        let rh = 0
        if (rightText) {
          rh = measureText(rightText, rightStyle, rightW)
          add({ ...makeText('body', setup, at, rightText), style: rightStyle }, xRight, y0, rightW, rh, 'body')
          rest = restAfterRight
        }

        // Continue remaining text across ALL span columns underneath the photo!
        const topEnd = Math.max(photoTotalH, lh > 0 ? (yLeft - y0) + lh : 0, rh)
        const yUnder = y0 + topEnd + INNER_GAP
        height = fullText(yUnder, false)
      } else {
        let y = addTop(0)
        y += photoRow(0, y, W, ratioOf(0.42, 0.62), (room - y) * 0.5) + INNER_GAP
        height = fullText(highlightsAt(0, y, W), true)
      }
      put({ blocks, height }, { sheet: front, slot, span })
      if (rest) {
        inside.push({ story, body: rest, jumpId })
        continued++
      }
      return height
    }

    const count = frontCount
    const [lead, ...others] = stories.slice(0, count)
    const shown = Math.max(1, Math.min(2, lead!.item.images.length))
    const photoW = (l: LeadLayout, span: number): number => {
      const cols = l === 'classic' ? span - 2 : l === 'photoSide' ? Math.ceil(span / 2) : span
      return (columnSpan(setup, cols) - (shown - 1) * gutter) / shown
    }
    const sharpAt = (l: LeadLayout, span: number): boolean =>
      lead!.item.images.slice(0, 2).every((id) => photoW(l, span) <= photoMaxW(id))
    const fits = leadLayouts(lead!, (l) => photoW(l, leadSpan))
    const preferred = preferences.layout(lead!.item.images.length)
    const layout = preferred && fits.includes(preferred) ? preferred
      : plan?.layout && fits.includes(plan.layout) ? plan.layout
      : fits.includes(profile.layout) ? profile.layout : fits[0]!
    leadArrangement = layout
    if (steps.clip) {
      // One story fills its clip as the editor left it: the text is cut (it continues inside) or the photo grows into spare room.
      const c = steps.clip
      const story = stories.find((s) => s.item.id === c.newsId)
      if (!story) return { ...nothing, fill: null }
      const step = colW + gutter
      const col = Math.min(columns - 1, Math.max(0, Math.round((c.x - margins.left) / step)))
      const span = Math.min(columns - col, Math.max(1, Math.round((c.w + gutter) / step)))
      const slot = { col, y: Math.max(margins.top, Math.round(c.y)) }
      const room = Math.min(bottom, c.y + c.h) - slot.y
      const area = columnSpan(setup, span) * room
      const own = { photoFirst: story.photoFirst, eyebrow: story.eyebrow, main: story.main, options: story.options }
      /** Short of its clip, the story's photos side by side grow taller (cropping their sides, never a face) into the room under them. */
      const growRow = (blocks: Block[], foot: number): void => {
        const photos = blocks.filter((b): b is ImageBlock => b.type === 'image' && b.shape !== 'circle')
        const first = photos[0]
        if (!first) return
        const row = photos.filter((b) => Math.abs(b.y - first.y) < 1 && Math.abs(b.h - first.h) < 1)
        const x0 = Math.min(...row.map((b) => b.x))
        const x1 = Math.max(...row.map((b) => b.x + b.w))
        const under = blocks.filter((b) => b.x < x1 - 1 && b.x + b.w > x0 + 1)
        const tallest = (b: ImageBlock): number => {
          const naturalAspect = b.naturalW && b.naturalH ? b.naturalH / b.naturalW : 0.66
          return b.w * Math.min(naturalAspect, PHOTO_RATIO_MAX)
        }
        const add = Math.floor(Math.min(foot - Math.max(...under.map((b) => b.y + b.h)), ...row.map((b) => tallest(b) - b.h)))
        if (add < FOOT_SLACK / 2) return
        const below = first.y + first.h - 1
        for (const b of under) if (b.y >= below) b.y += add
        for (const b of row) b.h += add
      }
      const leadAll = story === lead ? leadLayouts(story, (l) => photoW(l, span)) : []
      const count = story === lead ? Math.max(1, leadAll.length) * 2 : vary(story, 0)
      /** The story in its `k`-th arrangement, and the white space it leaves in the clip. */
      const attempt = (k: number) => {
        front.blocks = []
        inside.length = 0
        Object.assign(story, own)
        let l: LeadLayout = layout
        let used: number | null
        if (story === lead) {
          l = leadAll.length ? leadAll[(Math.max(0, leadAll.indexOf(layout)) + (k >> 1)) % leadAll.length]! : layout
          used = leadModule(story, span, slot, room, l, (pick('mirror') + k) % 2 === 1) ?? frontPiece(story, span, true, slot, room)
        } else {
          vary(story, k)
          used = frontPiece(story, span, false, slot, room)
        }
        if (used === null) return null
        growRow(front.blocks, slot.y + room)
        const filled = front.blocks.reduce((a, b) => (b.story?.role === 'jump' ? a : a + b.w * b.h), 0)
        const cut = inside.find((i) => i.story === story && i.jumpId)
        return { k, l, blocks: front.blocks, cut, empty: Math.max(0, area - filled) }
      }
      // The arrangements that leave the least white space come first; within a few percent, the planned order holds.
      // Arrangements that print the same (a mirror of a full-width photo, say) count once.
      const looks = new Set<string>()
      const tried = Array.from({ length: count }, (_, k) => attempt(k)).filter((t): t is NonNullable<typeof t> => {
        if (!t) return false
        const look = t.blocks.map((b) => `${b.story?.role}:${Math.round(b.x)},${Math.round(b.y)},${Math.round(b.w)},${Math.round(b.h)}:${b.type === 'text' ? b.text.length : ''}`).join('|')
        return !looks.has(look) && !!looks.add(look)
      })
      if (!tried.length) return { ...nothing, fill: null }
      const bucket = area * 0.03
      tried.sort((a, b) => Math.round(a.empty / bucket) - Math.round(b.empty / bucket) || a.k - b.k)
      const best = tried[c.variant % tried.length]!
      const chosen = attempt(best.k)!
      leadArrangement = chosen.l
      const isSecondary = story !== lead
      const secondaryIdx = Math.max(0, stories.indexOf(story) - 1)
      const isBoxed = isSecondary && secondaryIdx < 2
      const clipTint = isBoxed
        ? (secondaryIdx === 0
            ? NEWSPAPER_PASTEL_TINTS.lightBlue
            : NEWSPAPER_PASTEL_TINTS.lightGreen)
        : null
      const panelFill = clipTint
      const strokeColor = isBoxed
        ? (PASTEL_BORDER_COLORS[panelFill!] ?? (CATEGORY_COLOR[story.category] ?? '#93c5fd'))
        : RULE_COLOR
      const panel = {
        ...makeShape('rect', setup, { x: c.x, y: c.y, layerId: ctx.layerId }),
        w: Math.round(c.w),
        h: Math.round(c.h),
        fill: panelFill,
        stroke: strokeColor,
        strokeWidth: isBoxed ? 1.5 : 1,
        story: { newsId: story.item.id, role: 'panel' as const, lead: story === lead, category: story.category }
      }
      front.blocks = [panel, ...neutralBlocks(chosen.blocks)]
       focusPhotos(front)
      const jump = chosen.cut && front.blocks.find((b) => b.id === chosen.cut!.jumpId)
      if (jump?.type === 'text') jump.text = jumpTo(front.pageN + 1)
      const rest = chosen.cut ? { body: chosen.cut.body, jumpId: chosen.cut.jumpId! } : null
      return { ...nothing, stories: 1, continued: rest ? 1 : 0, fill: { blocks: front.blocks, variants: tried.length, rest } }
    }
    const fullWidthPhoto = layout === 'photoTop' || layout === 'photoFirst'
    const editionMode: EditionMode = plan?.editionMode ?? (
      lead && lead.importance >= 9 ? 'lead_dominant' :
      lead && (lead.category === 'sports' || lead.category === 'movies' || lead.item.images.length >= 2) ? 'image_led' :
      'balanced'
    )
    const wide =
      editionMode === 'lead_dominant'
        ? true
        : editionMode === 'balanced'
          ? false
          : (count <= WIDE_LEAD_STORIES && (!fullWidthPhoto || sharpAt(layout, columns))) ||
            (fullWidthPhoto && sharpAt(layout, columns) && pick('wide') % 3 === 0)
    const hasOtherUShape = others.some((s) => s.layoutIntent === 'u_shape')
    const frontSpan = wide ? columns : (editionMode === 'balanced' || hasOtherUShape) && columns >= 6 ? Math.round(columns / 2) : leadSpan
    const leadCol = !wide && pick('side') % 2 === 1 && editionMode !== 'balanced' ? columns - frontSpan : 0
    const contentHFront = bottom - frontTop
    const leadNeed = header(lead!, frontSpan, true, ctx, false).height + 2 * INNER_GAP + jumpH +
      LEAD_MIN_LINES * styles.body.fontSize * styles.body.lineHeight
    const leadRoom = count === 1 ? contentHFront : Math.min(contentHFront * LEAD_MAX_SHARE, Math.max(contentHFront * (plan?.layout ? LEAD_SHARE : profile.share), leadNeed))
    const leadSlot = { col: leadCol, y: frontTop }
    const placeLead = (room: number): number | null => {
      const h =
        leadModule(lead!, frontSpan, leadSlot, room, layout, pick('mirror') % 2 === 1) ??
        frontPiece(lead!, frontSpan, true, leadSlot, room)
      if (h === null) inside.push({ story: lead!, body: '' })
      return h
    }

    type Stack = { col: number; span: number; y: number }
    /** The rest of the page as column stacks: beside the lead (full height) and under it. */
    const stacksFor = (leadH: number | null): Stack[] => {
      const stacks: Stack[] = []
      const addStacks = (from: number, to: number, y: number, step = restSpan): void => {
        for (let c = from; c < to; c += step) {
          const span = to - c < 2 * step ? to - c : step
          stacks.push({ col: c, span, y })
          if (span !== step) break
        }
      }
      const sideStep = (editionMode === 'balanced' || hasOtherUShape) && columns >= 6 ? Math.round(columns / 2) : restSpan
      if (leadCol === 0) addStacks(frontSpan, columns, frontTop, sideStep)
      else addStacks(0, leadCol, frontTop, sideStep)
      // Under a full-width lead, few stories share the width instead of leaving empty columns.
      const underStep = wide ? Math.max(hasOtherUShape && columns >= 6 ? 3 : restSpan, Math.floor(columns / Math.max(1, others.length))) : restSpan
      if (leadH !== null) addStacks(leadCol, leadCol + frontSpan, frontTop + leadH + STORY_GAP, underStep)
      else if (wide) addStacks(0, columns, frontTop, underStep)
      return stacks
    }

    /** Stories per stack in proportion to its area (largest remainder); no stack left empty while stories remain. */
    const countsFor = (stacks: Stack[]): number[] => {
      const area = (s: Stack): number => s.span * Math.max(0, bottom - s.y)
      const total = stacks.reduce((a, s) => a + area(s), 0)
      const exact = stacks.map((s) => (total ? (others.length * area(s)) / total : 0))
      const counts = exact.map(Math.floor)
      const byRemainder = exact.map((e, i) => [e - counts[i]!, i] as const).sort((a, b) => b[0] - a[0])
      for (let k = counts.reduce((a, b) => a + b, 0), j = 0; stacks.length && k < others.length; k++, j++) {
        counts[byRemainder[j % stacks.length]![1]]!++
      }
      for (let empty = counts.indexOf(0); empty >= 0 && Math.max(...counts) > 1; empty = counts.indexOf(0)) {
        counts[counts.indexOf(Math.max(...counts))]!--
        counts[empty] = 1
      }
      return counts
    }

    /** Height a story needs at least on the front page: headline, photo and a few lines (or all of it, if shorter). */
    const needOf = (story: Story, span: number): number => {
      const head = header(story, span, false, ctx, false)
      const least = head.height + 2 * INNER_GAP + Math.max(minBody, insetSize(story, span, false, setup, 1)) + jumpH
      return Math.min(withBody(head, story, story.body, span, false, ctx, undefined, 1).height, least)
    }
    const sum = (xs: number[]): number => xs.reduce((a, b) => a + b, 0)
    const wholeOf = (story: Story, span: number): number =>
      withBody(header(story, span, false, ctx, false), story, story.body, span, false, ctx, undefined, 1).height

    /**
     * Room per story: each gets what it needs; the rest goes to the stories that continue inside,
     * in proportion to their clip (large 3, medium 2, small 1), so a short story printed whole
     * leaves no hole at the column foot.
     */
    const sharesOf = (room: number, needs: number[], wholes: number[], weights: number[]): number[] => {
      const shares = [...needs]
      let left = room - sum(needs)
      let open = shares.map((_, i) => i).filter((i) => wholes[i]! > shares[i]!)
      while (left > 0.5 && open.length) {
        const total = sum(open.map((i) => weights[i]!))
        const each = (i: number): number => (left * weights[i]!) / total
        const done = open.filter((i) => wholes[i]! - shares[i]! <= each(i))
        if (!done.length) {
          for (const i of open) shares[i]! += each(i)
          break
        }
        for (const i of done) {
          left -= wholes[i]! - shares[i]!
          shares[i] = wholes[i]!
        }
        open = open.filter((i) => !done.includes(i))
      }
      return shares
    }

    const memo = new Map<string, number>()
    const cached = (key: string, f: () => number): number => memo.get(key) ?? memo.set(key, f()).get(key)!
    const needAt = (s: Story, span: number): number => cached(`n|${s.item.id}|${span}`, () => needOf(s, span))
    const wholeAt = (s: Story, span: number): number => cached(`w|${s.item.id}|${span}`, () => wholeOf(s, span))
    const extra = stories.slice(count)

    /**
     * The front-page stories shared out over the stacks under a lead `leadH` tall. Short stories
     * leave a stack's foot empty while another stack cuts its stories: a story (not a stack's first)
     * moves to the stack with room. With `pull`, when no move helps, the most important story meant
     * for inside that fits goes into the hole, as a desk fills a column with a brief.
     */
    const arrange = (leadH: number | null, pull: boolean, start?: Story[][]) => {
      const stacks = stacksFor(leadH)
      const roomOf = (si: number, list: Story[]): number => bottom - stacks[si]!.y - Math.max(0, list.length - 1) * STORY_GAP
      const fitsIn = (si: number, list: Story[]): boolean =>
        list.length <= 1 || sum(list.map((s) => needAt(s, stacks[si]!.span))) <= roomOf(si, list)
      /** Room left at the stack's foot when all its stories are printed whole (negative: some story is cut). */
      const spareOf = (si: number, list: Story[]): number => roomOf(si, list) - sum(list.map((s) => wholeAt(s, stacks[si]!.span)))
      const holeOf = (si: number, list: Story[]): number => Math.max(0, spareOf(si, list))

      const assigned: Story[][] = []
      if (start?.length === stacks.length) assigned.push(...start.map((list) => [...list]))
      else {
        const counts = countsFor(stacks)
        for (let si = 0, next = 0; si < stacks.length; next += counts[si]!, si++) assigned.push(others.slice(next, next + counts[si]!))
      }
      const pulled = new Set<Story>()
      const ranked = (list: Story[]): Story[] => list.sort((x, y) => stories.indexOf(x) - stories.indexOf(y))
      // Holes count squared: one big hole is worse than two small ones, so the feet also even out.
      const sq = (v: number): number => v * v
      type Change = { gain: number; apply: () => void }
      const better = (a: Change | null, b: Change): Change | null => (b.gain > (a?.gain ?? sq(2 * lineH)) ? b : a)
      const bestMove = (): Change | null => {
        let best: Change | null = null
        for (const [ai, a] of assigned.entries()) {
          const hole = holeOf(ai, a)
          if (hole < minStart) continue
          for (const [bi, b] of assigned.entries()) {
            if (bi === ai) continue
            for (const s of b.slice(1)) {
              const a2 = ranked([...a, s])
              const b2 = b.filter((x) => x !== s)
              if (!fitsIn(ai, a2)) continue
              const gain = sq(hole) + sq(holeOf(bi, b)) - sq(holeOf(ai, a2)) - sq(holeOf(bi, b2))
              const apply = (): void => {
                assigned[ai] = a2
                assigned[bi] = b2
              }
              best = better(best, { gain, apply })
            }
          }
        }
        return best
      }
      const bestPull = (): Change | null => {
        let best: Change | null = null
        for (const [ai, a] of assigned.entries()) {
          const hole = holeOf(ai, a)
          if (hole < minStart) continue
          // A brief goes in only where it and the stories around it print whole: no story is cut for it.
          for (const s of extra) {
            const a2 = ranked([...a, s])
            if (pulled.has(s) || spareOf(ai, a2) < 0) continue
            const apply = (): void => {
              assigned[ai] = a2
              pulled.add(s)
            }
            best = better(best, { gain: sq(hole) - sq(holeOf(ai, a2)), apply })
          }
        }
        return best
      }
      for (let round = 0; round < 2 * stories.length; round++) {
        const change = bestMove() ?? (pull ? bestPull() : null)
        if (!change) break
        change.apply()
      }
      const holes = assigned.map((list, si) => holeOf(si, list))
      return { stacks, assigned, pulled, holes }
    }

    // When the lead continues inside while every stack under it would end short, the lead takes that room first.
    const saved = { blocks: front.blocks.length, tops: [...front.tops], inside: inside.length, continued }
    let leadH = placeLead(leadRoom)
    let start: Story[][] | undefined
    const leadCut = inside.some((i) => i.story === lead && i.jumpId)
    if (leadCut && leadH !== null) {
      const trial = arrange(leadH, false)
      const under = trial.holes.filter((_, si) => trial.stacks[si]!.y > frontTop)
      // A line short of the whole hole: text breaks at whole lines, and no story under it should be cut for the lead.
      const grow = (under.length ? Math.min(...under) : 0) - lineH
      if (grow >= 2 * lineH) {
        front.blocks.length = saved.blocks
        front.tops = saved.tops
        inside.length = saved.inside
        continued = saved.continued
        leadH = placeLead(Math.min(contentHFront, leadRoom + grow))
        start = trial.assigned
      }
    }
    const { stacks, assigned, pulled } = arrange(leadH, true, start)
    if (!stacks.length) for (const story of others) inside.push({ story, body: story.body })

    // Stories a stack can't hold move on to the next stack.
    let carry: Story[] = []
    stacks.forEach((stack, si) => {
      const mine = [...carry, ...assigned[si]!]
      const needs = mine.map((s) => needOf(s, stack.span))
      carry = []
      while (mine.length > 1 && sum(needs) + (mine.length - 1) * STORY_GAP > bottom - stack.y) {
        carry.unshift(mine.pop()!)
        needs.pop()
      }
      const room = bottom - stack.y - (mine.length - 1) * STORY_GAP
      const shares = sharesOf(room, needs, mine.map((s) => wholeOf(s, stack.span)), mine.map((s) => CLIP_WEIGHT[s.clip ?? 'medium']))
      let y = stack.y
      let planned = stack.y
      mine.forEach((story, i) => {
        // What an earlier story left unused (its text breaks at a whole line) passes on.
        const share = i === mine.length - 1 ? bottom - y : shares[i]! + planned - y
        planned += shares[i]! + STORY_GAP
        const used = frontPiece(story, stack.span, false, { col: stack.col, y }, share)
        if (used === null) inside.push({ story, body: story.body })
        else y += used + STORY_GAP
      })
    })
    for (const story of carry) inside.push({ story, body: story.body })

    // Inside pages: the continued parts first (so they land on page 2), then the other news.
    for (const item of inside) {
      if (item.story === lead && leadH === null) {
        flow(lead!, lead!.body, (span) => header(lead!, span, true, ctx), [leadSpan], 0, true)
        continue
      }
      if (!item.jumpId) {
        wholeStory(item.story, 1)
        continue
      }
      const story = item.story
      const start = flow(story, item.body, (span) => continuationHeader(story, span, front.pageN, ctx), storySpans(story, item.body), 1)
      const jump = front.blocks.find((b) => b.id === item.jumpId)
      if (jump?.type === 'text') jump.text = jumpTo(start.pageN)
    }
    for (const story of extra) if (!pulled.has(story)) wholeStory(story, 1)
  } else if (steps.inside) {
    // The front page was designed clip by clip: its continued parts first (so they land on the next page), then the other news.
    const frontN = doc0.pages.findIndex((p) => p.id === steps.inside!.pageId) + 1
    const onFront = new Set(steps.inside.front.map((f) => f.newsId))
    for (const { newsId, rest } of steps.inside.front) {
      const story = stories.find((s) => s.item.id === newsId)
      if (!story || !rest) continue
      const start = flow(story, rest.body, (span) => continuationHeader(story, span, frontN, ctx), storySpans(story, rest.body), 0)
      jumps.set(rest.jumpId, jumpTo(start.pageN))
      continued++
    }
    for (const story of stories) if (!onFront.has(story.item.id)) wholeStory(story, 0)
  } else {
    stories.forEach((story, i) => {
      if (i > 0) return void wholeStory(story, 0)
      flow(story, story.body, (span) => header(story, span, true, ctx), [leadSpan], 0, true)
    })
  }

  for (const sheet of sheets) focusPhotos(sheet)

  /** Opens the gaps between the stories stacked in exactly `box`'s columns (each by at most MAX_GAP_OPEN); returns the room used. */
  const openGaps = (boxes: StoryBox[], box: StoryBox, room: number): number => {
    const stack = boxes.filter((b) => b.c0 === box.c0 && b.c1 === box.c1).sort((a, b) => a.y0 - b.y0)
    const gaps = stack.length - 1
    // A story partly in these columns, lower than the stack's top, would be run into when the stack moves.
    const blocked = boxes.some((b) => !stack.includes(b) && b.c0 <= box.c1 && b.c1 >= box.c0 && b.y1 > stack[0]!.y0)
    if (gaps < 1 || blocked) return 0
    const each = Math.floor(Math.min(room / gaps, MAX_GAP_OPEN))
    if (each < 2) return 0
    stack.forEach((b, i) => shift(b, each * i))
    return each * gaps
  }

  // Fit the final full-width body in each independent stack. Never stretch a
  // frame without re-typesetting its text, or move part of an inset/jump.
  const fitStack = (boxes: StoryBox[], foot: StoryBox, spare: number): number => {
    const stack = boxes.filter(b => b.c0 === foot.c0 && b.c1 === foot.c1).sort((a, b) => a.y0 - b.y0)
    if (boxes.some(b => !stack.includes(b) && b.c0 <= foot.c1 && b.c1 >= foot.c0 && b.y1 > stack[0]!.y0)) return spare
    const endings = stack.map(box => box.blocks.find((b): b is TextBlock =>
      b.type === 'text' && b.story?.role === 'body' && b.y + b.h >= box.y1 - 1 &&
      b.w >= box.x1 - box.x0 - 1 && !b.style.dropCap && b.text.length > 80))
    let remainingHeight = endings.reduce((sum, b) => sum + (b?.h ?? 0), 0)
    let offset = 0
    for (const [i, box] of stack.entries()) {
      if (offset) shift(box, offset)
      const body = endings[i]
      if (!body || spare < 2) continue
      const target = Math.floor(spare * body.h / remainingHeight)
      remainingHeight -= body.h
      let best = 0
      let chosen = body.style
      for (const extra of [0, .5, 1]) {
        for (const leading of [.04, .08, .12, .16]) {
          const style = { ...body.style, fontSize: body.style.fontSize + extra,
            lineHeight: Math.min(1.68, body.style.lineHeight + leading) }
          const h = measureText(body.text, style, body.w)
          const gain = h - body.h
          if (gain <= best || gain > target) continue
          const overflow = textOverflow(body.text, style, body.w, h)
          if (overflow.vertical > 1 || overflow.horizontal > 1) continue
          chosen = style
          best = gain
        }
      }
      body.style = chosen
      body.h += best
      box.y1 += best
      offset += best
      spare -= best
    }
    return spare
  }

  // Roll back the whole sheet on collision or a failed bounds check.
  const rebalance = (sheet: Sheet): void => {
    const before = sheet.blocks
    sheet.blocks = sheet.blocks.map((b) => ({ ...b }))
    const boxes = storyBoxes(sheet)
    const foot = (c: number): number => Math.max(margins.top, ...boxes.filter((b) => b.c0 <= c && c <= b.c1).map((b) => b.y1))
    for (const box of [...boxes].sort((a, b) => a.y1 - b.y1)) {
      let room = bottom - box.y1
      const last = Array.from({ length: box.c1 - box.c0 + 1 }, (_, i) => box.c0 + i).every((c) => foot(c) <= box.y1 + 0.5)
      if (!last || room < FOOT_SLACK) continue
      room -= growPhoto(box, room)
      if (!steps.clip && room >= FOOT_SLACK) room = fitStack(boxes, box, room)
      if (room >= FOOT_SLACK) openGaps(boxes, box, room)
    }
    const after = storyBoxes(sheet)
    const fits = sheet.blocks.every((b) => !b.story || b.y + b.h <= bottom + 1)
    if (!fits || after.some((a, i) => after.slice(i + 1).some((b) => overlaps(a, b)))) sheet.blocks = before
  }
  const storyById = new Map(stories.map((s) => [s.item.id, s]))

  /**
   * Editorial column balancing for inside sheets and the final page:
   * Evaluates alternative story placement permutations (stacking shorter stories,
   * adjusting multi-column spans, using top/bottom feature banners) to minimize
   * column height variance (target <= 10%) and eliminate lopsided empty vertical voids.
   */
  const balanceInsideSheet = (sheet: Sheet): void => {
    if (sheet.pageN === 1) return // Front page has its own lead & stacks arrangement
    const boxes = storyBoxes(sheet)
    if (boxes.length < 2) return

    // Collect story information for stories present on this sheet
    const items: { story: Story; box: StoryBox; text: string; isContinuation: boolean; origSpan: number }[] = []
    for (const box of boxes) {
      const s = storyById.get(box.blocks[0]!.story!.newsId)
      if (!s) continue
      const isCont = sheets.slice(0, sheets.indexOf(sheet)).some((prev) =>
        prev.blocks.some((b) => b.story?.newsId === s.item.id)
      )
      const storyBlocks = box.blocks.filter((b): b is TextBlock => b.type === 'text' && b.story?.role === 'body')
      const text = isCont ? storyBlocks.map((b) => b.text).join('\n\n') || s.body : s.body
      items.push({ story: s, box, text, isContinuation: isCont, origSpan: box.c1 - box.c0 + 1 })
    }

    if (items.length !== boxes.length) return

    // Measure current feet
    const currentFeet = Array.from({ length: columns }, (_, c) => {
      const colBoxes = boxes.filter((b) => b.c0 <= c && c <= b.c1)
      return bottom - Math.max(margins.top, ...colBoxes.map((b) => b.y1))
    })
    const currentVariance = Math.max(...currentFeet) - Math.min(...currentFeet)
    const currentMaxFoot = Math.max(...currentFeet)

    // If variance is already small (<= 10% of contentH) and no huge empty foot (<= 15%), already well-balanced
    if (currentVariance <= contentH * 0.10 && currentMaxFoot <= contentH * 0.15) return

    const makePart = (it: typeof items[0], span: number): Part => {
      const top = it.isContinuation
        ? continuationHeader(it.story, span, sheet.pageN - 1, ctx)
        : header(it.story, span, false, ctx, false)
      return withBody(top, it.story, it.text, span, false, ctx, undefined, sheet.pageN)
    }

    interface CandidateSlot {
      itemIndex: number
      col: number
      span: number
      yType: 'top' | 'after_col' | 'after_max'
      targetCol?: number
    }
    type CandidatePlan = CandidateSlot[]

    const plans: CandidatePlan[] = []
    const N = items.length

    if (N === 2) {
      // Plan 1: Equal 3+3 (cols 0..2, cols 3..5)
      plans.push([
        { itemIndex: 0, col: 0, span: 3, yType: 'top' },
        { itemIndex: 1, col: 3, span: 3, yType: 'top' }
      ])
      plans.push([
        { itemIndex: 1, col: 0, span: 3, yType: 'top' },
        { itemIndex: 0, col: 3, span: 3, yType: 'top' }
      ])
      // Plan 2: 4+2
      plans.push([
        { itemIndex: 0, col: 0, span: 4, yType: 'top' },
        { itemIndex: 1, col: 4, span: 2, yType: 'top' }
      ])
      plans.push([
        { itemIndex: 1, col: 0, span: 4, yType: 'top' },
        { itemIndex: 0, col: 4, span: 2, yType: 'top' }
      ])
      // Plan 3: 2+4
      plans.push([
        { itemIndex: 0, col: 0, span: 2, yType: 'top' },
        { itemIndex: 1, col: 2, span: 4, yType: 'top' }
      ])
      plans.push([
        { itemIndex: 1, col: 0, span: 2, yType: 'top' },
        { itemIndex: 0, col: 2, span: 4, yType: 'top' }
      ])
      // Plan 4: Stacked full-width banners (span 6)
      plans.push([
        { itemIndex: 0, col: 0, span: 6, yType: 'top' },
        { itemIndex: 1, col: 0, span: 6, yType: 'after_col', targetCol: 0 }
      ])
      plans.push([
        { itemIndex: 1, col: 0, span: 6, yType: 'top' },
        { itemIndex: 0, col: 0, span: 6, yType: 'after_col', targetCol: 0 }
      ])
    } else if (N === 3) {
      // 3 stories on 6 columns:
      for (let single = 0; single < 3; single++) {
        const pair = [0, 1, 2].filter((i) => i !== single)
        const pA = pair[0]!
        const pB = pair[1]!
        const orders: [number, number][] = [[pA, pB], [pB, pA]]

        // Pattern 1a: single 3-col on left (0..2), pair stacked on right (3..5)
        for (const [p1, p2] of orders) {
          plans.push([
            { itemIndex: single, col: 0, span: 3, yType: 'top' },
            { itemIndex: p1, col: 3, span: 3, yType: 'top' },
            { itemIndex: p2, col: 3, span: 3, yType: 'after_col', targetCol: 3 }
          ])
        }

        // Pattern 1b: single 3-col on right (3..5), pair stacked on left (0..2)
        for (const [p1, p2] of orders) {
          plans.push([
            { itemIndex: single, col: 3, span: 3, yType: 'top' },
            { itemIndex: p1, col: 0, span: 3, yType: 'top' },
            { itemIndex: p2, col: 0, span: 3, yType: 'after_col', targetCol: 0 }
          ])
        }

        // Pattern 2a: single 4-col on left (0..3), pair stacked on right (4..5)
        for (const [p1, p2] of orders) {
          plans.push([
            { itemIndex: single, col: 0, span: 4, yType: 'top' },
            { itemIndex: p1, col: 4, span: 2, yType: 'top' },
            { itemIndex: p2, col: 4, span: 2, yType: 'after_col', targetCol: 4 }
          ])
        }

        // Pattern 2b: pair stacked on left (0..1), single 4-col on right (2..5)
        for (const [p1, p2] of orders) {
          plans.push([
            { itemIndex: p1, col: 0, span: 2, yType: 'top' },
            { itemIndex: p2, col: 0, span: 2, yType: 'after_col', targetCol: 0 },
            { itemIndex: single, col: 2, span: 4, yType: 'top' }
          ])
        }

        // Pattern 3: Top banner (span 6) + 2 side-by-side (3+3) below
        for (const [p1, p2] of orders) {
          plans.push([
            { itemIndex: single, col: 0, span: 6, yType: 'top' },
            { itemIndex: p1, col: 0, span: 3, yType: 'after_max' },
            { itemIndex: p2, col: 3, span: 3, yType: 'after_max' }
          ])
        }

        // Pattern 4: 2 side-by-side (3+3) above + Bottom banner (span 6) below
        for (const [p1, p2] of orders) {
          plans.push([
            { itemIndex: p1, col: 0, span: 3, yType: 'top' },
            { itemIndex: p2, col: 3, span: 3, yType: 'top' },
            { itemIndex: single, col: 0, span: 6, yType: 'after_max' }
          ])
        }
      }
    } else if (N === 4) {
      // 4 stories on 6 columns: 2x2 grid in 3-col halves
      const perms = [
        [0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2],
        [1, 2, 0, 3], [1, 3, 0, 2], [2, 3, 0, 1]
      ]
      for (const [l1, l2, r1, r2] of perms) {
        plans.push([
          { itemIndex: l1!, col: 0, span: 3, yType: 'top' },
          { itemIndex: l2!, col: 0, span: 3, yType: 'after_col', targetCol: 0 },
          { itemIndex: r1!, col: 3, span: 3, yType: 'top' },
          { itemIndex: r2!, col: 3, span: 3, yType: 'after_col', targetCol: 3 }
        ])
      }
    }

    let bestPlan: { blocks: Block[]; tops: number[]; score: number; variance: number } | null = null
    const currentScore = currentVariance * 2 + currentMaxFoot

    for (const plan of plans) {
      const parts: { part: Part; col: number; span: number; y: number }[] = []
      const tops = Array.from({ length: columns }, () => contentTop(sheet.pageN))
      let fits = true

      for (const slot of plan) {
        const item = items[slot.itemIndex]!
        const part = makePart(item, slot.span)
        let y = contentTop(sheet.pageN)
        if (slot.yType === 'after_col') {
          const tc = slot.targetCol ?? slot.col
          y = tops[tc]! + STORY_GAP
        } else if (slot.yType === 'after_max') {
          const spanTops = tops.slice(slot.col, slot.col + slot.span)
          y = Math.max(...spanTops) + STORY_GAP
        }

        if (y + part.height > bottom + 2) {
          fits = false
          break
        }

        for (let c = slot.col; c < slot.col + slot.span; c++) {
          tops[c] = y + part.height
        }
        parts.push({ part, col: slot.col, span: slot.span, y })
      }

      if (!fits) continue

      const feet = Array.from({ length: columns }, (_, c) => bottom - tops[c]!)
      const variance = Math.max(...feet) - Math.min(...feet)
      const maxFoot = Math.max(...feet)
      const score = variance * 2 + maxFoot

      if (score < currentScore - 20 && (!bestPlan || score < bestPlan.score)) {
        const newBlocks: Block[] = []
        for (const { part, col, y } of parts) {
          const groupId = part.blocks.length > 1 ? uid('g') : null
          const x = colX(col)
          for (const b of part.blocks) {
            newBlocks.push({ ...b, x: x + b.x, y: Math.round(b.y + y), groupId })
          }
        }
        bestPlan = { blocks: newBlocks, tops, score, variance }
      }
    }

    if (bestPlan) {
      sheet.blocks = bestPlan.blocks
      sheet.tops = bestPlan.tops
    }
  }

  for (const sheet of sheets) balanceInsideSheet(sheet)
  for (const sheet of sheets) rebalance(sheet)
  for (const sheet of sheets) balanceColumns(sheet)

  /**
   * The packing pass chooses the minimum page count. On a last page that is still short, extra
   * height is given as breathing room (photos and gaps), never by growing or shrinking type — a
   * larger font would re-wrap Telugu and clip inside fixed frames, so canvas and PDF would diverge.
   */
  const fillPage = (sheet: Sheet): void => {
    const content = sheet.blocks.filter((block) => block.story && block.story.role !== 'panel')
    if (!content.length) return
    const top = Math.min(...content.map((block) => block.y))
    const end = Math.max(...content.map((block) => block.y + block.h))
    const used = end - top
    const room = bottom - top
    if (used <= 0 || room - used < contentH * EMPTY_FOOT) return
    // Only give extra breathing room via story-to-story gaps (never stretch TextBlock heights into dead voids)
    const boxes = storyBoxes(sheet)
    if (boxes.length < 2) return
    const stretch = Math.min(1.04, room / used)
    if (stretch <= 1.005) return
    const maxShift = 16
    for (const box of boxes) {
      const shiftY = Math.min(maxShift, Math.round((box.y0 - top) * (stretch - 1)))
      if (shiftY <= 0) continue
      if (box.y1 + shiftY > bottom) continue
      for (const b of box.blocks) b.y += shiftY
    }
  }
  const lastSheet = sheets.at(-1)
  if (lastSheet) fillPage(lastSheet)

  /**
   * Final post-pagination continuation audit:
   * Recalculates jump destinations after all column rebalancing and page packing.
   * If a story actually fits on the current page, removes false jump labels.
   * Verifies destination pages and updates Telugu jump labels accordingly.
   */
  const verifyContinuations = (allSheets: Sheet[]): void => {
    for (const sheet of allSheets) {
      const toRemove = new Set<string>()
      for (const block of sheet.blocks) {
        if (!block.story || block.type !== 'text' || block.story.role !== 'jump') continue
        const newsId = block.story.newsId
        const isForwardJump = block.text.includes('మిగతా') || block.text.includes('పేజీలో')
        if (isForwardJump) {
          const laterSheet = allSheets.find(
            (s) => s.pageN > sheet.pageN && s.blocks.some((b) => b.story?.newsId === newsId && b.story.role === 'body')
          )
          if (laterSheet) {
            block.text = jumpTo(laterSheet.pageN)
          } else {
            toRemove.add(block.id)
          }
        } else {
          const earlierSheet = [...allSheets]
            .reverse()
            .find((s) => s.pageN < sheet.pageN && s.blocks.some((b) => b.story?.newsId === newsId && b.story.role === 'body'))
          if (earlierSheet) {
            block.text = jumpFrom(earlierSheet.pageN)
          } else {
            toRemove.add(block.id)
          }
        }
      }
      if (toRemove.size > 0) {
        sheet.blocks = sheet.blocks.filter((b) => !toRemove.has(b.id))
      }
    }
  }

  verifyContinuations(sheets)

  if (!steps.clip) {
    for (const sheet of sheets) if (sheet.blocks.length) checkPageBudget(sheet.pageN, pageLimit)
  }
  if (steps.layout) {
    // Each front-page story's clip reaches down to the story under it (or the page foot), so the white space around it is its own to fill.
    if (sheets[0]!.pageN !== 1 || leadArrangement === null) return { ...nothing, clips: [] }
    const boxes = storyBoxes(sheets[0]!)
    const clips: FrontClip[] = boxes.map((box) => {
      const below = boxes.filter((o) => o !== box && o.y0 >= box.y1 - 1 && o.c0 <= box.c1 && o.c1 >= box.c0)
      const y1 = Math.max(box.y1, Math.min(bottom, ...below.map((o) => o.y0 - STORY_GAP)))
      const story = storyById.get(box.blocks[0]!.story!.newsId)!
      const x = colX(box.c0)
      return {
        newsId: story.item.id,
        n: story.item.n,
        headline: story.main,
        lead: story === stories[0],
        x,
        y: Math.round(box.y0),
        w: Math.round(colX(box.c1) + colW - x),
        h: Math.round(y1 - box.y0)
      }
    })
    const order = (c: FrontClip): number => stories.findIndex((s) => s.item.id === c.newsId)
    return { ...nothing, stories: clips.length, clips: clips.sort((a, b) => order(a) - order(b)) }
  }

  const filled = sheets.filter((s) => s.blocks.length)

  /** What the final geometry still gets wrong, in words for the editor: cut faces, photos too soft or enlarged, empty column feet. */
  const notes: string[] = []
  for (const [i, sheet] of filled.entries()) {
    for (const b of sheet.blocks) {
      if (b.type !== 'image' || !b.assetId || !b.story) continue
      const head = storyById.get(b.story.newsId)?.main.slice(0, 40) ?? ''
      if (cutsFace(b)) notes.push(`Page ${sheet.pageN}: a face in the photo of “${head}” is cut by its frame — move it with Alt+drag or make the frame taller.`)
      if (b.w > photoMaxW(b.assetId) + 1) {
        notes.push(`Page ${sheet.pageN}: the photo of “${head}” is shown larger than it is sharp${isSoft(b.assetId) ? ' (it looks blurry)' : ''} — use a bigger photo or make it smaller.`)
      }
    }
    const boxes = storyBoxes(sheet)
    const feet = Array.from({ length: columns }, (_, c) => bottom - Math.max(margins.top, ...boxes.filter((b) => b.c0 <= c && c <= b.c1).map((b) => b.y1)))
    const empty = Math.max(...feet)
    if (empty > contentH * EMPTY_FOOT) {
      const mm = Math.round(empty * MM_PER_PX)
      notes.push(
        i === filled.length - 1
          ? `Page ${sheet.pageN}: about ${mm} mm is left free at the bottom after the last story — add news or a photo there, or keep it as breathing space.`
          : `Page ${sheet.pageN}: about ${mm} mm is left empty at the bottom of a column — no remaining story fitted there.`
      )
    }
  }

  /** The first page as the engine measured it, in words for the art director (fractions of the page size). */
  const labelColor = (blocks: Block[]): string | false => {
    const label = blocks.find((b): b is TextBlock => b.type === 'text' && b.story?.role === 'kicker')
    if (!label) return false
    return label.style.color === LABEL_NEUTRAL ? 'section label in dark ink' : `section label in its house colour ${label.style.color}`
  }
  const describe = (sheet: Sheet): string => {
    const f = (v: number, size: number): string => (v / size).toFixed(2)
    const lines = [
      `Page ${sheet.pageN}, ${columns} columns, ${Math.round(setup.width * MM_PER_PX)} x ${Math.round(setup.height * MM_PER_PX)} mm.` +
        (leadArrangement ? ` Lead arrangement: ${leadArrangement.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)}.` : ''),
      'Stories (id, headline, box [x0, y0, x1, y1], columns):'
    ]
    for (const box of storyBoxes(sheet).sort((a, b) => a.y0 - b.y0 || a.x0 - b.x0)) {
      const id = box.blocks[0]!.story!.newsId
      const story = storyById.get(id)
      const has = (role: StoryRole): boolean => box.blocks.some((b) => b.story?.role === role)
      const images = box.blocks.filter((b): b is ImageBlock => b.type === 'image')
      const photos = images.length
      const shapes = [...new Set(images.map((b) => b.shape ?? 'rectangle'))].join('/')
      const printed = (role: StoryRole): string => {
        const b = box.blocks.find((x) => x.story?.role === role)
        return b?.type === 'text' ? b.text : ''
      }
      const extras = [
        box.blocks.some((b) => b.story?.lead) && 'LEAD',
        `importance ${story?.importance ?? '?'}`,
        photos && `${photos} ${shapes} photo${photos > 1 ? 's' : ''}${images.some((b) => b.shape === 'circle') ? ' (text wrapped around)' : ''}`,
        has('highlights') && 'bullet points with red marks',
        labelColor(box.blocks),
        has('accent') && 'colour line over it',
        has('tag') && `"${printed('tag')}" label in red`,
        has('caption') && `photo caption "${printed('caption')}"`,
        !!story?.eyebrow && `small title "${story.eyebrow}" run in bold at the start of its text`,
        has('deck') && (box.blocks.some((b) => b.type === 'text' && b.story?.role === 'deck' && b.style.fill === BREAKING_RED) ? 'subtitle in a red strap' : 'subtitle'),
        has('jump') && 'continues inside'
      ].filter(Boolean)
      const head = [printed('eyebrow'), printed('headline')].filter(Boolean).join(' ') || story?.main || ''
      lines.push(
        `[${id}] "${head}" [${f(box.x0, setup.width)}, ${f(box.y0, setup.height)}, ${f(box.x1, setup.width)}, ${f(box.y1, setup.height)}] ` +
          `cols ${box.c0 + 1}-${box.c1 + 1}; ${extras.join(', ')}`
      )
    }
    const boxes = storyBoxes(sheet)
    const feet = Array.from({ length: columns }, (_, c) => bottom - Math.max(margins.top, ...boxes.filter((b) => b.c0 <= c && c <= b.c1).map((b) => b.y1)))
    lines.push(`Empty space at the foot of each column (mm): ${feet.map((v) => Math.round(v * MM_PER_PX)).join(', ')}.`)
    const others = stories.filter((s) => !boxes.some((b) => b.blocks[0]!.story!.newsId === s.item.id))
    if (others.length) lines.push(`Stories on the inside pages: ${others.map((s) => `[${s.item.id}] "${s.main}" importance ${s.importance}`).join('; ')}.`)
    return lines.join('\n')
  }
  interface Box { x0: number; y0: number; x1: number; y1: number }
  const touches = (a: Box, b: Box): boolean =>
    ((Math.abs(a.x1 - b.x0) <= gutter + 4 || Math.abs(b.x1 - a.x0) <= gutter + 4) && a.y0 < b.y1 && b.y0 < a.y1) ||
    ((Math.abs(a.y1 - b.y0) <= STORY_GAP + MAX_GAP_OPEN + 4 || Math.abs(b.y1 - a.y0) <= STORY_GAP + MAX_GAP_OPEN + 4) &&
      a.x0 < b.x1 &&
      b.x0 < a.x1)

  /**
   * Section labels: every section has a house colour, but a label only shows it when the page can
   * take it. The most important stories go first; a label goes neutral when the page already has
   * enough colour (fact boxes, colourful photos), a neighbour shows a
   * different colour, the story is one of the smallest, or its own photo is colourful.
   */
  const colorLabels = (sheet: Sheet, boxes: Map<string, Box>): void => {
    if (memory.styles.kicker?.color) return
    const labels = sheet.blocks.filter((b): b is TextBlock => b.type === 'text' && b.story?.role === 'kicker')
    if (!labels.length) return
    const colorfulPhoto = (b: Block): boolean => b.type === 'image' && !!b.assetId && colorfulness(b.assetId) >= COLORFUL
    const accents = sheet.blocks.filter((b) => b.story?.role === 'highlights' || colorfulPhoto(b)).length
    const room = Math.max(0, PAGE_ACCENTS - accents)
    const hues = new Set<string>()
    const colored = new Map<string, string>()
    const rank = (b: TextBlock): Story | undefined => storyById.get(b.story!.newsId)
    const chosen = (s: Story | undefined): number => (s && s.accent !== 'none' ? 1 : 0)
    labels.sort(
      (a, b) =>
        chosen(rank(b)) - chosen(rank(a)) ||
        (rank(b)?.tier ?? 0) - (rank(a)?.tier ?? 0) ||
        (rank(b)?.importance ?? 0) - (rank(a)?.importance ?? 0)
    )
    for (const label of labels) {
      const id = label.story!.newsId
      const story = storyById.get(id)
      const hue = CATEGORY_COLOR[story?.category ?? 'general']
      const box = boxes.get(id)
      const clash = !!box && [...colored].some(([other, c]) => c !== hue && touches(box, boxes.get(other)!))
      // The AI chose this story's colour looking at the whole page; only a clash with a neighbour overrides it.
      const ok =
        !!story &&
        hue !== LABEL_NEUTRAL &&
        !clash &&
        (chosen(story) === 1 ||
          (story.tier > 0 &&
            !sheet.blocks.some((b) => b.story?.newsId === id && colorfulPhoto(b)) &&
            (hues.has(hue) || hues.size < room)))
      if (ok) {
        hues.add(hue)
        colored.set(id, hue)
      }
      label.style = { ...label.style, color: ok ? hue : LABEL_NEUTRAL }
      for (const b of sheet.blocks) if (b.type === 'shape' && b.story?.newsId === id && b.story.role === 'accent') b.fill = ok ? hue : LABEL_NEUTRAL
    }
  }

  /** Two red straps never touch: the less important story's subtitle goes back to dark ink on white. */
  const keepStrapsApart = (sheet: Sheet, boxes: Map<string, Box>): void => {
    const importance = (b: TextBlock): number => storyById.get(b.story!.newsId)?.importance ?? 0
    const straps = sheet.blocks
      .filter((b): b is TextBlock => b.type === 'text' && b.story?.role === 'deck' && b.style.fill === BREAKING_RED)
      .sort((a, b) => importance(b) - importance(a))
    const kept: string[] = []
    for (const strap of straps) {
      const id = strap.story!.newsId
      const box = boxes.get(id)
      if (box && kept.some((other) => touches(box, boxes.get(other)!))) strap.style = { ...strap.style, fill: null, color: DECK_INK }
      else kept.push(id)
    }
  }

  /** Thin grey rules between neighbouring stories, like a printed page. Colour boxes only come with content (key facts). */
  const decorate = (sheet: Sheet): void => {
    const boxes = new Map<string, Box>()
    for (const b of sheet.blocks) {
      if (!b.story || b.story.role === 'panel') continue
      const m = boxes.get(b.story.newsId) ?? { x0: Infinity, y0: Infinity, x1: 0, y1: 0 }
      m.x0 = Math.min(m.x0, b.x)
      m.y0 = Math.min(m.y0, b.y)
      m.x1 = Math.max(m.x1, b.x + b.w)
      m.y1 = Math.max(m.y1, b.y + b.h)
      boxes.set(b.story.newsId, m)
    }
    keepStrapsApart(sheet, boxes)
    colorLabels(sheet, boxes)
    const shape = (x: number, y: number, w: number, h: number, fill: string): Block => ({
      ...makeShape('rect', setup, { x, y, layerId: ctx.layerId }),
      w: Math.max(1, Math.round(w)),
      h: Math.max(1, Math.round(h)),
      fill,
      stroke: null,
      strokeWidth: 0
    })

    const sheetTop = contentTop(sheet.pageN)
    const sBoxes = storyBoxes(sheet)
    const rules: Block[] = []

    // 1. Horizontal rules between vertically stacked stories in the same columns:
    for (const box of sBoxes) {
      const below = sBoxes.filter(
        (o) => o !== box && o.y0 >= box.y1 - 2 && o.c0 <= box.c1 && o.c1 >= box.c0
      )
      if (below.length) {
        const nextY0 = Math.min(...below.map((o) => o.y0))
        const gap = nextY0 - box.y1
        const midY = gap <= 40 ? Math.round((box.y1 + nextY0) / 2) : Math.round(box.y1 + Math.min(gap / 2, 12))
        const ruleX = Math.max(margins.left, box.x0)
        const ruleW = Math.min(setup.width - margins.right - ruleX, box.x1 - box.x0)
        rules.push(shape(ruleX, midY, ruleW, 1, RULE_COLOR))
      }
    }

    // 2. Continuous vertical column gutter rules:
    // Run down column gutters from sheetTop to bottom (or max content foot),
    // pausing only where a story spans across the gutter boundary!
    const maxPageY1 = sBoxes.length ? Math.max(...sBoxes.map((b) => b.y1)) : bottom

    for (let c = 1; c < columns; c++) {
      const leftBoxes = sBoxes.filter((b) => b.c0 <= c - 1 && b.c1 >= c - 1)
      const rightBoxes = sBoxes.filter((b) => b.c0 <= c && b.c1 >= c)
      if (leftBoxes.length === 0 && rightBoxes.length === 0) continue

      const gutterMaxY = Math.max(
        ...leftBoxes.map((b) => b.y1),
        ...rightBoxes.map((b) => b.y1)
      )
      const ruleBottom = gutterMaxY >= bottom - 60 ? bottom : gutterMaxY
      const gx = Math.round(margins.left + c * colW + (c - 0.5) * gutter)
      const crossing = sBoxes.filter((b) => b.c0 < c && b.c1 >= c)

      let segments: { y0: number; y1: number }[] = [{ y0: sheetTop, y1: ruleBottom }]
      for (const cross of crossing) {
        const nextSegments: { y0: number; y1: number }[] = []
        for (const seg of segments) {
          if (cross.y0 < seg.y1 && cross.y1 > seg.y0) {
            if (seg.y0 < cross.y0 - 2) {
              nextSegments.push({ y0: seg.y0, y1: cross.y0 - 2 })
            }
            if (seg.y1 > cross.y1 + 2) {
              nextSegments.push({ y0: cross.y1 + 2, y1: seg.y1 })
            }
          } else {
            nextSegments.push(seg)
          }
        }
        segments = nextSegments
      }

      for (const seg of segments) {
        if (seg.y1 - seg.y0 >= 16) {
          rules.push(shape(gx, Math.round(seg.y0), 1, Math.round(seg.y1 - seg.y0), RULE_COLOR))
        }
      }
    }

    // 3. Baseline rule across the bottom of the news grid at y = bottom (if stories reach near bottom):
    if (maxPageY1 >= bottom - 100) {
      rules.push(shape(margins.left, bottom, setup.width - margins.left - margins.right, 1, RULE_COLOR))
    }

    sheet.blocks = [...sheet.blocks, ...rules]
  }
  for (const sheet of filled) decorate(sheet)

  // A front page designed clip by clip gets its finish once every story is on it: label colours, straps apart, rules, jump page numbers.
  const frontPage = steps.inside && doc0.pages.find((p) => p.id === steps.inside!.pageId)
  const front: Sheet | null = frontPage
    ? {
        pageId: frontPage.id,
        pageN: doc0.pages.indexOf(frontPage) + 1,
        isNew: false,
        tops: [],
        blocks: frontPage.blocks
          .filter((b) => b.story)
          .map((b) => (b.type === 'text' && jumps.has(b.id) ? { ...b, text: jumps.get(b.id)! } : { ...b }))
      }
    : null
  if (front) decorate(front)
  const resolveSameStoryOverlaps = (sheet: Sheet): void => {
    const titleRoles = new Set<StoryRole>(['headline', 'eyebrow', 'kicker', 'deck', 'tag'])
    const byStory = new Map<string, Block[]>()
    for (const b of sheet.blocks) {
      const id = b.story?.newsId
      if (!id || id === '__masthead__' || id.startsWith('__folio_') || b.story?.role === 'panel') continue
      const list = byStory.get(id) ?? []
      list.push(b)
      byStory.set(id, list)
    }
    for (const blocks of byStory.values()) {
      const imgs = blocks.filter((b): b is ImageBlock => b.type === 'image')
      const titles = blocks.filter((b): b is TextBlock => b.type === 'text' && !!b.story && titleRoles.has(b.story.role))
      for (const title of titles) {
        const measuredH = Math.ceil(measureText(title.text, title.style, title.w))
        if (measuredH > title.h) title.h = measuredH
        for (const img of imgs) {
          const xOverlap = title.x < img.x + img.w - 1 && img.x < title.x + title.w - 1
          if (!xOverlap) continue
          const gap = INNER_GAP + 14
          if (title.y <= img.y && title.y + title.h + gap > img.y) {
            const push = Math.ceil(title.y + title.h + gap - img.y)
            if (push <= 0) continue
            const origImgY = img.y
            const storyBottom = Math.max(...blocks.map((b) => b.y + b.h))
            if (storyBottom + push <= bottom) {
              for (const b of blocks) {
                if (b !== title && b.y >= origImgY - 1) b.y += push
              }
            } else {
              img.y += push
              img.h = Math.max(40, img.h - push)
            }
          } else if (img.y < title.y && img.y + img.h + 4 > title.y) {
            const push = Math.ceil(img.y + img.h + INNER_GAP - title.y)
            if (push <= 0) continue
            const origTitleY = title.y
            const storyBottom = Math.max(...blocks.map((b) => b.y + b.h))
            if (storyBottom + push <= bottom) {
              for (const b of blocks) {
                if (b !== img && b.y >= origTitleY - 1) b.y += push
              }
            } else {
              img.h = Math.max(40, title.y - img.y - INNER_GAP)
            }
          }
        }
      }
    }
  }
  for (const sheet of filled) resolveSameStoryOverlaps(sheet)
  if (front) resolveSameStoryOverlaps(front)

  // Keep decorate()'s newspaper colour (black headlines, house-colour labels, straps, tags).
  // A later optional pass may tint clip borders; it must not recolour titles.
  for (const sheet of filled) addPanels(sheet)
  if (front) addPanels(front)

  if (headerConfig.enabled) {
    if (headerConfig.logoDataUrl && !steps.dryRun) {
      useDocument.setState((s) => ({
        assets: {
          ...s.assets,
          [HEADER_LOGO_ASSET_ID]: {
            url: headerConfig.logoDataUrl!,
            w: headerConfig.logoWidth || 240,
            h: headerConfig.logoHeight || 80
          }
        }
      }))
    }
    const frontSheet = front ?? filled.find((s) => s.pageN === 1)
    if (frontSheet) {
      const mastheadBlocks = createMastheadBlocks(setup, headerConfig, ctx.layerId, filled.length || 1)
      frontSheet.blocks = [...mastheadBlocks, ...frontSheet.blocks]
    }
    for (const sheet of filled) {
      if (sheet.pageN > 1) {
        const firstStory = sheet.blocks.find((b) => b.story && b.story.role !== 'panel')?.story
        const cat = firstStory ? (storyById.get(firstStory.newsId)?.category ?? '') : ''
        const folioBlocks = createFolioBlocks(setup, headerConfig, sheet.pageN, filled.length, cat, ctx.layerId)
        sheet.blocks = [...folioBlocks, ...sheet.blocks]
      }
    }
  }
  const reviewed = front ?? filled[0]
  const review = reviewed ? { pageId: reviewed.pageId, page: describe(reviewed) } : null
  const laidOut = front ? [front, ...filled] : filled
  verifyContinuations(laidOut)

  const spaceReports: PageSpaceReport[] = laidOut.map((sheet) => {
    const boxes = storyBoxes(sheet)
    const feet = Array.from({ length: columns }, (_, c) => {
      const colBoxes = boxes.filter((b) => b.c0 <= c && c <= b.c1)
      const maxColY1 = colBoxes.length ? Math.max(...colBoxes.map((b) => b.y1)) : margins.top
      return Math.max(0, bottom - maxColY1)
    })
    const maxFoot = Math.max(...feet, 0)
    const avgFoot = feet.reduce((sum, f) => sum + f, 0) / Math.max(1, feet.length)
    const usedH = Math.max(0, contentH - avgFoot)
    const emptyPercent = Math.min(100, Math.max(0, Math.round((Math.max(avgFoot, maxFoot) / contentH) * 100)))
    const feetMm = feet.map((v) => Math.round(v * MM_PER_PX))
    const unfilledCols = feet.filter((f) => f > contentH * 0.15).length
    return {
      pageN: sheet.pageN,
      pageId: sheet.pageId,
      totalHeight: Math.round(contentH),
      usedHeight: Math.round(usedH),
      slackHeight: Math.round(maxFoot),
      emptyPercentage: emptyPercent,
      columnFeetMm: feetMm,
      unfilledColumns: unfilledCols
    }
  })

  let spaceDecision: EditionSpaceDecision | null = null
  if (laidOut.length >= 2) {
    const lastReport = spaceReports[spaceReports.length - 1]
    if (lastReport && (lastReport.emptyPercentage >= 15 || lastReport.unfilledColumns >= 1)) {
      spaceDecision = {
        required: true,
        lastPageN: lastReport.pageN,
        emptyPercentage: lastReport.emptyPercentage,
        message: `చివరి పేజీ (${lastReport.pageN}) లో సుమారు ${lastReport.emptyPercentage}% ఖాళీ స్థలం మిగిలింది. ఎడిషన్ బ్యాలెన్స్ చేయడానికి ఒక చర్యను ఎంచుకోండి:`,
        suggestedAction: lastReport.emptyPercentage >= 50 ? 'compact_pages' : 'expand_images',
        options: [
          {
            id: 'compact_pages',
            label: `${laidOut.length - 1} పేజీలలోకి కుదించు (Compact to ${laidOut.length - 1} Pages)`,
            description: `స్టోరీ ఫ్రేమ్‌లను తేలికగా రీ-ప్యాక్ చేసి మొత్తం కంటెంట్‌ను ${laidOut.length - 1} పేజీలలో సరిపోయేలా సర్దుబాటు చేస్తుంది.`
          },
          {
            id: 'expand_images',
            label: 'ఫోటోలు & ఫీచర్లను విస్తరించు (Auto-expand Photos & Features)',
            description: 'మునుపటి పేజీలలో ఉన్న ముఖ్యమైన ఫోటోలు, హైలైట్ ప్యానెల్స్ పరిమాణాన్ని పెంచి ఖాళీలను పూరిస్తుంది.'
          },
          {
            id: 'add_news',
            label: 'మరిన్ని వార్తలు లేదా ప్రకటనలను జోడించు (Add More News/Ads)',
            description: 'చివరి పేజీ ఖాళీ స్థలంలో కొత్త వార్తా కథనాలు లేదా ప్రకటనల బాక్స్‌లను ఉంచడానికి వేచి ఉంటుంది.'
          },
          {
            id: 'keep_compact',
            label: 'సహజమైన వైట్‌స్పేస్‌గా ఉంచు (Keep Intentional Whitespace)',
            description: 'డిజైన్‌ను మార్చకుండా చివరి పేజీని క్లీన్ స్పేస్‌తో యథావిధిగా ఉంచుతుంది.'
          }
        ]
      }
    }
  }

  let faults = 0
  const placed = new Set<string>()
  for (const sheet of laidOut) {
    const geometry = validateLayoutGeometry(sheet.blocks, setup.width, setup.height)
    const pageLabel = `Page ${sheet.pageN}:`
    faults += geometry.outOfBounds.length + geometry.overlaps.length
    if (geometry.outOfBounds.length) {
      notes.push(`${pageLabel} ${geometry.outOfBounds.length} story block(s) extend beyond the page edge.`)
    }
    if (geometry.overlaps.length) {
      const pairs = new Set(geometry.overlaps.map(([a, b]) => [a.story!.newsId, b.story!.newsId].sort().join(':')))
      notes.push(`${pageLabel} ${pairs.size} pair(s) of different stories have overlapping blocks.`)
    }
    for (const block of sheet.blocks) {
      if (!block.story || block.story.role === 'panel') continue
      placed.add(block.story.newsId)
      if (block.type !== 'text' || block.autoHeight) continue
      const overflow = textOverflow(block.text, block.style, block.w, block.h)
      if (overflow.horizontal > 1 || overflow.vertical > 1) {
        faults++
        notes.push(`${pageLabel} text in “${block.text.slice(0, 40)}” exceeds its frame by ${Math.ceil(Math.max(overflow.horizontal, overflow.vertical))} px.`)
      }
    }
  }
  const missing = stories.filter((story) => !placed.has(story.item.id))
  if (missing.length) notes.push(`Layout validation: ${missing.length} story/stories have no placed blocks (${missing.map((story) => `News ${story.item.n}`).join(', ')}).`)
  faults += missing.length
  if (steps.dryRun) {
    return {
      faults, density,
      stories: stories.length,
      pages: [...new Set(laidOut.map((s) => s.pageN))],
      continued,
      repeats,
      notes,
      review: null,
      run,
      spaceReports,
      spaceDecision
    }
  }

  const designed = new Set(news.map((n) => n.id))
  useDocument.getState().commit((d: Doc) => {
    let next = d
    if (isBatchDesign) {
      for (const [i, s] of filled.entries()) {
        if (i < next.pages.length) {
          next = updatePage(next, next.pages[i]!.id, () => [...s.blocks])
          s.pageId = next.pages[i]!.id
        } else {
          next = insertPage(next, next.pages.length, { id: s.pageId, blocks: [...s.blocks] })
        }
      }
      if (next.pages.length > filled.length) {
        next = {
          ...next,
          pages: next.pages.slice(0, Math.max(1, filled.length))
        }
      }
    } else {
      if (front) {
        const mine = new Map(front.blocks.map((b) => [b.id, b]))
        next = updatePage(next, front.pageId, (blocks) => {
          const nonPanelBlocks = blocks.filter(
            (b) => b.story?.role !== 'panel' && b.story?.newsId !== '__masthead__'
          )
          const had = new Set(nonPanelBlocks.map((b) => b.id))
          const existing = nonPanelBlocks.map((b) => mine.get(b.id) ?? b)
          const brandNew = front.blocks.filter((b) => !had.has(b.id))
          const newPanels = brandNew.filter((b) => b.story?.role === 'panel')
          const otherNew = brandNew.filter((b) => b.story?.role !== 'panel')
          return [...newPanels, ...existing, ...otherNew]
        })
      }
      for (const s of filled) {
        if (s.isNew) next = insertPage(next, next.pages.length, { id: s.pageId, blocks: [] })
        next = addBlocks(next, s.pageId, s.blocks)
      }
    }
    return finishBatch(next, designed)
  })
  for (const s of laidOut) useDesign.getState().remember(s.pageId, s.blocks)

  const pages = useDocument.getState().doc.pages
  const first = (front ?? filled[0] ?? sheets[0]!).pageId
  useSelection.getState().clear()
  useView.getState().set({ activePageId: first, editingId: null })
  requestAnimationFrame(() => scrollPageIntoView(first))
  const pageNs = laidOut.map((s) => pages.findIndex((p) => p.id === s.pageId) + 1)
  return { faults, density, stories: stories.length, pages: pageNs, continued, repeats, notes, review, run, spaceReports, spaceDecision }
}

/**
 * Another arrangement of a story in the same clip: the photo above or under the headline, then
 * each of the AI's other headlines in turn. Returns how many arrangements there are.
 */
function vary(story: Story, variant: number): number {
  const photo = story.item.images.length ? 2 : 1
  const heads = [{ eyebrow: story.eyebrow, main: story.main }, ...story.options]
  const count = photo * heads.length
  const k = variant % count
  if (photo === 2 && k % 2 === 1) story.photoFirst = !story.photoFirst
  const h = Math.floor(k / photo)
  if (h > 0) {
    story.eyebrow = heads[h]!.eyebrow
    story.main = heads[h]!.main
    story.options = []
  }
  return count
}
