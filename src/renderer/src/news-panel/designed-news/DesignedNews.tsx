import './DesignedNews.css'

import { memo, useMemo } from 'react'
import { correctCategory } from '@/ai/assistant'
import { CATEGORIES, CATEGORY_LABEL, type NewsCategory } from '@/ai/categories'
import { useAiMemory } from '@/ai/memory'
import { Icon } from '@/components/ui/Icon'
import { collectStories, focusStory, type DesignedStory } from '@/editor/stories'
import { isEdited, useDesign } from '@/store/designStore'
import { useDocument } from '@/store/documentStore'
import { useSelection } from '@/store/selectionStore'
import { toast } from '@/store/uiStore'

const StoryCard = memo(function StoryCard({ story, edited, active }: { story: DesignedStory; edited: boolean | null; active: boolean }) {
  return (
    <li className={`story-card${active ? ' on' : ''}`} data-news-id={story.newsId}>
      <div className="story-top">
        <span className="story-num">{story.newsN ?? '–'}</span>
        <span className="story-page">
          Page {story.pageN}
          {story.lead && ' · Lead'}
        </span>
        {edited !== null && <span className={`story-status${edited ? ' edited' : ''}`}>{edited ? 'Edited' : 'AI design'}</span>}
        <button
          className="story-edit"
          aria-label="Edit story"
          title="Edit this story on the page"
          onClick={() => focusStory(story.pageId, story.newsId)}
        >
          <Icon name="pencil" size={14} />
        </button>
      </div>
      <p className="story-headline" title={story.headline}>
        {story.headline || 'Untitled story'}
      </p>
      <select
        className="story-category"
        aria-label="Category"
        title="Wrong category? Change it and the AI learns"
        value={story.category}
        onChange={(e) => correctCategory(story, e.target.value as NewsCategory)}
      >
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {CATEGORY_LABEL[c].en}
          </option>
        ))}
      </select>
    </li>
  )
})

/** Every AI-designed story on the pages. */
export function useDesignedStories(): DesignedStory[] {
  const pages = useDocument((s) => s.doc.pages)
  const news = useDocument((s) => s.doc.news)
  const designedNews = useDocument((s) => s.doc.designedNews)
  return useMemo(() => collectStories({ pages, news, designedNews }), [pages, news, designedNews])
}

/** The news panel's "Designed news" view: every AI-designed story, each with an Edit button. */
export function DesignedNews() {
  const stories = useDesignedStories()
  const originals = useDesign((s) => s.originals)
  const storyIds = useDesign((s) => s.storyIds)
  const lessons = useAiMemory((s) => s.lessons)
  const selPage = useSelection((s) => s.pageId)
  const selIds = useSelection((s) => s.ids)

  if (!stories.length) {
    return (
      <div className="side-empty">
        No designed news yet.
        <br />
        Add news with <b>+</b> and click <b>News</b> to let the AI design it.
      </div>
    )
  }

  const selected = new Set(selIds)
  const editedCount = stories.filter((s) => isEdited(s.key, s.blocks, { originals, storyIds })).length

  const resetLearning = (): void => {
    useAiMemory.getState().reset()
    toast('AI learning reset')
  }

  return (
    <section className="designed" aria-label="Designed news">
      <div className="designed-ai-row">
        <span className="designed-ai" title="The assistant learns from your manual edits and category corrections">
          <Icon name="eye" size={14} />
          AI is watching your edits{lessons > 0 && ` · learned ${lessons}`}
          {editedCount > 0 && <b> · {editedCount} edited</b>}
        </span>
        {lessons > 0 && (
          <button className="designed-reset" onClick={resetLearning}>
            Reset
          </button>
        )}
      </div>
      <ol className="designed-list">
        {stories.map((s) => (
          <StoryCard
            key={s.key}
            story={s}
            edited={isEdited(s.key, s.blocks, { originals, storyIds })}
            active={selPage === s.pageId && s.blocks.some((b) => selected.has(b.id))}
          />
        ))}
      </ol>
    </section>
  )
}
