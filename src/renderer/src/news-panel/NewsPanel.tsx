import { LeadTraining } from './LeadTraining'
import './NewsPanel.css'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useDocument } from '@/store/documentStore'
import { toast, useUi } from '@/store/uiStore'
import { useReporters } from '@/store/reportersStore'
import { PaperFormatMenu } from './paper-format'
import { NewsArticleList } from './news-articles'
import { DesignedNews, useDesignedStories } from './designed-news'
import { NewsAiButton } from './news-ai-button'
import { HeaderCard } from '@/header'

export function NewsPanel({ footer }: { footer?: React.ReactNode }) {
  const news = useDocument((s) => s.doc.news)
  const storyCount = useDesignedStories().length
  const [showDesigned, setShowDesigned] = useState(false)
  const { alerts, orderMode, setOrderMode, refreshOverview } = useReporters()
  const seenAlertIds = useRef<Set<number>>(new Set())

  useEffect(() => {
    if (!window.desktop) return
    void refreshOverview()
    const timer = window.setInterval(() => void refreshOverview(), 5000)
    return () => window.clearInterval(timer)
  }, [refreshOverview])

  useEffect(() => {
    for (const alert of alerts) {
      if (!alert.seen && !seenAlertIds.current.has(alert.id)) {
        seenAlertIds.current.add(alert.id)
        toast(`⚠️ Security Alert: ${alert.message}`)
      }
    }
  }, [alerts])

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

      {/* 2. News Articles: Title, Reporters, Designed Toggle, Paper Format Switcher, Add News (+) */}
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

      {!showDesigned && news.length > 1 && (
        <div className="news-order-bar">
          <span>Order:</span>
          <div className="news-order-pills">
            <button
              type="button"
              className={orderMode === 'manual' ? 'on' : ''}
              onClick={() => setOrderMode('manual')}
              title="Set 1st, 2nd, 3rd news priority manually"
            >
              1, 2, 3 Manual
            </button>
            <button
              type="button"
              className={orderMode === 'ai' ? 'on' : ''}
              onClick={() => setOrderMode('ai')}
              title="Let AI decide news priority order"
            >
              ✨ AI Order
            </button>
          </div>
        </div>
      )}

      {!showDesigned && orderMode === "manual" && news.length > 1 && <LeadTraining />}
      {/* Body: Scrollable area showing either Designed News or News Articles List */}
      <div className="news-scroll">
        {showDesigned ? <DesignedNews /> : <NewsArticleList />}
      </div>

      {/* Footer: Bottom "News" / "News completed" AI generation button */}
      {footer ?? <NewsAiButton />}
    </aside>
  )
}
