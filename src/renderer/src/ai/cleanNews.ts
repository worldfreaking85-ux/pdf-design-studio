/**
 * Cleans news copied from websites before it is designed: drops "Updated on…", "Google News",
 * "Share", bylines and tags, the headline repeated inside the text, sentences and paragraphs
 * printed twice, and lines repeated across many news of the batch; finds news pasted twice.
 * The AI server applies the same rules plus junk lines it learned
 * (backend/app/learning/clean.py); keep the two in step.
 */

const MAX_JUNK_CHARS = 80
const REPEAT_SHARE = 0.2
const REPEAT_MIN = 3
const SAME_STORY = 0.8
/** A story the AI called a repeat is dropped only if the texts also overlap this much. */
const SAME_STORY_AI = 0.5
const TELUGU_STORY = 0.3
const MAX_LATIN_WORDS = 12

const JUNK: RegExp[] = [
  /^(last\s+)?(updated|published|posted)\b.*\d/i,
  /^(edited|written|reported)\s+by\b/i,
  /^[a-z]{3,9}\.?\s+\d{1,2},?\s+\d{4}\b/i,
  /^\d{1,2}[:.]\d{2}\s*(am|pm)\b/i,
  /^(google news( badge)?|follow us\b.*|share( this| on .*)?|advertisement|read more|also read|read also|click here\b.*|subscribe\b.*|comments?)$/i,
  /^tags?\s*:/i,
  /^(ఇవి కూడా చదవండి|ఇది కూడా చదవండి|ఈ వార్తలు కూడా చదవండి|మరిన్ని వార్తలు|మరింత చదవండి|కూడా చదవండి)/
]
/** A website's English label before Telugu text, e.g. "PM Kisan: పీఎం కిసాన్…". */
const LATIN_LABEL = /^[A-Za-z][A-Za-z0-9 .&'-]{1,40}:\s+(?=[\u0C00-\u0C7F])/
const EDGES = /^[\s|•·]+|[\s|]+$/g
const SENTENCE_END = /(?<=[.!?।])\s+/
const TELUGU = /[\u0C00-\u0C7F]/
const TELUGU_ALL = /[\u0C00-\u0C7F]/g
const LETTER_ALL = /\p{L}/gu

/** Letters and digits only, lower case: two lines are "the same" when this matches. */
export const norm = (text: string): string => text.toLowerCase().replace(/[\s\p{P}\p{S}\p{Z}]+/gu, '')

const teluguShare = (text: string): number => {
  const letters = text.match(LETTER_ALL)?.length ?? 0
  return letters ? (text.match(TELUGU_ALL)?.length ?? 0) / letters : 0
}

const lines = (text: string): string[] =>
  text
    .split(/\r?\n/)
    .map((l) => l.replace(EDGES, ''))
    .filter(Boolean)

/** Short lines found in many news of one batch: the website's own lines, not news. */
function batchJunk(texts: readonly string[]): Set<string> {
  const need = Math.max(REPEAT_MIN, Math.ceil(REPEAT_SHARE * texts.length))
  const seen = new Map<string, number>()
  for (const text of texts) {
    const keys = new Set(lines(text).slice(1).filter((l) => l.length <= MAX_JUNK_CHARS).map(norm))
    for (const key of keys) if (key.length >= 2) seen.set(key, (seen.get(key) ?? 0) + 1)
  }
  return new Set([...seen].filter(([, n]) => n >= need).map(([k]) => k))
}

/**
 * Cleans stray spaces, broken virama/conjuncts, and split verbal endings in Telugu text
 * that often result from web scrapers, OCR, or line wrapping.
 */
export function sanitizeTeluguText(text: string): string {
  if (!TELUGU.test(text)) return text
  return text
    .replace(/[\u200B\u00AD\uFEFF]/g, '')
    // Stray spaces before combining vowel signs, virama, anusvara, visarga, length marks
    .replace(/ +([\u0C01-\u0C03\u0C3E-\u0C4D\u0C55\u0C56])/g, '$1')
    // Broken virama conjuncts (e.g. consonant + space + virama or virama + space + consonant)
    .replace(/([\u0C15-\u0C39])\s+్\s*([\u0C15-\u0C39])/g, '$1్$2')
    .replace(/([\u0C15-\u0C39]్)\s+([\u0C15-\u0C39])/g, '$1$2')
    // Auxiliary verbs attached to verbs (e.g. ప్రారంభించ నున్నట్లు -> ప్రారంభించనున్నట్లు, చేయ నున్నారు -> చేయనున్నారు)
    .replace(/([\u0C00-\u0C7F]+[చయవడరలటపకన])\s+(నున్నట్లు|నున్నారు|నున్నది|నున్నాయి|నున్నామని|నున్నట్లుగా|నుండగా|నుంది)(?=$|[\s.,!?:;])/g, '$1$2')
    // Broken root పాల్గొ (e.g. పాల్గొ న్నారు -> పాల్గొన్నారు, పాల్గొ న్న -> పాల్గొన్న)
    .replace(/పాల్గొ\s+(న్నారు|న్నట్లు|న్న|నారు|ని|ను|ంటారు|ననున్నారు|ననున్నట్లు)(?=$|[\s.,!?:;])/g, 'పాల్గొ$1')
    // Reflexive auxiliary verbs (e.g. తీసుకు న్నారు -> తీసుకున్నారు, చేసు కున్నారు -> చేసుకున్నారు)
    .replace(/([\u0C00-\u0C7F]+[సుచుకుడు])\s+(కున్నారు|కున్నాయి|కున్నట్లు|కున్నాడు|కున్నామని|కున్నారని|కుంది|న్నారు)(?=$|[\s.,!?:;])/g, '$1$2')
    // Broken compound verb stems (e.g. తెలియ జేశారు -> తెలియజేశారు)
    .replace(/తెలియ\s+(జేశారు|చేశారు|పరిచారు|జెప్పారు|పర్చారు)(?=$|[\s.,!?:;])/g, 'తెలియ$1')
    // Broken elongated vowels before single syllable past verbal endings (వెల్లడించా రు -> వెల్లడించారు, జరిగా యి -> జరిగాయి)
    .replace(/([\u0C00-\u0C7F]+[ాేో])\s+(రు|యి|డు|ది|ము|రుగా|ను)(?=$|[\s.,!?:;])/g, '$1$2')
    // Remove space before punctuation marks
    .replace(/[ \t]+([.,!?:;])/g, '$1')
    // Ensure strictly single space after punctuation marks (prevents wide gaps after full stops)
    .replace(/([.,!?:;])[ \t]{2,}/g, '$1 ')
    // Collapse any remaining multiple horizontal spaces to a single space
    .replace(/[ \t]{2,}/g, ' ')
    // Trim leading/trailing spaces on each line
    .replace(/^[ \t]+|[ \t]+$/gm, '')
}

export function cleanNews(text: string, junk: ReadonlySet<string> = new Set()): string {
  const sanitized = sanitizeTeluguText(text)
  const all = lines(sanitized)
  if (!all.length) return ''
  const [head, ...rest] = all as [string, ...string[]]
  const headKey = norm(head)
  const telugu = teluguShare(text) >= TELUGU_STORY

  const isJunk = (line: string): boolean => {
    const key = norm(line)
    if (!key || junk.has(key) || JUNK.some((p) => p.test(line))) return true
    if (telugu && !TELUGU.test(line) && line.split(/\s+/).length <= MAX_LATIN_WORDS) return true
    return key === headKey || (key.length >= 15 && (headKey.includes(key) || (key.includes(headKey) && key.length <= headKey.length * 1.3)))
  }

  let paras = rest.filter((l) => !isJunk(l)).map((l) => (telugu ? l.replace(LATIN_LABEL, '') : l))
  const keys = paras.map(norm)
  // A paragraph inside a longer one (a website summary of the article's opening) goes.
  paras = paras.filter((_, i) => keys[i]!.length < 30 || !keys.some((k, j) => j !== i && k.length > keys[i]!.length && k.includes(keys[i]!)))
  const seen = new Set<string>()
  const out = [head]
  for (const p of paras) {
    const kept = p.split(SENTENCE_END).filter((sentence) => {
      const key = norm(sentence)
      if (!key || (seen.has(key) && (key.length >= 12 || sentence === p))) return false
      seen.add(key)
      return true
    })
    if (kept.length) out.push(kept.join(' '))
  }
  return sanitizeTeluguText(out.join('\n'))
}

function shingles(text: string): Set<string> {
  const words = text.split(/\s+/).map(norm).filter(Boolean)
  const out = new Set<string>()
  for (let i = 0; i < Math.max(1, words.length - 2); i++) out.add(words.slice(i, i + 3).join(' '))
  return out
}

/** Share of the shorter text found in the other one (word triples). */
function overlap(a: string, b: string): number {
  const sa = shingles(a)
  const sb = shingles(b)
  if (!sa.size || !sb.size) return 0
  let common = 0
  for (const s of sa) if (sb.has(s)) common++
  return common / Math.min(sa.size, sb.size)
}

export interface CleanedBatch {
  /** Cleaned text of every news item. */
  text: Map<string, string>
  /** News pasted twice: id of the copy → id of the one kept (the longer). */
  repeatOf: Map<string, string>
}

/** `aiRepeats`: copies the AI server saw (id → kept id), accepted when the texts agree. */
export function cleanBatch(news: readonly { id: string; text: string }[], aiRepeats: Record<string, string> = {}): CleanedBatch {
  const junk = batchJunk(news.map((n) => n.text))
  const text = new Map(news.map((n) => [n.id, cleanNews(n.text, junk) || sanitizeTeluguText(n.text.trim())]))
  const repeatOf = new Map<string, string>()
  const ids = [...text.keys()].sort((a, b) => text.get(b)!.length - text.get(a)!.length)
  ids.forEach((id, n) => {
    const kept = ids.slice(0, n).find((k) => !repeatOf.has(k) && overlap(text.get(id)!, text.get(k)!) >= SAME_STORY)
    if (kept) repeatOf.set(id, kept)
  })
  for (const [copy, kept] of Object.entries(aiRepeats)) {
    if (copy === kept || !text.has(copy) || !text.has(kept) || repeatOf.has(copy) || repeatOf.has(kept)) continue
    if (overlap(text.get(copy)!, text.get(kept)!) < SAME_STORY_AI) continue
    const [short, long] = [copy, kept].sort((a, b) => text.get(a)!.length - text.get(b)!.length) as [string, string]
    repeatOf.set(short, long)
  }
  return { text, repeatOf }
}
