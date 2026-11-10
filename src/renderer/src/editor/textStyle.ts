import type { CSSProperties } from 'react'
import type { TextStyle } from '@/editor/model/types'

/** CSS for a text frame's `.txt` element. Shared by the canvas and text measurement. */
export function textCss(s: TextStyle, fixedHeight: boolean): CSSProperties {
  const decoration = [s.underline && 'underline', s.strike && 'line-through'].filter(Boolean).join(' ')
  const multiCol = s.columns > 1
  const isCentered = s.align === 'center'
  const isRight = s.align === 'right'
  return {
    fontFamily: s.fontFamily,
    fontSize: s.fontSize,
    fontWeight: s.bold ? 700 : 400,
    fontStyle: s.italic ? 'italic' : 'normal',
    textDecorationLine: decoration || 'none',
    color: s.color,
    textAlign: s.align,
    textAlignLast: isCentered ? 'center' : isRight ? 'right' : 'left',
    textJustify: s.align === 'justify' ? 'inter-word' : undefined,
    wordBreak: 'normal',
    overflowWrap: 'break-word',
    lineHeight: s.lineHeight,
    letterSpacing: s.letterSpacing || 0,
    wordSpacing: s.wordSpacing || 0,
    padding: s.padding,
    columnCount: multiCol ? s.columns : undefined,
    columnGap: multiCol ? s.columnGap : undefined,
    columnFill: multiCol && fixedHeight ? 'auto' : undefined,
    height: multiCol && fixedHeight ? '100%' : undefined
  }
}

/** Check if a line is a list, timetable, question, date, or very short phrase that must be left-aligned. */
export function isListOrShortLine(line: string): boolean {
  const trimmed = line.trim()
  if (!trimmed) return false
  // Timetables, dates, numbered or bullet list items (e.g. మార్చి 1:, ఫిబ్రవరి 25:, 1., ●)
  if (/^(\d+[\.:]|[■●▶►▪•\-\*]|మార్చి|ఫిబ్రవరి|జనవరి|ఏప్రిల్|మే|జూన్|జూలై|ఆగస్టు|సెప్టెంబర్|అక్టోబర్|నవంబర్|డిసెంబర్|\d+\s*(?:వ|va|th|st|nd|rd)?\s*(?:తేదీ|తేదిన)?)/i.test(trimmed)) {
    return true
  }
  // Questions, colons, sub-headers (e.g. ప్రాక్టికల్పరీక్షలు ఎప్పుడుంటే?)
  if (/[?:;]$/.test(trimmed) || (trimmed.includes(':') && trimmed.length < 60)) {
    return true
  }
  // Standalone short phrases / punchlines (< 4 words)
  const words = trimmed.split(/\s+/)
  if (words.length <= 3 && trimmed.length < 40) {
    return true
  }
  return false
}

/** CSS for each paragraph inside `.txt`; the paragraph opening with a small title starts at the border. */
export const paragraphCss = (s: TextStyle, first = false, lineText?: string): CSSProperties => {
  const shouldLeft = lineText ? isListOrShortLine(lineText) : false
  const isCentered = s.align === 'center'
  const isRight = s.align === 'right'
  const align = isCentered ? 'center' : isRight ? 'right' : shouldLeft ? 'left' : s.align
  return {
    margin: 0,
    padding: 0,
    textIndent: (first && s.runIn) || !s.indent || shouldLeft || isCentered || isRight ? undefined : s.indent,
    marginBottom: s.paragraphSpacing !== undefined ? s.paragraphSpacing : 4,
    textAlign: align,
    textAlignLast: isCentered ? 'center' : isRight ? 'right' : 'left',
    textJustify: align === 'justify' ? 'inter-word' : undefined,
    wordSpacing: s.wordSpacing ? `${s.wordSpacing}px` : '0px'
  }
}

/** The small title run in bold at the start of a story's text (see TextStyle.runIn). */
export const runInCss: CSSProperties = { fontWeight: 700, fontSize: '1.1em' }

/** CSS font shorthand, e.g. for `document.fonts.load`. */
export const fontSpec = (s: TextStyle): string =>
  `${s.italic ? 'italic ' : ''}${s.bold ? 700 : 400} ${s.fontSize}px ${s.fontFamily}`
