/** AI-designed stories on the pages: listing, focusing for manual edits, re-categorising. */
import { CATEGORY_LABEL, type NewsCategory } from '@/ai/categories'
import { selectBlocks } from '@/editor/actions'
import { blockBounds } from '@/editor/measure'
import { unionRects } from '@/editor/model/geometry'
import { updateBlocks } from '@/editor/model/docOps'
import type { Block, Doc } from '@/editor/model/types'
import { zoomToRect } from '@/editor/viewport'
import { useDocument } from '@/store/documentStore'

export interface DesignedStory {
  /** pageId + newsId (the same news can be designed on several pages). */
  key: string
  pageId: string
  pageN: number
  newsId: string
  /** News number as shown in the news list, or null if that news was deleted. */
  newsN: number | null
  category: NewsCategory
  lead: boolean
  headline: string
  blocks: Block[]
}

/** Every designed story, in page order then top-to-bottom, left-to-right. */
export function collectStories(doc: Pick<Doc, 'pages' | 'news' | 'designedNews'>): DesignedStory[] {
  const newsN = new Map([...doc.designedNews, ...doc.news].map((n) => [n.id, n.n]))
  const stories: (DesignedStory & { x: number; y: number })[] = []
  doc.pages.forEach((page, i) => {
    const byNews = new Map<string, Block[]>()
    for (const b of page.blocks) {
      if (!b.story) continue
      const list = byNews.get(b.story.newsId)
      if (list) list.push(b)
      else byNews.set(b.story.newsId, [b])
    }
    for (const [newsId, blocks] of byNews) {
      const ref = blocks[0]!.story!
      const head = blocks.find((b) => b.story?.role === 'headline')
      stories.push({
        key: `${page.id}:${newsId}`,
        pageId: page.id,
        pageN: i + 1,
        newsId,
        newsN: newsN.get(newsId) ?? null,
        category: ref.category as NewsCategory,
        lead: ref.lead,
        headline: head?.type === 'text' ? head.text : '',
        blocks,
        x: Math.min(...blocks.map((b) => b.x)),
        y: Math.min(...blocks.map((b) => b.y))
      })
    }
  })
  return stories
    .sort((a, b) => a.pageN - b.pageN || a.y - b.y || a.x - b.x)
    .map(({ x: _x, y: _y, ...s }) => s)
}

export const storyBlocks = (doc: Doc, pageId: string, newsId: string): Block[] =>
  doc.pages.find((p) => p.id === pageId)?.blocks.filter((b) => b.story?.newsId === newsId) ?? []

/** Selects the story and zooms to it so it can be edited with the normal tools. */
export function focusStory(pageId: string, newsId: string): void {
  const blocks = storyBlocks(useDocument.getState().doc, pageId, newsId)
  if (!blocks.length) return
  selectBlocks(pageId, blocks.map((b) => b.id))
  const rect = unionRects(blocks.map(blockBounds))
  if (rect) zoomToRect(pageId, { x: rect.x - 12, y: rect.y - 12, w: rect.w + 24, h: rect.h + 24 })
}

/** Changes a story's category; its section label on the page follows. */
export function setStoryCategory(pageId: string, newsId: string, category: NewsCategory): void {
  const ids = new Set(storyBlocks(useDocument.getState().doc, pageId, newsId).map((b) => b.id))
  useDocument.getState().commit((d) =>
    updateBlocks(d, pageId, ids, (b) => {
      if (!b.story) return b
      const story = { ...b.story, category }
      if (b.type === 'text' && b.story.role === 'kicker') return { ...b, story, text: CATEGORY_LABEL[category].en }
      return { ...b, story }
    })
  )
}
