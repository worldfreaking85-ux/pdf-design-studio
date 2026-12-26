import { useState } from 'react'
import { useDocument } from '@/store/documentStore'
import { toast } from '@/store/uiStore'
import { readExamples, saveExamples, recordLead, type PhotoLayout } from '@/editor/editionPolicy'

export function LeadTraining() {
  const news = useDocument(s => s.doc.news)
  const [rows, setRows] = useState(readExamples)
  const [style, setStyle] = useState<PhotoLayout>('auto')
  const lead = news[0]
  function update(action: 'learn' | 'undo') {
    try {
      const next = action === 'learn' ? recordLead(rows, news, style) : rows.slice(0, -1)
      saveExamples(next)
      setRows(next)
      toast(action === 'learn' ? 'Lead saved locally. Switch to AI Order to apply preferences.' : 'Last example removed')
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Cannot save preferences')
    }
  }
  return <details className="lead-training">
    <summary>Train AI · {rows.length} examples</summary>
    <p>Move your preferred lead to #1. Saving again replaces this batch.</p>
    <b>#1 · {(lead?.headline || lead?.text || '').slice(0, 60)}</b>
    {!!lead?.images.length && <label>Lead photo
      <select value={style} onChange={e => setStyle(e.target.value as PhotoLayout)}>
        <option value="auto">Automatic</option>
        <option value="classic">Classic</option>
        <option value="photoSide">Beside text</option>
        <option value="photoTop">Below headline</option>
        <option value="photoFirst">Above headline</option>
      </select>
    </label>}
    <div className="news-order-pills">
      <button type="button" onClick={() => update('learn')}>Learn lead</button>
      <button type="button" disabled={!rows.length} onClick={() => update('undo')}>Remove latest</button>
    </div>
  </details>
}
