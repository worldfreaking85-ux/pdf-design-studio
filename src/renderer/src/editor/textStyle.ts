import type { CSSProperties } from 'react'
import type { TextStyle } from '@/editor/model/types'

/** CSS for a text frame's `.txt` element. Shared by the canvas and text measurement. */
export function textCss(s: TextStyle, fixedHeight: boolean): CSSProperties {
  const decoration = [s.underline && 'underline', s.strike && 'line-through'].filter(Boolean).join(' ')
  const multiCol = s.columns > 1
  return {
    fontFamily: s.fontFamily,
    fontSize: s.fontSize,
    fontWeight: s.bold ? 700 : 400,
    fontStyle: s.italic ? 'italic' : 'normal',
    textDecorationLine: decoration || 'none',
    color: s.color,
    textAlign: s.align,
    textJustify: s.align === 'justify' ? ('inter-word' as const) : undefined,
    lineHeight: s.lineHeight,
    letterSpacing: s.letterSpacing,
    wordSpacing: s.wordSpacing,
    padding: s.padding,
    columnCount: multiCol ? s.columns : undefined,
    columnGap: multiCol ? s.columnGap : undefined,
    columnFill: multiCol && fixedHeight ? 'auto' : undefined,
    height: multiCol && fixedHeight ? '100%' : undefined
  }
}

/** CSS for each paragraph inside `.txt`; the paragraph opening with a small title starts at the border. */
export const paragraphCss = (s: TextStyle, first = false): CSSProperties => ({
  textIndent: (first && s.runIn) || !s.indent ? undefined : s.indent,
  marginBottom: s.paragraphSpacing || undefined
})

/** The small title run in bold at the start of a story's text (see TextStyle.runIn). */
export const runInCss: CSSProperties = { fontWeight: 700, fontSize: '1.1em' }

/** CSS font shorthand, e.g. for `document.fonts.load`. */
export const fontSpec = (s: TextStyle): string =>
  `${s.italic ? 'italic ' : ''}${s.bold ? 700 : 400} ${s.fontSize}px ${s.fontFamily}`
