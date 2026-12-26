import { useReporters } from '@/store/reportersStore'
import '../css/newsAiButton.css'
import { startNewsReview } from '@/ai/assistant'
import { Icon } from '@/components/ui/Icon'
import { useChat } from '@/store/chatStore'
import { useDocument } from '@/store/documentStore'
import { useUi } from '@/store/uiStore'

/**
 * Bottom action button in NewsPanel:
 * Triggers AI to read all news and design the newspaper page layout.
 */
export function NewsAiButton() {
  const { pageLimit, setPageLimit } = useReporters()
  const news = useDocument((s) => s.doc.news)
  const newsSeq = useDocument((s) => s.doc.newsSeq)
  const completedAt = useUi((s) => s.newsCompletedAt)
  const busy = useChat((s) => s.busy)
  const completed = news.length > 0 && newsSeq === completedAt

  return (
    <div className="news-done">
      <label style={{ display: 'block', marginBottom: 8 }}>
        Maximum pages{' '}
        <select disabled={busy} value={pageLimit} onChange={(e) => setPageLimit(Number(e.target.value))}>
          {Array.from({ length: 12 }, (_, i) => <option key={i}>{i + 1}</option>)}
        </select>
      </label>
      <button
        className={`news-done-btn${completed ? ' completed' : ''}`}
        disabled={news.length === 0 || busy}
        title={
          news.length === 0
            ? 'Add news with + first'
            : completed
              ? 'News completed — click to let the AI read it again'
              : 'All news added? Click to let the AI read it and design the page'
        }
        onClick={() => void startNewsReview()}
      >
        <Icon name={completed ? 'check' : 'newspaper'} />
        <span>{completed ? 'Layout Completed' : 'Design News Layout'}</span>
      </button>
    </div>
  )
}
