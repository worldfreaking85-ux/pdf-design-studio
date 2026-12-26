import { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { sample } from './demoSample'
import { createDoc } from './editor/model/defaults'
import { useDocument, type Asset } from './store/documentStore'
import { useHeaderStore } from './header'
import { buildNewsReport } from './ai/newsReport'
import { fitEdition } from './editor/editionFit'
import { applyMatchingColors } from './editor/editionColors'
import { TextContent } from './canvas/TextContent'
import { ImageContent } from './canvas/ImageContent'
import { ShapeContent } from './canvas/ShapeContent'
import { useView } from './store/viewStore'
import type { DesignResult } from './editor/autoLayout'
import '@fontsource/anek-telugu/700.css'
import '@fontsource/noto-serif-telugu/400.css'
import '@fontsource/noto-serif-telugu/700.css'
import '@fontsource/noto-sans-telugu/400.css'
import '@fontsource/noto-sans-telugu/700.css'
import './canvas/Canvas.css'
import './demo.css'

function artwork(water: boolean): Asset {
  const motif = water
    ? '<path fill="#167b88" d="M0 235 Q220 180 480 235 T960 235V480H0Z"/><g stroke="#b9e6db" stroke-width="5"><path d="M140 320h230m70 40h330M20 420h560M660 285h220"/></g><path fill="#3d2734" d="M340 285h260l-55 40H390zM450 100v174H340z"/><path fill="#e05227" d="M462 90v183h128z"/>'
    : '<path fill="#e0b758" d="M0 300L960 230V480H0Z"/><g transform="translate(216 214) skewX(-24)" fill="#133b59" stroke="#b2dadd" stroke-width="4"><rect width="590" height="200"/><path d="M0 50H590M0 100H590M0 150H590M100 0v200M200 0v200M300 0v200M400 0v200M500 0v200"/></g>'
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="480"><rect width="960" height="480" fill="#f6db9e"/><circle cx="565" cy="154" r="112" fill="#f2733d"/><path fill="#688a72" d="M0 200Q200 60 420 215T960 120V480H0Z"/><path fill="#234b45" d="M0 254Q150 150 444 250T960 190V480H0Z"/>'+motif+'</svg>'
  return { url: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), w:960, h:480 }
}

async function picture(file: File): Promise<Asset> {
  const url = URL.createObjectURL(file)
  const img = new Image()
  img.src = url
  await img.decode()
  return {url, w:img.naturalWidth, h:img.naturalHeight}
}

function weave(): Asset {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="660" height="500"><defs><pattern id="loom" width="100" height="100" patternUnits="userSpaceOnUse"><rect width="100" height="100" fill="#0c5f68"/><path d="M0 50L50 0L100 50L50 100Z" fill="#953146" stroke="#f5b951" stroke-width="9"/><path d="M30 50L50 30L70 50L50 70Z" fill="#ffdfac"/></pattern></defs><rect width="660" height="500" fill="url(#loom)"/><path d="M60 0V800M600 0V800" stroke="#aa2136" stroke-width="70"/><path d="M50 0V800M610 0V800" stroke="#efb859" stroke-width="12"/></svg>'
  return {url:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),w:660,h:500}
}

function Demo() {
  const [copy, setCopy] = useState(sample)
  const [title, setTitle] = useState('జనవెలుగు')
  const [photos, setPhotos] = useState<Record<string, Asset>>({})
  const [result, setResult] = useState<DesignResult>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const doc = useDocument(s => s.doc)
  const { width, height } = doc.setup
  const stories = copy.trim().split(/\n---\s*\n/).filter(x=>x.trim()).map(x=>x.trim())
  async function generate() {
    setBusy(true)
    setError('')
    setResult(undefined)
    try {
      await new Promise(resolve=>setTimeout(resolve, 25))
      const assets: Record<string, Asset> = {}
      const news = stories.map((raw,i)=>{
        const [headline, ...lines] = raw.split('\n')
        const text = lines.join('\n').trim()
        if (!headline || !text) throw new Error('Add both headline and body for story ' + (i+1))
        const id = 'story-' + i
        const asset = photos[raw] ?? (copy !== sample ? undefined : i === 5 ? weave() : i < 2 ? artwork(i === 1) : undefined)
        if (asset) assets[id] = asset
        return {id,n:i+1,headline,text,images:asset ? [id] : []}
      })
      if (!news.length) throw new Error('Add a story first')
      useView.getState().set({preview:true})
      useHeaderStore.getState().updateConfig({name:title, color:'#085595', rightEarText:copy === sample ? 'నమూనా వార్తలు' : 'ప్రత్యేక సంచిక'})
      useDocument.getState().load({doc:{...createDoc(),news,newsSeq:news.length},assets,versions:[],filePath:null})
      await document.fonts.ready
      const output = await fitEdition(news,buildNewsReport(news).categoryOf,undefined,{run:0})
      applyMatchingColors(useDocument.getState().doc.pages.map(p=>p.id))
      setResult(output)
    } catch(e) { setError(String(e)) }
    finally { setBusy(false) }
  }
  useEffect(()=>{void generate()},[])
  const [zoom,setZoom] = useState(0.5)
  useEffect(()=>{
    const resize=()=>setZoom(Math.min(1,(innerWidth-(innerWidth>850?400:30))/width))
    resize()
    window.addEventListener('resize',resize)
    return ()=>window.removeEventListener('resize',resize)
  },[width])
  return <main>
    <aside>
      <h1>NewsDesk <small>తెలుగు</small></h1>
      <fieldset disabled={busy}>
        <label>Paper name<input value={title} onChange={e=>{setTitle(e.target.value);setResult(undefined)}}/></label>
        <label>Headline, then body · separate stories with ---</label>
        <textarea value={copy} onChange={e=>{setCopy(e.target.value);setResult(undefined)}}/>
        <details><summary>Photos · {stories.length} articles</summary>
          {stories.map((s,i)=><label key={s.slice(0,40)+i}>{i+1}. {s.split('\n')[0]?.slice(0,35)}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={async e=>{
              const file=e.target.files?.[0]
              if (!file) return
              setBusy(true)
              setResult(undefined)
              try { setPhotos({...photos,[s]:await picture(file)}) } catch { setError('Image could not be loaded') }
              finally {setBusy(false)}
            }}/></label>)}
        </details>
        <button onClick={generate}>{busy?'Measuring…':'Design edition'}</button>
        <button disabled={!result} onClick={()=>window.print()}>Print / Save PDF</button>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      {result && <section>
        <strong>{result.pages.length} {result.pages.length === 1 ? 'page' : 'pages'} · {result.density} · {result.stories} stories</strong>
        {result.trials?.map(t=><p key={t.density}>{t.density} · {t.pages} {t.pages === 1 ? 'page' : 'pages'} · {t.slack}% max gap · {t.faults} issues</p>)}
        {result.notes.map((s,i)=><p key={i}>{s}</p>)}
      </section>}
    </aside>
    <article>{result && doc.pages.map(p=><div key={p.id} className="paper" style={{width,height,zoom}}>
      {p.blocks.map(b=><div key={b.id} style={{position:'absolute',left:b.x,top:b.y,width:b.w,height:b.h,opacity:b.opacity,transform:'rotate('+b.rotation+'deg)'}}>
        {b.type==='text'?<TextContent block={b} pageId={p.id} editing={false}/>:b.type==='image'?<ImageContent block={b}/>:<ShapeContent block={b}/>}
      </div>)}
    </div>)}</article>
  </main>
}
createRoot(document.getElementById('root')!).render(<Demo/>)
