import './NewsPanel.css'
import { useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useDocument } from '@/store/documentStore'
import { useUi } from '@/store/uiStore'
import { PaperFormatMenu } from './paper-format'
import { NewsArticleList } from './news-articles'
import { DesignedNews, useDesignedStories } from './designed-news'
import { NewsAiButton } from './news-ai-button'
import { HeaderCard } from '@/header'

export function NewsPanel() {
  const news = useDocument((s) => s.doc.news)
  const storyCount = useDesignedStories().length
  const [showDesigned, setShowDesigned] = useState(false)

  const handleAddNews = (): void => {
    setShowDesigned(false)
    useUi.getState().openNewsModal()
  }

  return (
    <aside className="side news-panel" aria-label="News">
      {/* 1. Dedicated Newspaper Header Card */}
      <div className="news-header-section">
        <HeaderCard />
      </div>

      {/* 2. News Articles: Title, Designed Toggle, Paper Format Switcher, Add News (+) */}
      <div className="side-head">
        <div className="side-title">
          <span className="side-title-text">{showDesigned ? 'Designed' : 'News'}</span>
          {!showDesigned && news.length > 0 && <span className="news-total">{news.length}</span>}
        </div>

        <div className="side-actions">
          <button
            className={`designed-btn${showDesigned ? ' on' : ''}`}
            aria-label="Designed news"
            aria-pressed={showDesigned}
            title={showDesigned ? 'Back to news articles' : 'Show designed news'}
            onClick={() => setShowDesigned(!showDesigned)}
          >
            <Icon name="designedNews" />
            {storyCount > 0 && <span className="designed-badge">{storyCount}</span>}
          </button>

          <PaperFormatMenu />

          <button
            className="fab"
            aria-label="Add news"
            title="Add news"
            onClick={handleAddNews}
          >
            <Icon name="plus" />
          </button>
        </div>
      </div>

      {/* Body: Scrollable area showing either Designed News or News Articles List */}
      <div className="news-scroll">
        {showDesigned ? <DesignedNews /> : <NewsArticleList />}
      </div>

      {/* Footer: Bottom "News" / "News completed" AI generation button */}
      <NewsAiButton />
    </aside>
  )
}
