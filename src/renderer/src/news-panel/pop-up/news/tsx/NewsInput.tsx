import '../css/newsInput.css'
import type { NewsInputProps } from '../types/newsTypes'

export function NewsInput({
  headline,
  onHeadlineChange,
  deck,
  onDeckChange,
  value,
  onChange,
  invalid,
  onClearInvalid,
  disabled
}: NewsInputProps) {
  const words = value.trim() ? value.trim().split(/\s+/).length : 0
  const characters = value.length

  return (
    <div className="news-input-container">
      {/* 1. Title / Headline (Optional) */}
      <div className="news-field-group">
        <div className="news-input-header">
          <label className="news-input-label" htmlFor="news-title-input">
            Title / Headline <span className="news-optional-tag">(Optional)</span>
          </label>
        </div>
        <input
          id="news-title-input"
          type="text"
          className="news-text-input"
          placeholder="Enter title (optional — AI will generate if left empty)..."
          value={headline ?? ''}
          disabled={disabled}
          onChange={(e) => onHeadlineChange?.(e.target.value)}
        />
      </div>

      {/* 2. Subtitle / Deck (Optional) */}
      <div className="news-field-group">
        <div className="news-input-header">
          <label className="news-input-label" htmlFor="news-subtitle-input">
            Subtitle / Deck <span className="news-optional-tag">(Optional)</span>
          </label>
        </div>
        <input
          id="news-subtitle-input"
          type="text"
          className="news-text-input"
          placeholder="Enter subtitle (optional)..."
          value={deck ?? ''}
          disabled={disabled}
          onChange={(e) => onDeckChange?.(e.target.value)}
        />
      </div>

      {/* 3. News Content / Paragraph (Required) */}
      <div className="news-field-group">
        <div className="news-input-header">
          <label className="news-input-label" htmlFor="news-paragraph-input">
            Paragraph / News Content <span className="news-required-tag">*</span>
          </label>
          <span className="news-word-count">
            {words} words · {characters} chars
          </span>
        </div>
        <textarea
          id="news-paragraph-input"
          className={`news-textarea${invalid ? ' invalid' : ''}`}
          placeholder="Paste or type the news article / paragraph here..."
          value={value}
          disabled={disabled}
          onChange={(e) => {
            onChange(e.target.value)
            if (invalid) onClearInvalid()
          }}
        />
        {invalid && (
          <div className="news-invalid-alert">
            Please enter news paragraph content before submitting.
          </div>
        )}
      </div>
    </div>
  )
}
