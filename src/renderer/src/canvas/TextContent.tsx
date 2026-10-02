import { memo, useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { updateBlocks } from '@/editor/model/docOps'
import type { TextBlock } from '@/editor/model/types'
import { shownText } from '@/editor/hyphenate'
import { paragraphCss, runInCss, textCss } from '@/editor/textStyle'
import { useDocument } from '@/store/documentStore'
import { useView } from '@/store/viewStore'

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
  const doneRef = useRef(true)
  const s = block.style
  const fixed = !block.autoHeight
  const css = textCss(s, fixed)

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

  if (editing) {
    return (
      <div className={`txt-wrap${fixed ? ' fixed' : ''}`} style={wrapStyle}>
        <div
          key="edit"
          ref={ref}
          className="txt is-editing"
          style={css}
          contentEditable="plaintext-only"
          suppressContentEditableWarning
          spellCheck={false}
          onBlur={finish}
          onPointerDown={(e) => e.stopPropagation()}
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

  const pStyle = paragraphCss(s)
  const firstStyle = paragraphCss(s, true)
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
  return (
    <div className={`txt-wrap${fixed ? ' fixed' : ''}`} style={wrapStyle}>
      <div key="view" className={`txt${s.dropCap ? ' drop-cap' : ''}`} style={css}>
        {block.text.split('\n').map((line, i) => (
          <p key={i} style={i === 0 ? firstStyle : pStyle}>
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
    </div>
  )
})
