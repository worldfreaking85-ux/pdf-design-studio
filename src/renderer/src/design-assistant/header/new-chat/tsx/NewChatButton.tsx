import '../css/newChat.css'
import { Icon } from '@/components/ui/Icon'
import { useChat } from '@/store/chatStore'

export function NewChatButton() {
  const { reset } = useChat.getState()

  return (
    <button
      type="button"
      className="ai-new-chat-btn"
      title="New chat"
      aria-label="New chat"
      onClick={reset}
    >
      <Icon name="plus" />
    </button>
  )
}
