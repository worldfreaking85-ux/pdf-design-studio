import '../css/newsInput.css'
import { useRef, useEffect } from 'react'
import type { NewsInputProps } from '../types/newsTypes'

export function NewsInput({ value, onChange, invalid, onClearInvalid, disabled }: NewsInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    textareaRef.current?.focus()
  }, [])

  const words = value.trim() ? value.trim().split(/\s+/).length : 0
  const characters = value.length

  return (
    <div className="news-input-container">
      <div className="news-input-header">
        <label className="news-input-label" htmlFor="news-paragraph-input">
          News Content
        </label>
        <span className="news-word-count">
          {words} words · {characters} chars
        </span>
      </div>
      <textarea
        ref={textareaRef}
        id="news-paragraph-input"
        className={`news-textarea${invalid ? ' invalid' : ''}`}
        placeholder="Paste or type the news article here..."
        value={value}
        disabled={disabled}
        onChange={(e) => {
          onChange(e.target.value)
          if (invalid) onClearInvalid()
        }}
      />
      {invalid && (
        <div className="news-invalid-alert">
          Please enter news content before submitting.
        </div>
      )}
    </div>
  )
}
