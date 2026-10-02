/**
 * What the assistant has learned from the user, saved on this computer:
 * preferred styles (from manual edits of designed stories) and word → category
 * hints (from category corrections). Used by the classifier and the auto-designer.
 */
import { create } from 'zustand'
import type { TextStyle } from '@/editor/model/types'
import { loadJson, saveJson } from '@/lib/storage'
import { isApprovedHeadlineColor, isApprovedHeadlineFont } from '@/editor/paperStyle'
import type { NewsCategory } from './categories'

const STORAGE_KEY = 'newsdesk-ai-memory-v1'

/** Text roles whose look the designer learns separately. */
export type StyleKey = 'kicker' | 'headline' | 'leadHeadline' | 'body'

export const LEARNABLE_STYLE = ['fontFamily', 'fontSize', 'bold', 'italic', 'color', 'align', 'lineHeight', 'letterSpacing'] as const
export type LearnedStyle = Partial<Pick<TextStyle, (typeof LEARNABLE_STYLE)[number]>>

export interface AiMemory {
  styles: Partial<Record<StyleKey, LearnedStyle>>
  /** Image height ÷ width. */
  imageRatio: { lead?: number; normal?: number }
  showKicker: boolean
  /** word → category → weight */
  words: Record<string, Partial<Record<NewsCategory, number>>>
  /** Number of lessons learned, shown in the UI. */
  lessons: number
}

const EMPTY: AiMemory = { styles: {}, imageRatio: {}, showKicker: true, words: {}, lessons: 0 }

/** Sanitizes learned memory so accidental edits or non-headline fonts (e.g. Suranna) cannot corrupt headlines. */
export function sanitizeMemory(m: AiMemory): AiMemory {
  if (!m || !m.styles) return { ...EMPTY, ...(m || {}) }
  const styles: Partial<Record<StyleKey, LearnedStyle>> = { ...m.styles }
  for (const key of ['headline', 'leadHeadline'] as const) {
    if (styles[key]) {
      const s = { ...styles[key] }
      if (s.fontFamily && !isApprovedHeadlineFont(s.fontFamily)) {
        delete s.fontFamily
      }
      if (s.color && !isApprovedHeadlineColor(s.color)) {
        delete s.color
      }
      styles[key] = s
    }
  }
  return { ...m, styles }
}

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'that', 'this', 'from', 'was', 'were', 'are', 'has', 'have', 'its', 'his', 'her', 'their', 'will', 'said'])

/** Distinct lower-case words of 3+ characters (Telugu words keep their suffixes). */
export function tokenize(text: string): string[] {
  const words = text.toLowerCase().split(/[\s.,!?;:"'“”‘’()[\]{}\-–—।|/\\]+/)
  return [...new Set(words.filter((w) => w.length >= 3 && !STOP_WORDS.has(w)))]
}

interface MemoryState extends AiMemory {
  learnStyle: (key: StyleKey, patch: LearnedStyle) => void
  learnImageRatio: (lead: boolean, ratio: number) => void
  learnHideKicker: () => void
  learnCategory: (text: string, from: NewsCategory, to: NewsCategory) => void
  reset: () => void
}

export const useAiMemory = create<MemoryState>()((set) => {
  const learn = (fn: (m: AiMemory) => Partial<AiMemory>): void =>
    set((s) => {
      const next = sanitizeMemory({ ...pick(s), ...fn(s) })
      next.lessons = s.lessons + 1
      save(next)
      return next
    })

  return {
    ...sanitizeMemory(loadJson(STORAGE_KEY, EMPTY)),

    learnStyle: (key, patch) =>
      learn((m) => {
        const cleanPatch = { ...patch }
        if (key === 'headline' || key === 'leadHeadline') {
          if (cleanPatch.fontFamily && !isApprovedHeadlineFont(cleanPatch.fontFamily)) {
            delete cleanPatch.fontFamily
          }
          if (cleanPatch.color && !isApprovedHeadlineColor(cleanPatch.color)) {
            delete cleanPatch.color
          }
        }
        return { styles: { ...m.styles, [key]: { ...m.styles[key], ...cleanPatch } } }
      }),

    learnImageRatio: (lead, ratio) => learn((m) => ({ imageRatio: { ...m.imageRatio, [lead ? 'lead' : 'normal']: ratio } })),

    learnHideKicker: () => learn(() => ({ showKicker: false })),

    learnCategory: (text, from, to) =>
      learn((m) => {
        const words = { ...m.words }
        for (const w of tokenize(text)) {
          const weights = { ...words[w] }
          weights[to] = (weights[to] ?? 0) + 1
          if (from !== to) weights[from] = Math.max(0, (weights[from] ?? 0) - 0.5)
          words[w] = weights
        }
        return { words }
      }),

    reset: () => {
      save(EMPTY)
      set(EMPTY)
    }
  }
})

function pick(s: AiMemory): AiMemory {
  return { styles: s.styles, imageRatio: s.imageRatio, showKicker: s.showKicker, words: s.words, lessons: s.lessons }
}

const save = (m: AiMemory): void => saveJson(STORAGE_KEY, sanitizeMemory(pick(m)))
