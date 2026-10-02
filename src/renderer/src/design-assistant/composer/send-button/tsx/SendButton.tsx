import '../css/sendButton.css'
import { Icon } from '@/components/ui/Icon'

export interface SendButtonProps {
  disabled: boolean
  onClick: () => void
}

/**
 * Up Arrow Send Button:
 * Submits the user prompt and attachments to the AI assistant.
 */
export function SendButton({ disabled, onClick }: SendButtonProps) {
  return (
    <button
      type="button"
      className="send ai-send-btn"
      aria-label="Send"
      title="Send prompt to AI (Up Arrow / Enter)"
      disabled={disabled}
      onClick={onClick}
    >
      <Icon name="send" />
    </button>
  )
}
