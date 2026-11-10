import { create } from 'zustand'
import type { Doc, TextBlock, ImageBlock } from '@/editor/model/types'
import { useDocument } from '@/store/documentStore'

export interface FullArticleData {
  title: string
  subtitle?: string
  reporter?: string
  dateline?: string
  imageUrl?: string
  imageCaption?: string
  fullText: string
  pageNumber?: number
  category?: string
  sourceEdition?: string
}

interface ArticleReaderState {
  activeArticle: FullArticleData | null
  openArticle: (article: FullArticleData) => void
  closeArticle: () => void
}

export const useArticleReader = create<ArticleReaderState>((set) => ({
  activeArticle: null,
  openArticle: (article) => set({ activeArticle: article }),
  closeArticle: () => set({ activeArticle: null })
}))

/**
 * Resolves all connected headline, subtitle, image, reporter, and full text
 * for any given TextBlock on a newspaper page.
 */
export function resolveArticleData(doc: Doc, pageId: string, block: TextBlock): FullArticleData {
  const page = doc.pages.find((p) => p.id === pageId)
  const pageIdx = doc.pages.findIndex((p) => p.id === pageId)
  const pageNumber = pageIdx >= 0 ? pageIdx + 1 : 1

  // 1. Resolve Title / Headline
  let title = ''
  if (block.role === 'headline') {
    title = block.text
  } else if (page) {
    // If block is part of an AI designed story with a newsId, find the headline with the same newsId
    if (block.story?.newsId) {
      const storyHeadline = page.blocks.find(
        (b): b is TextBlock =>
          b.type === 'text' && b.story?.newsId === block.story?.newsId && b.story?.role === 'headline'
      )
      if (storyHeadline) {
        title = storyHeadline.text
      }
    }

    if (!title) {
      const headlines = page.blocks.filter((b): b is TextBlock => b.type === 'text' && b.role === 'headline')
      if (headlines.length > 0) {
        // Prefer headline positioned above this body block
        const aboveHeadlines = headlines.filter((h) => h.y <= block.y + 30)
        if (aboveHeadlines.length > 0) {
          aboveHeadlines.sort((a, b) => a.y - b.y)
          const best = aboveHeadlines[aboveHeadlines.length - 1]
          if (best) title = best.text
        } else {
          // Fallback to nearest headline
          headlines.sort((a, b) => {
            const distA = Math.hypot(a.x - block.x, a.y - block.y)
            const distB = Math.hypot(b.x - block.x, b.y - block.y)
            return distA - distB
          })
          const best = headlines[0]
          if (best) title = best.text
        }
      }
    }
  }

  if (!title) {
    const firstLine = block.text.split('\n')[0]?.trim() || ''
    title = firstLine.length > 70 ? firstLine.slice(0, 70) + '...' : firstLine || 'వార్తా కథనం (News Story)'
  }

  // 2. Resolve Subtitle / Deck
  let subtitle = ''
  if (page) {
    const subtitles = page.blocks.filter(
      (b): b is TextBlock => b.type === 'text' && (b.role === 'subtitle' || b.story?.role === 'kicker')
    )
    if (subtitles.length > 0) {
      subtitles.sort((a, b) => Math.hypot(a.x - block.x, a.y - block.y) - Math.hypot(b.x - block.x, b.y - block.y))
      const bestSub = subtitles[0]
      if (bestSub) subtitle = bestSub.text
    }
  }

  // 3. Resolve Image and Caption
  let imageUrl: string | undefined = undefined
  let imageCaption: string | undefined = undefined

  if (page) {
    const assets = useDocument.getState().assets
    const imgBlocks = page.blocks.filter((b): b is ImageBlock => b.type === 'image' && Boolean(b.assetId))
    if (imgBlocks.length > 0) {
      imgBlocks.sort((a, b) => Math.hypot(a.x - block.x, a.y - block.y) - Math.hypot(b.x - block.x, b.y - block.y))
      const nearestImg = imgBlocks[0]
      if (nearestImg && nearestImg.assetId && assets[nearestImg.assetId]) {
        imageUrl = assets[nearestImg.assetId]?.url
      }
    }

    const captions = page.blocks.filter((b): b is TextBlock => b.type === 'text' && b.role === 'caption')
    if (captions.length > 0) {
      captions.sort((a, b) => Math.hypot(a.x - block.x, a.y - block.y) - Math.hypot(b.x - block.x, b.y - block.y))
      const bestCap = captions[0]
      if (bestCap) imageCaption = bestCap.text
    }
  }

  // 4. Resolve Reporter / Dateline
  let reporter = 'విశేష ప్రతినిధి · న్యూస్‌డెస్క్ బ్యూరో'
  let dateline = ''
  const prefixMatch = block.text.match(/^([^:\n]{2,35}):\s*/)
  if (prefixMatch && prefixMatch[1]) {
    dateline = prefixMatch[1].trim()
    reporter = `${dateline} (ప్రత్యేక ప్రతినిధి)`
  }

  const category = block.story?.category || 'రాష్ట్ర సమగ్ర వార్తలు'

  return {
    title,
    subtitle: subtitle || undefined,
    reporter,
    dateline: dateline || undefined,
    imageUrl,
    imageCaption,
    fullText: block.text,
    pageNumber,
    category,
    sourceEdition: 'దినపత్రిక సమగ్ర సంచిక'
  }
}
