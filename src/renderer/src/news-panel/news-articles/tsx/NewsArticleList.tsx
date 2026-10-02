import '../css/newsArticles.css'
import { useRef, useEffect } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useDocument } from '@/store/documentStore'
import { NewsRow } from './NewsRow'

export function NewsArticleList() {
  const news = useDocument((s) => s.doc.news)
  const designedCount = useDocument((s) => s.doc.designedNews.length)
  const listRef = useRef<HTMLOListElement>(null)
  const prevCount = useRef(news.length)

  useEffect(() => {
    if (news.length > prevCount.current) {
      requestAnimationFrame(() => listRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' }))
    }
    prevCount.current = news.length
  }, [news.length])

  if (news.length === 0) {
    return (
      <div className="side-empty">
        {designedCount > 0 ? (
          <>
            All {designedCount} news are designed on the pages.
            <br />
            Click <Icon name="designedNews" size={12} /> to see them, or <b>+</b> to start new news from News 1.
          </>
        ) : (
          <>
            No news added yet.
            <br />
            Click <b>+</b> to add your first story.
          </>
        )}
      </div>
    )
  }

  return (
    <ol className="news-list" ref={listRef}>
      {news.map((item, i) => (
        <NewsRow key={item.id} item={item} index={i} />
      ))}
    </ol>
  )
}
