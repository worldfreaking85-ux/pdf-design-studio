import { memo, type DragEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { NEWS_DRAG_TYPE } from '@/editor/actions'
import type { NewsItem } from '@/editor/model/types'
import { useDocument } from '@/store/documentStore'
import { useUi } from '@/store/uiStore'

export interface NewsRowProps {
  item: NewsItem
  index: number
}

export const NewsRow = memo(function NewsRow({ item, index }: NewsRowProps) {
  const cover = useDocument((s) => (item.images[0] ? s.assets[item.images[0]]?.url : undefined))

  const onDragStart = (e: DragEvent<HTMLButtonElement>): void => {
    e.dataTransfer.setData(NEWS_DRAG_TYPE, item.id)
    e.dataTransfer.effectAllowed = 'copy'
  }

  return (
    <li>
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
    </li>
  )
})
