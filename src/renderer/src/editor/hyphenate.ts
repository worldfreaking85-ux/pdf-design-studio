import type { TextStyle } from '@/editor/model/types'

export interface Shown {
  text: string
  /** For every offset in the original text (and its end), the offset in `text`. */
  at: Int32Array
}

const plain = (text: string): Shown => ({ text, at: Int32Array.from({ length: text.length + 1 }, (_, i) => i) })

const TELUGU_SYLLABLE = /(?:[\u0C05-\u0C14]|(?:[\u0C15-\u0C39](?:\u0C4D[\u0C15-\u0C39])*))[\u0C3E-\u0C4C\u0C55\u0C56\u0C4D]?[\u0C02\u0C03]?/g
const ZWSP = '\u200B'
const TELUGU_RANGE = /[\u0C00-\u0C7F]/

/**
 * In Telugu newspaper typography (Eenadu, Sakshi, etc.), Telugu words in justified columns
 * break smoothly between complete syllables at line ends using invisible zero-width spaces (\u200B).
 * This prevents unsightly 50px+ gaps between words while avoiding broken fragments or hyphens.
 */
export function shownText(text: string, _style?: TextStyle): Shown {
  if (!text || !TELUGU_RANGE.test(text)) return plain(text)

  const at = new Int32Array(text.length + 1)
  let out = ''
  let inWord = false
  let wordStart = 0

  const flushWord = (end: number): void => {
    const word = text.slice(wordStart, end)
    // Break Telugu words with 3+ syllables (>= 6 characters) so columns justify smoothly without wide word spaces
    if (word.length >= 6 && TELUGU_RANGE.test(word)) {
      const syllables = word.match(TELUGU_SYLLABLE)
      if (syllables && syllables.length >= 3) {
        let wordPos = 0
        syllables.forEach((syl, idx) => {
          for (let c = 0; c < syl.length; c++) {
            at[wordStart + wordPos + c] = out.length + c
          }
          out += syl
          wordPos += syl.length
          // Insert ZWSP between syllables: allow smooth line breaks at syllables
          if (idx < syllables.length - 1) {
            out += ZWSP
          }
        })
        return
      }
    }
    // Default append for short words or non-Telugu words
    for (let c = 0; c < word.length; c++) {
      at[wordStart + c] = out.length + c
    }
    out += word
  }

  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    const isWordChar = /[\p{L}\p{M}\p{N}]/u.test(ch)
    if (isWordChar) {
      if (!inWord) {
        inWord = true
        wordStart = i
      }
    } else {
      if (inWord) {
        flushWord(i)
        inWord = false
      }
      at[i] = out.length
      out += ch
    }
  }
  if (inWord) {
    flushWord(text.length)
  }
  at[text.length] = out.length

  return { text: out, at }
}
