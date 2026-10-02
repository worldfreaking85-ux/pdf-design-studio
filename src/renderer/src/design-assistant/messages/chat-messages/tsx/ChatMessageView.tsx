import { memo } from 'react'
import { answerDesign } from '@/ai/assistant'
import { CATEGORY_LABEL } from '@/ai/categories'
import { addAttachmentsAsNews, applyDemoLayout } from '@/ai/chat'
import type { CategoryGroup } from '@/ai/newsReport'
import type { Attachment, ChatMessage } from '@/ai/types'
import { Icon } from '@/components/ui/Icon'
import { toast } from '@/store/uiStore'

function copyCode(code: string): void {
  navigator.clipboard
    .writeText(code)
    .then(() => toast('Code copied'))
    .catch(() => toast('Select and copy manually'))
}

function NewsReportView({ total, groups }: { total: number; groups: CategoryGroup[] }) {
  return (
    <div className="ai-report">
      <p>
        I read all <b>{total}</b> news. Here is the breakdown:
      </p>
      <ul>
        {groups.map((g) => {
          const label = CATEGORY_LABEL[g.category]
          return (
            <li key={g.category} data-category={g.category}>
              <span className="rep-name">
                {label.en}
              </span>
              <b className="rep-count">{g.numbers.length}</b>
              <span className="rep-bar" style={{ width: `${(g.numbers.length / total) * 100}%` }} />
              <small className="rep-nums">News {g.numbers.map((n) => `#${n}`).join(', ')}</small>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function FileList({ files }: { files: Attachment[] }) {
  return (
    <ul className="ai-files">
      {files.map((f) => (
        <li key={f.id}>
          <Icon name={f.kind === 'image' ? 'image' : 'file'} />
          <span>{f.name}</span>
        </li>
      ))}
    </ul>
  )
}

export const ChatMessageView = memo(function ChatMessageView({ message }: { message: ChatMessage }) {
  if (message.role === 'me') {
    return (
      <div className="ai-row me">
        <div className="ai-b">
          {message.attachments && <FileList files={message.attachments} />}
          {message.text}
        </div>
      </div>
    )
  }

  return (
    <div className="ai-row ai">
      <div className="ai-av">
        <Icon name="spark" />
      </div>
      <div className="ai-body">
        {message.kind === 'typing' && (
          <span className="ai-typing" aria-label="Assistant is typing">
            <i />
            <i />
            <i />
          </span>
        )}
        {message.kind === 'text' && <p className="ai-text">{message.text}</p>}
        {message.kind === 'report' && <NewsReportView total={message.total} groups={message.groups} />}
        {message.kind === 'permission' && (
          <div className="ai-perm">
            <p>{message.text}</p>
            <div className="ai-perm-actions">
              <button
                className="allow"
                disabled={message.status !== 'pending'}
                aria-pressed={message.status === 'allowed'}
                onClick={() => void answerDesign(message.id, true)}
              >
                <Icon name="check" /> Allow
              </button>
              <button
                className="deny"
                disabled={message.status !== 'pending'}
                aria-pressed={message.status === 'denied'}
                onClick={() => void answerDesign(message.id, false)}
              >
                Deny
              </button>
            </div>
          </div>
        )}
        {message.kind === 'attachments' && (
          <div className="ai-attach">
            <p>
              I got {message.attachments.length} file{message.attachments.length === 1 ? '' : 's'}.
              {message.newsText ? ' Shall I add this as a news story?' : ' Type the news text with the images to add them as a story.'}
            </p>
            <FileList files={message.attachments} />
            {message.newsText && <blockquote>{message.newsText.slice(0, 220)}{message.newsText.length > 220 ? '…' : ''}</blockquote>}
            <button
              className="ai-attach-add"
              disabled={message.addedAs !== null || !message.newsText}
              onClick={() => addAttachmentsAsNews(message.id)}
            >
              {message.addedAs !== null ? (
                <>
                  <Icon name="check" /> Added as News {message.addedAs}
                </>
              ) : (
                <>
                  <Icon name="plus" /> Add as news
                </>
              )}
            </button>
          </div>
        )}
        {message.kind === 'code' && (
          <>
            <p className="ai-text">{message.intro}</p>
            <div className="ai-code">
              <div className="ai-ch">
                <span>generated-layout.html</span>
                <span>
                  <button onClick={() => copyCode(message.code)}>Copy</button>
                  {!message.applied && (
                    <button
                      onClick={() => {
                        applyDemoLayout()
                        toast('Applied to current page')
                      }}
                    >
                      Apply
                    </button>
                  )}
                </span>
              </div>
              <pre>{message.code}</pre>
            </div>
          </>
        )}
      </div>
    </div>
  )
})
