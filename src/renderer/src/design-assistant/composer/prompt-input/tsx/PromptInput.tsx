import '../css/promptInput.css'
import { forwardRef, type KeyboardEvent } from 'react'

export interface PromptInputProps {
  value: string
  placeholder: string
  onChange: (val: string) => void
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void
}

export const PromptInput = forwardRef<HTMLTextAreaElement, PromptInputProps>(function PromptInput(
  { value, placeholder, onChange, onKeyDown },
  ref
) {
  return (
    <textarea
      ref={ref}
      rows={1}
      placeholder={placeholder}
      aria-label="Message Design Assistant"
      value={value}
      className="prompt-textarea"
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={onKeyDown}
    />
  )
})
