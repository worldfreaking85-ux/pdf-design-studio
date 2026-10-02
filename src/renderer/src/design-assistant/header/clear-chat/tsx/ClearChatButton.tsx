import '../css/clearChat.css'
import { Icon } from '@/components/ui/Icon'
import { useChat } from '@/store/chatStore'

export function ClearChatButton() {
  const { reset } = useChat.getState()

  return (
    <button
      type="button"
      className="ai-clear-chat-btn"
      title="Clear chat"
      aria-label="Clear chat"
      onClick={reset}
    >
      <Icon name="trashSmall" />
    </button>
  )
}
