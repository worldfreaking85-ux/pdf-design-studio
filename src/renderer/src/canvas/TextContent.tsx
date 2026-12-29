import { memo, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { updateBlocks } from '@/editor/model/docOps'
import type { TextBlock } from '@/editor/model/types'
import { shownText } from '@/editor/hyphenate'
import { paragraphCss, runInCss, textCss } from '@/editor/textStyle'
import { useDocument } from '@/store/documentStore'
import { useView } from '@/store/viewStore'
import { useArticleReader, resolveArticleData } from '@/store/articleReaderStore'

const VALIGN = { top: 'flex-start', middle: 'center', bottom: 'flex-end' } as const
const BULLET = /^[■●▶►▪•]\s?/

interface Props {
  block: TextBlock
  pageId: string
  editing: boolean
}

/** Read view renders paragraphs; edit view is a plain-text contentEditable remounted via `key`. */
export const TextContent = memo(function TextContent({ block, pageId, editing }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isOverflowing, setIsOverflowing] = useState(false)
  const doneRef = useRef(true)
  const preview = useView((s) => s.preview)
  const s = block.style
  const fixed = !block.autoHeight
  const css = textCss(s, fixed)

  useLayoutEffect(() => {
    if (editing || !fixed) {
      setIsOverflowing(false)
      return
    }
    const container = containerRef.current
    if (!container) return

    const checkOverflow = () => {
      const hasOverflow = container.scrollHeight > container.clientHeight + 4
      setIsOverflowing(hasOverflow)
    }

    checkOverflow()
    const ro = new ResizeObserver(checkOverflow)
    ro.observe(container)
    return () => ro.disconnect()
  }, [editing, fixed, block.text, block.w, block.h, block.style])

  useEffect(() => {
    const el = ref.current
    if (!editing || !el) return
    doneRef.current = false
    el.focus()
    const range = document.createRange()
    range.selectNodeContents(el)
    range.collapse(false)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
  }, [editing])

  const finish = (): void => {
    if (doneRef.current) return
    doneRef.current = true
    const text = (ref.current?.innerText ?? block.text).replace(/\n$/, '')
    if (text !== block.text) {
      useDocument
        .getState()
        .commit((d) => updateBlocks(d, pageId, new Set([block.id]), (b) => (b.type === 'text' ? { ...b, text } : b)))
    }
    const view = useView.getState()
    if (view.editingId === block.id) view.set({ editingId: null })
  }

  const wrapStyle: CSSProperties = {
    justifyContent: VALIGN[s.valign],
    background: s.fill ?? undefined
  }

  const isParagraph = block.role === 'body'
  const showRuledLines = isParagraph && !preview
  const rowHeightEm = s.lineHeight ?? 1.6
  const ruledStyle: CSSProperties = showRuledLines
    ? {
        backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent calc(${rowHeightEm}em - 1px), rgba(100, 116, 139, 0.25) calc(${rowHeightEm}em - 1px), rgba(100, 116, 139, 0.25) ${rowHeightEm}em)`,
        backgroundSize: `100% ${rowHeightEm}em`,
        backgroundOrigin: 'content-box'
      }
    : {}

  if (editing) {
    return (
      <div className={`txt-wrap${fixed ? ' fixed' : ''}`} style={wrapStyle}>
        <div
          key="edit"
          ref={ref}
          className="txt is-editing"
          style={{ ...css, ...ruledStyle }}
          contentEditable="plaintext-only"
          suppressContentEditableWarning
          spellCheck={false}
          onBlur={finish}
          onPointerDown={(e) => e.stopPropagation()}
          onPaste={(e) => {
            e.preventDefault()
            const text = e.clipboardData.getData('text/plain').replace(/[ \t]+/g, ' ')
            document.execCommand('insertText', false, text)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault()
              e.stopPropagation()
              finish()
            }
          }}
        >
          {block.text}
        </div>
      </div>
    )
  }

  const lineContent = (line: string, first: boolean): ReactNode => {
    const n = first ? Math.min(s.runIn ?? 0, line.length) : 0
    const rest = shownText(line.slice(n), s).text
    const mark = s.bulletColor ? rest.match(BULLET) : null
    return (
      <>
        {n > 0 && <span style={runInCss}>{line.slice(0, n)}</span>}
        {mark ? <span style={{ color: s.bulletColor! }}>{mark[0]}</span> : null}
        {mark ? rest.slice(mark[0].length) : rest}
      </>
    )
  }
  const overlayBg = s.fill
    ? `linear-gradient(to bottom, transparent 0%, ${s.fill} 80%)`
    : undefined

  return (
    <div ref={containerRef} className={`txt-wrap${fixed ? ' fixed' : ''}`} style={wrapStyle}>
      <div key="view" className={`txt${s.dropCap ? ' drop-cap' : ''}${showRuledLines ? ' is-ruled' : ''}`} style={{ ...css, ...ruledStyle }}>
        {block.text.split('\n').map((line, i) => (
          <p key={i} style={paragraphCss(s, i === 0, line)}>
            {s.highlight && line ? (
              <mark style={{ backgroundColor: s.highlight }}>{lineContent(line, i === 0)}</mark>
            ) : line ? (
              lineContent(line, i === 0)
            ) : (
              '\u00a0'
            )}
          </p>
        ))}
      </div>
      {isParagraph && fixed && isOverflowing && !editing && (
        <div className="txt-read-more-overlay" style={overlayBg ? { background: overlayBg } : undefined}>
          <button
            type="button"
            className="read-more-btn"
            title="పూర్తి వార్తా కథనం చదవండి / Click to Read Full Article"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation()
              const doc = useDocument.getState().doc
              const article = resolveArticleData(doc, pageId, block)
              useArticleReader.getState().openArticle(article)
            }}
          >
            <span className="rm-icon">📖</span>
            <span className="rm-label">మరిన్ని వివరాలు... / Read More ↗</span>
          </button>
        </div>
      )}
    </div>
  )
})
