import { memo, type DragEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { NEWS_DRAG_TYPE } from '@/editor/actions'
import { moveNews } from '@/editor/news'
import type { NewsItem } from '@/editor/model/types'
import { useDocument } from '@/store/documentStore'
import { useUi } from '@/store/uiStore'
import { useReporters } from '@/store/reportersStore'

export interface NewsRowProps {
  item: NewsItem
  index: number
}

export const NewsRow = memo(function NewsRow({ item, index }: NewsRowProps) {
  const cover = useDocument((s) => (item.images[0] ? s.assets[item.images[0]]?.url : undefined))
  const total = useDocument((s) => s.doc.news.length)
  const orderMode = useReporters((s) => s.orderMode)

  const onDragStart = (e: DragEvent<HTMLButtonElement>): void => {
    e.dataTransfer.setData(NEWS_DRAG_TYPE, item.id)
    e.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <li className="news-row-wrap">
      <button
        className="news-row"
        draggable
        title="Click to edit · drag onto a page"
        onDragStart={onDragStart}
        onClick={() => useUi.getState().openNewsModal(item.id)}
      >
        <span className="news-num">{index + 1}</span>
        <span className="news-thumb">
          {cover ? <img src={cover} alt="" draggable={false} decoding="async" /> : <Icon name="paragraph" />}
        </span>
        <span className="news-info">
          <b>{item.headline || `News ${item.n}`}</b>
          <span className="news-snippet">{item.text.trim() || 'No text'}</span>
        </span>
        {item.images.length > 0 && (
          <span className="news-imgs" title={`${item.images.length} image(s)`}>
            <Icon name="image" />
            {item.images.length}
          </span>
        )}
      </button>
      {orderMode === 'manual' && total > 1 && (
        <div className="news-priority-btns">
          <button
            type="button"
            disabled={index === 0}
            title="Move higher in priority"
            onClick={(e) => {
              e.stopPropagation()
              moveNews(item.id, -1)
            }}
          >
            ↑
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            title="Move lower in priority"
            onClick={(e) => {
              e.stopPropagation()
              moveNews(item.id, 1)
            }}
          >
            ↓
          </button>
        </div>
      )}
    </li>
  )
})
