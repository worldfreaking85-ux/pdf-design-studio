/**
 * The look of an auto-designed page, modelled on the front page of Eenadu and the rules
 * in guide/title and guide/color: black two-part headlines (small lead-in line, big punch
 * line) sized by importance and width, dark subtitles, section labels in their category
 * colour, thin grey rules between stories, and colour only where it means something.
 */
import type { NewsCategory } from '@/ai/categories'
import type { TextStyle } from '@/editor/model/types'
import { fontValue } from '@/editor/fonts'
import { measureText } from './textMeasure'

/** Page width the sizes below were chosen for (broadsheet, 330 mm). */
export const BASE_WIDTH = 1247

export const RULE_COLOR = '#b9c0c9'
export const JUMP_FILL = '#d4ebf7'
export const INK = '#111111'
export const DECK_INK = '#2b3340'
/** Stories at least this important are urgent hard news. */
export const BREAKING_IMPORTANCE = 9
/** "Breaking"-style labels, white on this red: strong enough (about 6:1) for small bold white text. */
export const BREAKING_RED = '#c8102e'
/** Section labels and headings without a colour: dark ink. */
export const LABEL_NEUTRAL = '#3a4250'

/**
 * House colour of each section, the same wherever it is used. Mid-strength shades that print
 * clearly on newsprint and keep at least 4.5:1 contrast on white for small labels. Having a
 * house colour doesn't mean every label gets it: the designer goes neutral when a page is busy.
 */
export const CATEGORY_COLOR: Record<NewsCategory, string> = {
  politics: '#b91c1c',
  crime: '#831843',
  accidents: '#991b1b',
  business: '#15803d',
  health: '#0d9488',
  agriculture: '#4d7c0f',
  sports: '#c2410c',
  movies: '#9333ea',
  technology: '#0284c7',
  education: '#0f766e',
  international: '#1e40af',
  general: '#1d4ed8'
}

/**
 * Authentic Telugu broadsheet pastel background tints (Eenadu / Sakshi / Namasthe Telangana).
 * Delicately light and airy tints so Telugu typography remains crisp, dark, and highly legible.
 * Strictly avoids thick or heavy fills as per daily newspaper standards.
 */
export const NEWSPAPER_PASTEL_TINTS = {
  lightBlue: '#eaf2f8',  // Soft sky/ice blue tint (civic, investigative, special reports)
  lightGreen: '#edf7ee', // Soft mint/sage green tint (development, agriculture, medical)
  lightCream: '#faf2e6', // Soft delicate warm broadsheet ivory/cream (never thick yellow)
  lightPink: '#fdf0f2'   // Very light pale blush pink tint (human interest, culture, politics)
} as const

export const PASTEL_CYCLE = [
  NEWSPAPER_PASTEL_TINTS.lightBlue,  // Page 1 primary
  NEWSPAPER_PASTEL_TINTS.lightGreen, // Page 1 secondary
  NEWSPAPER_PASTEL_TINTS.lightCream, // Page 2 primary
  NEWSPAPER_PASTEL_TINTS.lightPink   // Page 2 secondary
] as const

export const PASTEL_BORDER_COLORS: Record<string, string> = {
  [NEWSPAPER_PASTEL_TINTS.lightBlue]: '#93c5fd',  // Soft sky blue border
  [NEWSPAPER_PASTEL_TINTS.lightGreen]: '#86efac', // Soft fresh green border
  [NEWSPAPER_PASTEL_TINTS.lightCream]: '#fdba74', // Soft warm peach/orange border
  [NEWSPAPER_PASTEL_TINTS.lightPink]: '#f472b6'   // Soft rose pink border
}

/** Distinct, very light newspaper pastel tints for story background panels and callouts. */
export const CATEGORY_TINT: Record<NewsCategory, string> = {
  politics: NEWSPAPER_PASTEL_TINTS.lightPink,
  crime: NEWSPAPER_PASTEL_TINTS.lightPink,
  accidents: NEWSPAPER_PASTEL_TINTS.lightPink,
  business: NEWSPAPER_PASTEL_TINTS.lightGreen,
  health: NEWSPAPER_PASTEL_TINTS.lightBlue,
  agriculture: NEWSPAPER_PASTEL_TINTS.lightGreen,
  sports: NEWSPAPER_PASTEL_TINTS.lightCream,
  movies: NEWSPAPER_PASTEL_TINTS.lightPink,
  technology: NEWSPAPER_PASTEL_TINTS.lightBlue,
  education: NEWSPAPER_PASTEL_TINTS.lightGreen,
  international: NEWSPAPER_PASTEL_TINTS.lightBlue,
  general: NEWSPAPER_PASTEL_TINTS.lightCream
}


export interface TypographyStyleSpec {
  fontFamily: string
  fontWeight: number
  bold: boolean
  fontSize: number
  lineHeight: number
  color: string
  letterSpacing?: number
}

export interface PublicationTypographyProfile {
  id: string
  name: string
  leadHeadline: TypographyStyleSpec
  majorHeadline: TypographyStyleSpec
  standardHeadline: TypographyStyleSpec
  briefHeadline: TypographyStyleSpec
  continuationHeadline: TypographyStyleSpec
  kicker: TypographyStyleSpec
  deck: TypographyStyleSpec
  body: TypographyStyleSpec
}

export const DAILY_BROADSHEET_PROFILE: PublicationTypographyProfile = {
  id: 'daily_broadsheet',
  name: 'Eenadu Modern Broadsheet (Anek Telugu)',
  leadHeadline: {
    fontFamily: fontValue('Anek Telugu'),
    fontWeight: 800,
    bold: true,
    fontSize: 48,
    lineHeight: 1.12,
    color: INK
  },
  majorHeadline: {
    fontFamily: fontValue('Anek Telugu'),
    fontWeight: 700,
    bold: true,
    fontSize: 34,
    lineHeight: 1.15,
    color: INK
  },
  standardHeadline: {
    fontFamily: fontValue('Anek Telugu'),
    fontWeight: 700,
    bold: true,
    fontSize: 26,
    lineHeight: 1.18,
    color: INK
  },
  briefHeadline: {
    fontFamily: fontValue('Anek Telugu'),
    fontWeight: 700,
    bold: true,
    fontSize: 20,
    lineHeight: 1.2,
    color: INK
  },
  continuationHeadline: {
    fontFamily: fontValue('Anek Telugu'),
    fontWeight: 700,
    bold: true,
    fontSize: 22,
    lineHeight: 1.2,
    color: INK
  },
  kicker: {
    fontFamily: fontValue('Anek Telugu'),
    fontWeight: 600,
    bold: true,
    fontSize: 14,
    lineHeight: 1.25,
    color: LABEL_NEUTRAL
  },
  deck: {
    fontFamily: fontValue('Noto Sans Telugu'),
    fontWeight: 400,
    bold: false,
    fontSize: 18,
    lineHeight: 1.35,
    color: DECK_INK
  },
  body: {
    fontFamily: fontValue('Noto Serif Telugu'),
    fontWeight: 400,
    bold: false,
    fontSize: 13,
    lineHeight: 1.55,
    color: '#1a2233'
  }
}

export const CLASSIC_BROADSHEET_PROFILE: PublicationTypographyProfile = {
  id: 'classic_broadsheet',
  name: 'Classic Editorial (Ramabhadra)',
  leadHeadline: {
    fontFamily: fontValue('Ramabhadra'),
    fontWeight: 400,
    bold: true,
    fontSize: 48,
    lineHeight: 1.12,
    color: INK
  },
  majorHeadline: {
    fontFamily: fontValue('Ramabhadra'),
    fontWeight: 400,
    bold: true,
    fontSize: 34,
    lineHeight: 1.15,
    color: INK
  },
  standardHeadline: {
    fontFamily: fontValue('Ramabhadra'),
    fontWeight: 400,
    bold: true,
    fontSize: 26,
    lineHeight: 1.18,
    color: INK
  },
  briefHeadline: {
    fontFamily: fontValue('Ramabhadra'),
    fontWeight: 400,
    bold: true,
    fontSize: 20,
    lineHeight: 1.2,
    color: INK
  },
  continuationHeadline: {
    fontFamily: fontValue('Ramabhadra'),
    fontWeight: 400,
    bold: true,
    fontSize: 22,
    lineHeight: 1.2,
    color: INK
  },
  kicker: {
    fontFamily: fontValue('Noto Sans Telugu'),
    fontWeight: 600,
    bold: true,
    fontSize: 14,
    lineHeight: 1.25,
    color: LABEL_NEUTRAL
  },
  deck: {
    fontFamily: fontValue('Mandali'),
    fontWeight: 400,
    bold: false,
    fontSize: 18,
    lineHeight: 1.35,
    color: DECK_INK
  },
  body: {
    fontFamily: fontValue('Noto Serif Telugu'),
    fontWeight: 400,
    bold: false,
    fontSize: 13,
    lineHeight: 1.55,
    color: '#1a2233'
  }
}

export const ART_DIRECTOR_PALETTE = {
  ink: '#111111',
  slate: '#0f172a',
  breakingRed: '#c8102e',
  politicsCrimson: '#b0182a',
  sportsOrange: '#e65100',
  cinemaPink: '#d91b7e',
  cinemaMagenta: '#8e1f7a',
  techBlue: '#0b6fa4',
  businessGreen: '#1b7a3e',
  goldYellow: '#d97706',
  highlightYellow: '#faf2e6',
  highlightCream: '#faf2e6',
  highlightRose: '#fdf0f2',
  highlightSky: '#eaf2f8',
  white: '#ffffff'
} as const

/** Verified tones acceptable for newspaper headlines (dark ink or approved art director palette). */
export function isApprovedHeadlineColor(hex: string, allowAccents = true): boolean {
  const c = hex.toLowerCase().trim()
  if (c === '#111111' || c === '#000000' || c === '#0f172a' || c === '#1a2233' || c === '#2b3340') return true
  if (allowAccents) {
    if (c === '#ffffff') return true
    const approved = new Set([
      '#c8102e', '#b0182a', '#7a1020', '#8a3b12', '#1b7a3e',
      '#2c7d55', '#5f6e1c', '#e65100', '#b84a00', '#d91b7e', '#8e1f7a',
      '#0b6fa4', '#0f7471', '#1f3f7a', '#d97706', '#3a4250'
    ])
    if (approved.has(c)) return true
  }
  const m = c.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/)
  if (!m) return false
  const r = parseInt(m[1]!, 16) / 255
  const g = parseInt(m[2]!, 16) / 255
  const b = parseInt(m[3]!, 16) / 255
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return lum <= 0.18 // Dark ink contrast threshold
}

/** Fonts designed and approved for clean Telugu newspaper headlines. */
export function isApprovedHeadlineFont(fontFamily: string): boolean {
  const primary = fontFamily.split(',')[0]!.replace(/['"]/g, '').trim().toLowerCase()
  return (
    primary === 'anek telugu' ||
    primary === 'ramabhadra' ||
    primary === 'noto sans telugu' ||
    primary === 'baloo tammudu 2' ||
    primary === 'noto serif telugu' ||
    primary === 'manrope'
  )
}

/** Biggest main-headline size by story width in columns; the lead gets LEAD_MAX. */
const MAX_BY_SPAN = [0, 30, 46, 54, 62, 66, 72] as const
/** Share of that size by headline tier: small, normal, important, major. */
const TIER_SHARE = [0.62, 0.74, 0.86, 1] as const
export const MAJOR_TIER = TIER_SHARE.length - 1
const LEAD_MAX = 96
const LEAD_MIN = 40
const MIN_SIZE = 16
/** Most lines a headline takes: the lead and smaller stories 2, major stories and one-column stories 3. */
const LEAD_LINES = 2
const HEADLINE_LINES = 2
const MAX_LINES = 3

const TELUGU = /[\u0C00-\u0C7F]/

function stems(text: string): Set<string> {
  const words = text
    .replace(/[^\u0C00-\u0C7Fa-zA-Z0-9\s]/g, ' ')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length >= 3)
  return new Set(words.map((w) => w.slice(0, 4)))
}

export function hasRepetitiveOverlap(a: string, b: string): boolean {
  const sa = stems(a)
  const sb = stems(b)
  if (sa.size === 0 || sb.size === 0) return false
  let common = 0
  for (const s of sa) {
    if (sb.has(s)) common++
  }
  return common / Math.min(sa.size, sb.size) >= 0.4
}

/**
 * Condenses verbose headlines into authentic broadsheet headlines while strictly preserving complete meaning.
 * Strips reporting attribution phrases and verbose trailing clauses while keeping vital nouns like 'ప్రమాదం', 'మృతి', 'విడుదల' intact.
 */
export function condenseHeadline(headline: string): string {
  let h = headline.trim()
  if (!h) return ''

  // 1. Strip repetitive reporting / attribution suffixes at the very end of headlines:
  h = h
    .replace(/\s*(?:అని\s*)?(?:తెలిపిన|వెల్లడించిన|పేర్కొన్న|ప్రకటించిన|స్పష్టం\s*చేసిన)\s*(?:అధికారులు|పోలీసులు|ప్రభుత్వం|నాయకులు|వర్గాలు|మంత్రి|నేతలు)[.!?।\s]*$/i, '')
    .replace(/\s*అని\s*(?:తెలిపారు|వెల్లడించారు|పేర్కొన్నారు|ప్రకటించారు|స్పష్టం\s*చేశారు)[.!?।\s]*$/i, '')
    .replace(/\s*(?:తలెత్తినట్టు|జరిగినట్టు|చేరినట్టు|వచ్చినట్టు|ఉన్నట్టు|మారినట్టు)\s*(?:తెలుస్తోంది|సమాచారం|స్పష్టమవుతోంది|వెల్లడైంది)[.!?।\s]*$/i, '')
    .replace(/\s*వెలుగులోకి\s*వచ్చింది[.!?।\s]*$/i, '')
    .replace(/\s*(?:ఘటన\s*)?చోటు\s*చేసుకుంది[.!?।\s]*$/i, '')
    .replace(/\s*విడుదల\s*చేసిన\s*ప్రభుత్వం[.!?।\s]*$/i, ' విడుదల')
    .trim()

  // 2. Keep complete headlines up to 14 words without chopping words:
  const words = h.split(/\s+/).filter(Boolean)
  if (words.length <= 14) {
    return tidy(h)
  }

  // 3. If there are multiple clauses separated by punctuation or conjunctions:
  const commaIdx = h.indexOf(',')
  if (commaIdx > 20 && commaIdx < h.length - 15) {
    const clause1 = h.slice(0, commaIdx).trim()
    const clause2 = h.slice(commaIdx + 1).trim()
    const c1Words = clause1.split(/\s+/).length
    const c2Words = clause2.split(/\s+/).length
    if (c2Words >= 4 && c2Words <= 12) return tidy(clause2)
    if (c1Words >= 4 && c1Words <= 12) return tidy(clause1)
  }

  const dotSplit = h.split(/\.{2,}|\s*[-–—]\s*/)
  if (dotSplit.length > 1) {
    for (const part of dotSplit) {
      const pWords = part.trim().split(/\s+/).length
      if (pWords >= 4 && pWords <= 12) return tidy(part.trim())
    }
  }

  // 4. If extraordinarily long (> 14 words), take the first 12-14 words without chopping mid-phrase:
  const trimmedWords = words.slice(0, 13)
  let result = trimmedWords.join(' ')
  result = result.replace(/\s+(?:మరియు|తో|పై|యొక్క|లోని|లో|నుంచి|ద్వారా|వల్ల|కోసం)$/, '')
  return tidy(result)
}

/**
 * Splits a headline only when a genuine context kicker exists (colon, dash, or distinct lead-in).
 * Prevents repetitive phrasing and keeps unified headlines intact without mutilating them.
 */
export function splitHeadline(headline: string): { eyebrow: string; main: string } {
  let h = headline.trim()
  const label = h.match(/^([^\u0C00-\u0C7F:]{2,40}):\s*(.+)$/s)
  if (label && TELUGU.test(label[2]!)) h = label[2]!.trim()
  const cleaned = tidy(h)

  // Pattern 1: Explicit colon kicker (e.g. "ఆసియా పారా గేమ్స్: దీప్తికి స్వర్ణం")
  const colon = cleaned.match(/^([^:]{3,35}):\s*(.{4,})$/s)
  if (colon && TELUGU.test(colon[1]!)) {
    const kicker = colon[1]!.trim()
    const main = condenseHeadline(tidy(colon[2]!))
    if (!hasRepetitiveOverlap(kicker, main)) {
      return { eyebrow: kicker, main }
    }
    return { eyebrow: '', main: condenseHeadline(cleaned) }
  }

  // Pattern 2: Explicit em-dash or en-dash kicker
  const dash = cleaned.match(/^([^\-–—]{3,35})\s*[-–—]\s*(.{4,})$/s)
  if (dash && TELUGU.test(dash[1]!)) {
    const kicker = dash[1]!.trim()
    const main = condenseHeadline(tidy(dash[2]!))
    if (!hasRepetitiveOverlap(kicker, main)) {
      return { eyebrow: kicker, main }
    }
    return { eyebrow: '', main: condenseHeadline(cleaned) }
  }

  // Pattern 3: Ellipsis (..) - only extract if first part is a short context label (not duplicating main)
  const dots = cleaned.match(/\.{2,}|…/)
  if (dots?.index !== undefined) {
    const part1 = tidy(cleaned.slice(0, dots.index))
    const part2 = tidy(cleaned.slice(dots.index + dots[0].length))
    if (part1.length >= 4 && part1.length <= 30 && part2.length >= 6 && /\s/.test(part2) && !hasRepetitiveOverlap(part1, part2)) {
      return { eyebrow: part1, main: condenseHeadline(part2) }
    }
    // If it's a unified two-part headline ("సంక్షేమం, అభివృద్ధి.. సరిజోడుగా"), keep whole headline intact
    return { eyebrow: '', main: condenseHeadline(cleaned) }
  }

  return { eyebrow: '', main: condenseHeadline(cleaned) }
}

/** Main headline line without decoration: no closing full stop or trailing dots, "..!" → "!", "!!" → "!". */
export const tidy = (main: string): string =>
  main
    .replace(/(?:\.{2,}|…)+(?=[!?])/g, '')
    .replace(/([!?])\1+/g, '$1')
    .replace(/(?:\.+|…)+$/, '')
    .trim()

const fitted = new Map<string, number>()

/** Largest font size (from `max` down to `min`) at which `text` takes at most `lines` lines in width `w`. */
export function fitSize(text: string, style: TextStyle, w: number, max: number, min: number, lines: number): number {
  const key = `${text}|${w}|${max}|${min}|${lines}|${style.fontFamily}|${style.lineHeight}|${style.bold}`
  const known = fitted.get(key)
  if (known !== undefined) return known
  const fits = (size: number): boolean => {
    const s = { ...style, fontSize: size }
    return (measureText(text, s, w) - 2 * s.padding) / (size * s.lineHeight) <= lines + 0.05
  }
  let lo = Math.round(min)
  let hi = Math.round(max)
  if (fits(hi)) lo = hi
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (fits(mid)) lo = mid
    else hi = mid - 1
  }
  if (fitted.size >= 2000) fitted.clear()
  fitted.set(key, lo)
  return lo
}

export interface HeadlineLook {
  max: number
  min: number
  lines: number
  color: string
}

/**
 * Size range, line count and colour of a main headline: the size follows the story's width
 * and its tier (0 small … MAJOR_TIER), so headlines on a page differ in loudness. Headlines are
 * dark newsprint ink. Precedence: Readability Safeguards > Publication Profile > Story Role > Valid Preference.
 */
export function headlineLook(span: number, lead: boolean, tier: number, scale: number, learned?: { size?: number; color?: string; fontFamily?: string }): HeadlineLook {
  const share = TIER_SHARE[Math.max(0, Math.min(MAJOR_TIER, tier))]!
  const base = lead ? LEAD_MAX : MAX_BY_SPAN[Math.min(span, MAX_BY_SPAN.length - 1)]! * share
  const max = learned?.size ? (lead ? learned.size : (learned.size * base) / MAX_BY_SPAN[2]) : base * scale
  const safeColor = learned?.color && isApprovedHeadlineColor(learned.color) ? learned.color : INK
  return {
    max,
    min: Math.min(max, (lead ? LEAD_MIN : MIN_SIZE) * scale),
    lines: lead ? LEAD_LINES : span <= 1 || tier >= MAJOR_TIER ? MAX_LINES : HEADLINE_LINES,
    color: safeColor
  }
}

/**
 * Subtitle under the headline: supporting context, always weaker than the headline and a
 * little stronger than the body — regular weight, dark grey, the headline's alignment.
 */
export function deckStyle(subtitle: TextStyle, headline: TextStyle, mainSize: number, bodySize: number, scale: number): TextStyle {
  const size = Math.min(mainSize * 0.7, 24 * scale, Math.max(bodySize * 1.15, mainSize * 0.4))
  return {
    ...subtitle,
    fontSize: Math.round(size),
    lineHeight: 1.35,
    bold: false,
    color: DECK_INK,
    fill: null,
    align: headline.align
  }
}

/** The key facts as bullet points matching user screenshot: left-aligned bold text with round bullet points on warm cream tint. */
export function highlightsStyle(body: TextStyle): TextStyle {
  return {
    ...body,
    fontSize: Math.round(body.fontSize * 1.05),
    lineHeight: 1.5,
    bold: true,
    color: '#111111',
    fill: '#faf2e6', // Warm cream background from user screenshot
    padding: 10,
    align: 'left',
    valign: 'top',
    indent: 0,
    paragraphSpacing: 6,
    columns: 1,
    dropCap: false
  }
}

export const bullets = (points: readonly string[]): string =>
  points.map((p) => `• ${p.replace(/^[•■●▶►▪\-*]\s*/, '').trim()}`).join('\n')

/** Photo caption: smaller than the body, bold dark neutral, tight under its photo (guide/images 28, guide/paragraph 59–60). */
export function captionStyle(body: TextStyle): TextStyle {
  return {
    ...body,
    fontSize: Math.max(12, Math.round(body.fontSize * 0.88)),
    lineHeight: 1.3,
    bold: true,
    italic: false,
    color: DECK_INK,
    fill: null,
    padding: 0,
    align: 'left',
    indent: 0,
    paragraphSpacing: 0,
    columns: 1,
    dropCap: false
  }
}

/**
 * Eenadu's strap: the subtitle of the lead (or one other major story) in bold white on a red band
 * right under the headline. White on colour only bold and large enough for thin Telugu letters.
 */
export function strapStyle(deck: TextStyle, bodySize: number, scale: number): TextStyle {
  return {
    ...deck,
    fontSize: Math.round(Math.max(deck.fontSize, bodySize * 1.25, 16 * scale)),
    lineHeight: 1.3,
    bold: true,
    color: '#ffffff',
    fill: BREAKING_RED,
    padding: Math.round(6 * scale),
    align: 'left'
  }
}
