/** News items: add / update / delete as undoable document changes. */
import type { Doc, NewsItem } from '@/editor/model/types'
import { uid } from '@/lib/ids'
import { useDocument } from '@/store/documentStore'

const withNews = (d: Doc, news: NewsItem[], newsSeq = d.newsSeq): Doc => ({ ...d, news, newsSeq })

/** Adds a news item and returns its number. */
export function addNews(text: string, images: string[], headline?: string, deck?: string): number {
  const n = useDocument.getState().doc.newsSeq + 1
  useDocument.getState().commit((d) =>
    withNews(d, [...d.news, {
      id: uid('n'),
      n,
      text,
      images,
      headline: headline?.trim() || undefined,
      deck: deck?.trim() || undefined
    }], n)
  )
  return n
}

export function updateNews(id: string, text: string, images: string[], headline?: string, deck?: string): void {
  useDocument.getState().commit((d) =>
    withNews(d, d.news.map((item) => (item.id === id ? {
      ...item,
      text,
      images,
      headline: headline?.trim() || undefined,
      deck: deck?.trim() || undefined
    } : item)))
  )
}

export function deleteNews(id: string): void {
  useDocument.getState().commit((d) => withNews(d, d.news.filter((item) => item.id !== id)))
}

/** Moves a news item up (-1) or down (+1) in editorial priority order. */
export function moveNews(id: string, delta: -1 | 1): void {
  useDocument.getState().commit((d) => {
    const idx = d.news.findIndex((item) => item.id === id)
    const target = idx + delta
    if (idx < 0 || target < 0 || target >= d.news.length) return d
    const next = [...d.news]
    const [moved] = next.splice(idx, 1)
    next.splice(target, 0, moved!)
    return withNews(d, next)
  })
}

/** A news item from the waiting list or from the already-designed ones. */
export const findNews = (d: Pick<Doc, 'news' | 'designedNews'>, id: string): NewsItem | undefined =>
  d.news.find((n) => n.id === id) ?? d.designedNews.find((n) => n.id === id)

/** Moves designed news off the waiting list; when the list is empty the next news is News 1 again. */
export function finishBatch(d: Doc, designedIds: ReadonlySet<string>): Doc {
  const designed = d.news.filter((n) => designedIds.has(n.id))
  const waiting = d.news.filter((n) => !designedIds.has(n.id))
  return { ...d, news: waiting, newsSeq: waiting.length ? d.newsSeq : 0, designedNews: [...d.designedNews, ...designed] }
}
