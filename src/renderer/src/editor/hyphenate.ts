import type { TextStyle } from '@/editor/model/types'

export interface Shown {
  text: string
  /** For every offset in the original text (and its end), the offset in `text`. */
  at: Int32Array
}

const plain = (text: string): Shown => ({ text, at: Int32Array.from({ length: text.length + 1 }, (_, i) => i) })

/**
 * In Telugu newspaper typography (Eenadu, Sakshi, etc.), Telugu words should wrap as
 * complete words without breaking syllables with hyphens mid-word (which produces broken
 * fragments like 'మృ- తదేహాలను').
 */
export function shownText(text: string, _style?: TextStyle): Shown {
  return plain(text)
}
