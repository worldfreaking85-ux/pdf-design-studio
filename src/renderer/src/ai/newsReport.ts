import type { NewsItem } from '@/editor/model/types'
import { CATEGORIES, classifyNews, type NewsCategory } from './categories'

export interface CategoryGroup {
  category: NewsCategory
  /** News numbers (as shown on the cards). */
  numbers: number[]
}

export interface NewsReport {
  total: number
  groups: CategoryGroup[]
  categoryOf: Record<string, NewsCategory>
}

/** Reads every news item and groups them by category (largest group first). `known` categories (from the AI plan) win. */
export function buildNewsReport(news: readonly NewsItem[], known: Record<string, NewsCategory> = {}): NewsReport {
  const categoryOf: Record<string, NewsCategory> = {}
  const byCategory = new Map<NewsCategory, number[]>()
  for (const item of news) {
    const category = known[item.id] ?? classifyNews(item.text)
    categoryOf[item.id] = category
    byCategory.set(category, [...(byCategory.get(category) ?? []), item.n])
  }
  const groups = CATEGORIES.filter((c) => byCategory.has(c))
    .map((category) => ({ category, numbers: byCategory.get(category)! }))
    .sort((a, b) => b.numbers.length - a.numbers.length)
  return { total: news.length, groups, categoryOf }
}
