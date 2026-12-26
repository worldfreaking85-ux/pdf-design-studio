import { CATEGORY_COLOR, PASTEL_BORDER_COLORS } from './paperStyle'
import { useDocument } from '@/store/documentStore'
import { CATEGORIES, type NewsCategory } from '@/ai/categories'
import art from '../../../../backend/app/learning/art.json'

export function applyMatchingColors(pageIds: readonly string[]): void {
  const wanted = new Set(pageIds)
  useDocument.getState().commit((doc) => ({
    ...doc,
    pages: doc.pages.map((page) => {
      if (!wanted.has(page.id)) return page
      return {
        ...page,
        blocks: page.blocks.map((block) => {
          if (!block.story || !CATEGORIES.includes(block.story.category as NewsCategory)) return block
          const accent = CATEGORY_COLOR[block.story.category as NewsCategory]
          if (block.type === 'shape' && block.story.role === 'panel') {
            // Keep the story background pastel fill intact; stroke with matching pastel border
            if (block.fill) {
              const strokeColor = PASTEL_BORDER_COLORS[block.fill] ?? accent
              return {
                ...block,
                stroke: strokeColor,
                strokeWidth: 1.5
              }
            }
            return block
          }
          if (block.type === 'text') {
            if (block.story.role === 'deck' && !block.style.fill && block.story.lead)
              return { ...block, style: { ...block.style, color: art.cool } }
            if (block.story.role === 'kicker') {
              return { ...block, style: { ...block.style, color: accent } }
            }
            if (block.story.role === 'headline') {
              // Maintain crisp white ink on solid reverse banners (e.g. red lead banner) and ensure center alignment
              if (block.style.fill && block.style.color === '#ffffff') {
                return { ...block, style: { ...block.style, align: 'center' } }
              }
              // Keep one focal headline per page.
              return { ...block, style: { ...block.style, color: block.story.lead ? art.warm : '#111111', fill: null, align: 'center' } }
            }
          }
          return block
        })
      }
    })
  }))
}
