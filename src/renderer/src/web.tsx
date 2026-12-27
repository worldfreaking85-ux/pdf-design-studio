import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './styles/controls.css'
import './App.css'
import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { NewsModal, NewsPanel } from './news-panel'
import { Canvas } from './canvas'
import { HeaderSettingsModal } from './header'
import { ArticleModal } from './components/ArticleModal/ArticleModal'
import { Toast } from './components/Toast/Toast'
import { useDocument, isDirty } from './store/documentStore'
import { useView } from './store/viewStore'
import { useSelection } from './store/selectionStore'
import { useReporters } from './store/reportersStore'
import { fitZoom, stepZoom } from './editor/viewport'
import { serialize, deserialize } from './editor/fileFormat'
import { fitEdition } from './editor/editionFit'
import { applyMatchingColors } from './editor/editionColors'
import { buildNewsReport } from './ai/newsReport'
import './web.css'

function fit() {
  requestAnimationFrame(() => useView.getState().set({ zoom: fitZoom('width') }))
}

// Local documents only. No account credentials, reporter sync or Electron IPC.
function WebEditor() {
  const doc = useDocument(s => s.doc)
  const undo = useDocument(s => s.past.length > 0)
  const { pageLimit, setPageLimit } = useReporters()
  const [pages, setPages] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('Use + to add news and photos. Save a copy before leaving.')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (isDirty()) { e.preventDefault(); e.returnValue = true }
    }
    window.addEventListener('beforeunload', warn)
    window.addEventListener('resize', fit)
    return () => {
      window.removeEventListener('beforeunload', warn)
      window.removeEventListener('resize', fit)
    }
  }, [])
  useEffect(fit, [pages, doc.setup.width])

  async function design() {
    if (doc.pages.some(p => p.blocks.length) && !confirm('Replace current pages with a layout of the new stories?')) return
    setBusy(true)
    setStatus('Measuring Telugu text and fitting photos…')
    try {
      await document.fonts.ready
      const result = await fitEdition(doc.news, buildNewsReport(doc.news).categoryOf)
      const current = useDocument.getState().doc
      applyMatchingColors(current.pages.map(p => p.id))
      useSelection.getState().clear()
      setPages(true)
      setStatus([result.stories + ' stories · ' + result.pages.length + ' pages', ...result.notes].join(' · '))
    } catch (e) { setStatus(String(e)) }
    finally { setBusy(false) }
  }

  function save() {
    const url = URL.createObjectURL(new Blob([serialize(useDocument.getState())], {type:'application/json'}))
    const link = document.createElement('a')
    link.href = url
    link.download = 'edition.newsdesk'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
    setStatus('Download requested. Check your files before leaving this tab.')
  }

  async function open(file: File) {
    if (isDirty() && !confirm('Replace unsaved work?')) return
    try {
      const data = deserialize(await file.text())
      useDocument.getState().load({...data,filePath:null})
      useSelection.getState().clear()
      useView.getState().set({activePageId:null,editingId:null,activeLayerId:null})
      setPages(!data.doc.news.length)
      setStatus('Opened ' + file.name)
      fit()
    } catch(e) {setStatus(String(e))}
  }

  return <div className={'app web-editor ' + (pages ? 'show-pages' : 'show-news')}>
    <header className="webbar">
      <strong>NewsDesk</strong>
      <button disabled={busy} onClick={()=>input.current?.click()}>Open</button>
      <input hidden type="file" ref={input} onChange={e=>{const file=e.target.files?.[0]; if(file) void open(file); e.target.value=''}}/>
      <button disabled={busy} onClick={save}>Save</button>
      <button disabled={busy || !doc.pages.some(p=>p.blocks.length)} onClick={()=>{
        setPages(true)
        useSelection.getState().clear()
        requestAnimationFrame(()=>requestAnimationFrame(()=>window.print()))
      }}>Print / PDF</button>
    </header>
    <nav className="webbar">
      <button aria-pressed={!pages} onClick={()=>setPages(false)}>News ({doc.news.length})</button>
      <button aria-pressed={pages} onClick={()=>setPages(true)}>Pages ({doc.pages.length})</button>
      <button disabled={!undo || busy} onClick={()=>{useDocument.getState().undo();setStatus('Undone')}}>Undo</button>
      <button onClick={fit}>Fit</button>
      {([-1,1] as const).map(dir=><button key={dir} onClick={()=>useView.getState().set({zoom:stepZoom(dir)})}>{dir===1?'+':'−'}</button>)}
    </nav>
    <main className="workspace" inert={busy}>
      <NewsPanel footer={<div className="news-done">
        <label>Maximum pages <select value={pageLimit} onChange={e=>setPageLimit(Number(e.target.value))}>
          {Array.from({length:12},(_,i)=><option key={i}>{i+1}</option>)}
        </select></label>
        <button className="news-done-btn" disabled={busy || !doc.news.length} onClick={design}>{busy?'Designing…':'Design News Layout'}</button>
      </div>}/>
      <div className="center"><Canvas/></div>
    </main>
    <div role="status" className="webstatus">{status}</div>
    <NewsModal/><HeaderSettingsModal/><ArticleModal/><Toast/>
  </div>
}
createRoot(document.getElementById('root')!).render(<WebEditor/>)
