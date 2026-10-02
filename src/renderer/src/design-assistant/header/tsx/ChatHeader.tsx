import '../chatHeader.css'
import { Icon } from '@/components/ui/Icon'
import { useChat } from '@/store/chatStore'
import { NewChatButton } from '../new-chat'
import { ClearChatButton } from '../clear-chat'

export function ChatHeader() {
  const busy = useChat((s) => s.busy)

  return (
    <div className="ai-hd chat-header-root">
      <div className="ai-logo">
        <Icon name="spark" />
      </div>

      <div className="chat-header-info">
        <div className="chat-header-title">Design Assistant</div>
        <div className="chat-header-status">
          <span className="chat-status-dot" />
          <span>{busy ? 'Thinking…' : 'Online · ready'}</span>
        </div>
      </div>

      <div className="chat-header-actions head-actions">
        {/* 1. Plus Icon: New Chat */}
        <NewChatButton />

        {/* 2. Trash Icon: Clear / Delete Chat */}
        <ClearChatButton />
      </div>
    </div>
  )
}
