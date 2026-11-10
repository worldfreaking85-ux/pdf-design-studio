import { useEffect, useState } from 'react'
import { useArticleReader } from '@/store/articleReaderStore'
import { toast } from '@/store/uiStore'
import './ArticleModal.css'

export function ArticleModal() {
  const activeArticle = useArticleReader((s) => s.activeArticle)
  const closeArticle = useArticleReader((s) => s.closeArticle)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!activeArticle) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeArticle()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeArticle, closeArticle])

  if (!activeArticle) return null

  const {
    title,
    subtitle,
    reporter,
    dateline,
    imageUrl,
    imageCaption,
    fullText,
    pageNumber,
    category
  } = activeArticle

  const paragraphs = fullText.split('\n').filter((p) => p.trim().length > 0)
  const wordCount = fullText.trim().split(/\s+/).filter(Boolean).length
  const readMinutes = Math.max(1, Math.ceil(wordCount / 160))

  const handleCopy = () => {
    const textToCopy = `${title}\n${subtitle ? subtitle + '\n' : ''}\n${dateline ? dateline + ' - ' : ''}${reporter || ''}\n\n${fullText}`
    navigator.clipboard.writeText(textToCopy).then(() => {
      setCopied(true)
      toast('పూర్తి వార్తా కథనం క్లిప్‌బోర్డ్‌కి కాపీ చేయబడింది! (Article Copied)')
      setTimeout(() => setCopied(false), 2500)
    })
  }

  return (
    <div className="article-modal-backdrop" onClick={closeArticle}>
      <div className="article-modal-container" onClick={(e) => e.stopPropagation()}>
        {/* Header Bar */}
        <div className="article-modal-header">
          <div className="article-header-meta">
            <span className="article-badge-brand">ది న్యూస్‌డెస్క్ · పత్రిక కథనం</span>
            {category && <span className="article-badge-cat">{category}</span>}
            {pageNumber && <span className="article-page-info">పేజీ {pageNumber} · సంచిక</span>}
          </div>
          <div className="article-header-actions">
            <button
              type="button"
              className="article-action-btn"
              onClick={handleCopy}
              title="Copy Complete Article Text"
            >
              {copied ? '✓ కాపీ అయింది!' : '📋 కాపీ చేయండి'}
            </button>
            <button
              type="button"
              className="article-close-btn"
              onClick={closeArticle}
              title="Close (Esc)"
              aria-label="Close"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable Story Body */}
        <div className="article-modal-scroll">
          <div className="article-modal-content">
            {/* Title / Headline */}
            <h1 className="article-modal-headline">{title}</h1>

            {/* Subtitle / Deck */}
            {subtitle && <div className="article-modal-deck">{subtitle}</div>}

            {/* Byline / Reporter card */}
            <div className="article-byline-card">
              <div className="article-byline-left">
                <div className="byline-avatar">🖋️</div>
                <div>
                  <div className="byline-author">{reporter || 'విశేష ప్రతినిధి'}</div>
                  <div className="byline-desk">
                    {dateline ? `${dateline} · ` : ''}న్యూస్‌డెస్క్ ప్రత్యేక కథనం
                  </div>
                </div>
              </div>
              <div className="article-byline-right">
                <span>⏱️ {readMinutes} నిమిషాల పఠనం</span>
                <span>•</span>
                <span>{wordCount} పదాలు</span>
              </div>
            </div>

            {/* Hero Image if present */}
            {imageUrl && (
              <figure className="article-hero-figure">
                <img src={imageUrl} alt={title} className="article-hero-img" />
                {imageCaption && <figcaption className="article-hero-caption">{imageCaption}</figcaption>}
              </figure>
            )}

            {/* Full Article Text */}
            <div className="article-full-text">
              {paragraphs.map((p, i) => (
                <p key={i} className="article-p">
                  {p}
                </p>
              ))}
            </div>

            {/* Editorial End Ornament */}
            <div className="article-end-ornament">❖ ❖ ❖</div>
            <div className="article-editorial-signoff">
              — దినపత్రిక సంపాదక విభాగం సౌజన్యంతో (Published by Editorial Desk)
            </div>

            <button type="button" className="article-footer-back-btn" onClick={closeArticle}>
              ← పత్రిక లేఅవుట్‌కి తిరిగి వెళ్ళండి (Back to Layout)
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
