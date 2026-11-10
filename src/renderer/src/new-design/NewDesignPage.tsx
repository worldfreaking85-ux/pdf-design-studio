import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { useAuth } from '@/auth/ts/authStore'
import { useDocument } from '@/store/documentStore'
import { createDoc } from '@/editor/model/defaults'
import {
  ALL_INDIAN_STATES,
  SZ,
  tplsFor,
  fromTpl,
  cleanD,
  pageHTML,
  buildMultiPageTemplateDoc,
  mkpg,
  isrc,
  esc,
  type MandalamDoc,
  type MandalamPage,
  type MandalamArticle,
  type MandalamTemplateItem
} from './templatesData'
import { toast } from '@/store/uiStore'
import './NewDesignPage.css'

export type HubTab = 'templates' | 'editor'

// Colors palette for formatting bar
const TEXT_COLORS = [
  '#000000',
  '#c0392b',
  '#1565c0',
  '#2e7d32',
  '#e65100',
  '#6a1b9a',
  '#ffffff',
  '#ffeb3b',
  '#80deea',
  '#ffcc80'
]
const ALIGNMENTS = ['justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull'] as const
const ALIGN_ICONS = ['⇤', '↔', '⇥', '☰']

// Miniature scaled sheet thumbnail component
function SheetThumbnail({
  doc,
  page,
  targetWidth
}: {
  doc: MandalamDoc
  page: MandalamPage
  targetWidth?: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState<number>(0.2)

  useEffect(() => {
    if (targetWidth) {
      const s = SZ[doc.size] || SZ.a3!
      setScale(targetWidth / s.w)
      return
    }
    const update = () => {
      if (!containerRef.current) return
      const w = containerRef.current.clientWidth || 300
      const s = SZ[doc.size] || SZ.a3!
      setScale(Math.max(0.04, w / s.w))
    }
    update()
    const ro = new ResizeObserver(update)
    if (containerRef.current) ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [doc.size, targetWidth])

  const s = SZ[doc.size] || SZ.a3!
  const html = useMemo(() => pageHTML(doc, page, true, scale), [doc, page, scale])

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        aspectRatio: `${s.w} / ${s.h}`,
        overflow: 'hidden',
        position: 'relative',
        background: '#fffdf6',
        borderRadius: 8
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  )
}

export function NewDesignPage() {
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const openModal = useAuth((s) => s.openModal)
  const setActiveScreen = useAuth((s) => s.setActiveScreen)

  // Primary navigation view: 'templates' (gallery) or 'editor' (Mandalam template editor)
  const [currentView, setCurrentView] = useState<HubTab>('templates')

  // Geo selectors for templates
  const [selectedState, setSelectedState] = useState<string>('తెలంగాణ')
  const [selectedDistrict, setSelectedDistrict] = useState<string>('కుమురం భీమ్ ఆసిఫాబాద్')
  const [customDistricts, setCustomDistricts] = useState<Record<string, string[]>>({})

  // Template Preview Modal
  const [previewTemplate, setPreviewTemplate] = useState<MandalamTemplateItem | null>(null)
  const [previewPageIndex, setPreviewPageIndex] = useState<number>(0)

  // Editor state
  const [activeDoc, setActiveDoc] = useState<MandalamDoc>(() => {
    try {
      const stored = localStorage.getItem('tepaper2')
      if (stored) {
        const parsed = JSON.parse(stored)
        if (parsed.designs && parsed.designs.length > 0) {
          const doc = cleanD(parsed.designs[0], true)
          if (doc) return doc
        }
      }
    } catch {
      // Ignore
    }
    const tpls = tplsFor('కుమురం భీమ్ ఆసిఫాబాద్')
    return fromTpl(tpls[0]!)
  })

  // Selected article & editing toolbar state
  const [selectedArticleId, setSelectedArticleId] = useState<string | null>(null)
  const [activePalette, setActivePalette] = useState<'foreColor' | 'hiliteColor' | null>(null)
  const [alignIndex, setAlignIndex] = useState(0)
  const [showMenuDropdown, setShowMenuDropdown] = useState(false)
  const [activeArticleReader, setActiveArticleReader] = useState<MandalamArticle | null>(null)
  const [zoomScale, setZoomScale] = useState<number>(0.7)

  // History for Undo / Redo
  const [history, setHistory] = useState<string[]>([])
  const [historyIndex, setHistoryIndex] = useState<number>(-1)

  // Refs
  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Compute districts for current state
  const districtsList = useMemo(() => {
    const entry = ALL_INDIAN_STATES.find((s) => s[0] === selectedState)
    const defaults = entry ? entry[1].split(',') : ['కుమురం భీమ్ ఆసిఫాబాద్']
    const customs = customDistricts[selectedState] || []
    return [...defaults, ...customs]
  }, [selectedState, customDistricts])

  // Get templates for active district
  const templates = useMemo(() => {
    return tplsFor(selectedDistrict)
  }, [selectedDistrict])

  // =========================================================================
  // CLICKING "NEW DESIGN" OPENS OUR AI TOOL (WORKSPACE)
  // =========================================================================
  const handleOpenAiTool = () => {
    const doc = createDoc()
    useDocument.getState().load({
      doc,
      assets: {},
      versions: [],
      filePath: null
    })
    toast('Opening Newspaper AI Design Studio...')
    setActiveScreen('workspace')
  }

  // Handle State Change
  const handleStateChange = (stateName: string) => {
    setSelectedState(stateName)
    const entry = ALL_INDIAN_STATES.find((s) => s[0] === stateName)
    if (entry) {
      const list = entry[1].split(',')
      const def = list.includes('కుమురం భీమ్ ఆసిఫాబాద్')
        ? 'కుమురం భీమ్ ఆసిఫాబాద్'
        : list.includes('గుంటూరు')
        ? 'గుంటూరు'
        : list.includes('హైదరాబాద్')
        ? 'హైదరాబాద్'
        : list[0] || 'గుంటూరు'
      setSelectedDistrict(def)
    }
  }

  // Handle District Change
  const handleDistrictChange = (dist: string) => {
    if (dist === '__custom') {
      const custom = window.prompt('Enter District Name (జిల్లా పేరు):')
      if (custom && custom.trim()) {
        const trimmed = custom.trim()
        setCustomDistricts((prev) => ({
          ...prev,
          [selectedState]: [...(prev[selectedState] || []), trimmed]
        }))
        setSelectedDistrict(trimmed)
      }
      return
    }
    setSelectedDistrict(dist)
  }

  // Current page of activeDoc
  const currentPage = useMemo(() => {
    return activeDoc.pages.find((p) => p.id === activeDoc.cp) || activeDoc.pages[0] || mkpg('classic', 'Page 1', '#c0392b')
  }, [activeDoc])

  const selectedArticle = useMemo(() => {
    if (!selectedArticleId) return null
    return currentPage.arts.find((a) => a.id === selectedArticleId) || null
  }, [currentPage, selectedArticleId])

  // Dynamic zoom calculation for 'fit'
  useEffect(() => {
    if (currentView !== 'editor') return
    const wrap = wrapRef.current
    if (!wrap) return

    const updateZoom = () => {
      if (activeDoc.z === 'fit') {
        const s = SZ[activeDoc.size] || SZ.a3!
        const w = wrap.clientWidth || 1000
        const fitted = Math.max(0.3, Math.min(1.05, +((w - 48) / s.w).toFixed(2)))
        setZoomScale(fitted)
      } else if (typeof activeDoc.z === 'number') {
        setZoomScale(activeDoc.z)
      }
    }

    updateZoom()
    const ro = new ResizeObserver(updateZoom)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [currentView, activeDoc.z, activeDoc.size])

  // Native mousewheel handler for canvas wrapper to ensure silky smooth scrolling
  useEffect(() => {
    if (currentView !== 'editor') return
    const wrap = wrapRef.current
    if (!wrap) return

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > 0) {
        wrap.scrollTop += e.deltaY
      }
    }

    wrap.addEventListener('wheel', handleWheel, { passive: true })
    return () => wrap.removeEventListener('wheel', handleWheel)
  }, [currentView])

  // Save activeDoc to localStorage & push history
  const persistActiveDoc = useCallback((doc: MandalamDoc) => {
    setActiveDoc(doc)
    try {
      const stored = localStorage.getItem('tepaper2')
      const db = stored ? JSON.parse(stored) : { designs: [], view: 'grid' }
      const idx = (db.designs || []).findIndex((d: MandalamDoc) => d.id === doc.id)
      if (idx >= 0) db.designs[idx] = doc
      else db.designs = [doc, ...(db.designs || [])]
      localStorage.setItem('tepaper2', JSON.stringify(db))
    } catch {
      // Ignore
    }
  }, [])

  const pushHistory = useCallback((doc: MandalamDoc) => {
    const json = JSON.stringify(doc)
    setHistory((prev) => {
      const next = prev.slice(0, historyIndex + 1)
      next.push(json)
      if (next.length > 30) next.shift()
      return next
    })
    setHistoryIndex((prev) => Math.min(prev + 1, 29))
  }, [historyIndex])

  // Title fitting helper
  const fitTitle = (el: HTMLElement | null) => {
    if (!el) return
    const text = (el.innerText || '').trim()
    const base = 38
    const scale = text.length > 58 ? Math.max(0.68, Math.sqrt(58 / text.length)) : 1
    el.style.fontSize = `${base * scale}px`
    el.style.textAlign = 'center'
  }

  // Check Read More visibility on stage
  const checkReadMore = useCallback(() => {
    if (!stageRef.current) return
    const arts = stageRef.current.querySelectorAll('.art')
    arts.forEach((card) => {
      const titleEl = card.querySelector<HTMLElement>('[data-f="t"]')
      fitTitle(titleEl)
      const body = card.querySelector<HTMLElement>('.bd')
      const btn = card.querySelector<HTMLElement>('.read-more')
      if (!body || !btn) return
      const isOverflow = body.scrollHeight > body.clientHeight + 4 || body.scrollWidth > body.clientWidth + 4
      btn.style.display = isOverflow ? 'inline-block' : 'none'
    })
  }, [])

  // Commit field change to document
  const commitField = (articleId: string, field: 't' | 's' | 'by' | 'b', value: string) => {
    setActiveDoc((prev) => {
      const nextPages = prev.pages.map((p) => {
        if (p.id !== prev.cp) return p
        return {
          ...p,
          arts: p.arts.map((a) => {
            if (a.id !== articleId) return a
            return { ...a, [field]: value }
          })
        }
      })
      const nextDoc = { ...prev, pages: nextPages, t: Date.now() }
      persistActiveDoc(nextDoc)
      return nextDoc
    })
    setTimeout(checkReadMore, 40)
  }

  // Paste image handler
  const storePastedImage = (blob: Blob, articleId: string) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const scale = Math.min(1, 1600 / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(img.width * scale))
        canvas.height = Math.max(1, Math.round(img.height * scale))
        const ctx = canvas.getContext('2d')
        if (ctx) ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.88)

        setActiveDoc((prev) => {
          const nextPages = prev.pages.map((p) => {
            if (p.id !== prev.cp) return p
            return {
              ...p,
              arts: p.arts.map((a) => {
                if (a.id !== articleId) return a
                return { ...a, img: dataUrl }
              })
            }
          })
          const nextDoc = { ...prev, pages: nextPages, t: Date.now() }
          persistActiveDoc(nextDoc)
          pushHistory(nextDoc)
          return nextDoc
        })
        toast('Image added to news slot!')
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(blob)
  }

  // Handle stage events (input, paste, clicks, photo slots, read more)
  useEffect(() => {
    if (currentView !== 'editor') return
    const stage = stageRef.current
    if (!stage) return

    const handleInput = (e: Event) => {
      const target = e.target as HTMLElement
      const f = target.closest<HTMLElement>('[data-f]')
      if (!f) return
      const art = f.closest<HTMLElement>('.art')
      if (!art || !art.dataset.id) return
      const field = f.dataset.f as 't' | 's' | 'by' | 'b'
      if (field === 't') fitTitle(f)
      commitField(art.dataset.id, field, f.innerHTML)
    }

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      // Read More button click
      const readMoreBtn = target.closest<HTMLElement>('[data-readmore]')
      if (readMoreBtn && readMoreBtn.dataset.readmore) {
        e.preventDefault()
        e.stopPropagation()
        const artId = readMoreBtn.dataset.readmore
        const matched = activeDoc.pages.flatMap((p) => p.arts).find((a) => a.id === artId)
        if (matched) setActiveArticleReader(matched)
        return
      }

      // Photo slot click
      const photoSlot = target.closest<HTMLElement>('[data-photo-slot]')
      if (photoSlot && photoSlot.dataset.photoSlot) {
        e.preventDefault()
        setSelectedArticleId(photoSlot.dataset.photoSlot)
        fileInputRef.current?.click()
        return
      }

      // Select article
      const art = target.closest<HTMLElement>('.art')
      if (art && art.dataset.id) {
        setSelectedArticleId(art.dataset.id)
      } else {
        setSelectedArticleId(null)
      }
    }

    const handlePaste = (e: ClipboardEvent) => {
      const art = (e.target as HTMLElement)?.closest<HTMLElement>('.art')
      const items = Array.from(e.clipboardData?.items || [])
      const imgItem = items.find((x) => x.kind === 'file' && x.type.startsWith('image/'))
      if (imgItem && art && art.dataset.id) {
        e.preventDefault()
        e.stopPropagation()
        const file = imgItem.getAsFile()
        if (file) storePastedImage(file, art.dataset.id)
        return
      }
      if ((e.target as HTMLElement)?.isContentEditable) {
        e.preventDefault()
        const text = e.clipboardData?.getData('text/plain') || ''
        document.execCommand('insertText', false, text)
      }
    }

    stage.addEventListener('input', handleInput)
    stage.addEventListener('click', handleClick)
    window.addEventListener('paste', handlePaste)
    setTimeout(checkReadMore, 60)

    return () => {
      stage.removeEventListener('input', handleInput)
      stage.removeEventListener('click', handleClick)
      window.removeEventListener('paste', handlePaste)
    }
  }, [currentView, activeDoc, checkReadMore])

  // Open Template in Preview Modal
  const handleOpenPreview = (tmpl: MandalamTemplateItem) => {
    setPreviewTemplate(tmpl)
    setPreviewPageIndex(0)
  }

  // Use Template: load 6-page newspaper & open editor
  const handleUseTemplate = (tmpl: MandalamTemplateItem) => {
    const clean = fromTpl(tmpl)
    clean.lockLayout = true

    // Bridge to Canvas Doc store
    try {
      const canvasDoc = buildMultiPageTemplateDoc(tmpl)
      useDocument.getState().load({
        doc: canvasDoc,
        assets: {},
        versions: [],
        filePath: null
      })
    } catch {
      // Ignore
    }

    persistActiveDoc(clean)
    pushHistory(clean)
    setPreviewTemplate(null)
    setCurrentView('editor')
    toast(`Loaded 6-page "${tmpl.label}" layout with empty editable story slots!`)
  }

  // Undo / Redo
  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevJson = history[historyIndex - 1]
      if (prevJson) {
        const prevDoc = JSON.parse(prevJson)
        setActiveDoc(prevDoc)
        setHistoryIndex(historyIndex - 1)
        toast('Undo')
      }
    } else {
      toast('Nothing to undo')
    }
  }

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const nextJson = history[historyIndex + 1]
      if (nextJson) {
        const nextDoc = JSON.parse(nextJson)
        setActiveDoc(nextDoc)
        setHistoryIndex(historyIndex + 1)
        toast('Redo')
      }
    } else {
      toast('Nothing to redo')
    }
  }

  // Formatting actions
  const applyExec = (cmd: string, val?: string) => {
    document.execCommand(cmd, false, val)
    setTimeout(checkReadMore, 30)
  }

  // Align toggle
  const handleCycleAlign = () => {
    const nextIdx = (alignIndex + 1) % ALIGNMENTS.length
    setAlignIndex(nextIdx)
    applyExec(ALIGNMENTS[nextIdx]!)
  }

  // Scale font size k
  const handleScaleFont = (delta: number) => {
    if (!selectedArticle) return
    const nextK = Math.max(0.5, Math.min(2.5, +(selectedArticle.k + delta).toFixed(2)))
    setActiveDoc((prev) => {
      const nextPages = prev.pages.map((p) => {
        if (p.id !== prev.cp) return p
        return {
          ...p,
          arts: p.arts.map((a) => (a.id === selectedArticle.id ? { ...a, k: nextK } : a))
        }
      })
      const nextDoc = { ...prev, pages: nextPages, t: Date.now() }
      persistActiveDoc(nextDoc)
      return nextDoc
    })
    setTimeout(checkReadMore, 30)
  }

  // Image file upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file || !selectedArticleId) return
    storePastedImage(file, selectedArticleId)
    e.target.value = ''
  }

  // Bridge current template into the AI tool workspace
  const handleOpenCurrentInAiTool = () => {
    try {
      const canvasDoc = buildMultiPageTemplateDoc(templates[0]!)
      useDocument.getState().load({
        doc: canvasDoc,
        assets: {},
        versions: [],
        filePath: null
      })
    } catch {
      // Ignore
    }
    toast('Transferred to AI Newspaper Studio!')
    setActiveScreen('workspace')
  }

  return (
    <div className="dash-container">
      {/* ---------------- Top Navbar (Only shown on Templates view) ---------------- */}
      {currentView !== 'editor' && (
        <header className="dash-navbar">
          <div
            className="dash-brand-block"
            onClick={() => setCurrentView('templates')}
            title="Mandalam E-Paper Studio"
          >
            <div className="dash-brand-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2" />
                <path d="M18 14h-8" />
                <path d="M15 18h-5" />
                <path d="M10 6h8v4h-8V6Z" />
              </svg>
            </div>
            <div className="dash-brand-text">
              <span className="dash-brand-title">మండలం E-Paper Studio</span>
              <span className="dash-brand-tag">BROADSHEET & DISTRICT EDITIONS</span>
            </div>
          </div>

          {/* User Capsule */}
          <div className="dash-user-capsule">
            <div
              className="dash-user-profile-trigger"
              onClick={() => openModal('profile')}
              title="Profile & Settings"
            >
              <div className="dash-user-avatar-wrap">
                <div className="dash-user-avatar">{user?.initials || 'VB'}</div>
                <span className="dash-user-status-dot" />
              </div>
              <div className="dash-user-meta">
                <span className="dash-user-name">{user?.name || 'Vamshi B'}</span>
                <span className="dash-user-role-badge">{user?.role || 'Chief Editor'}</span>
              </div>
            </div>

            <button
              type="button"
              className="dash-profile-btn"
              onClick={() => openModal('profile')}
              title="Edit Profile"
            >
              Profile
            </button>

            <button
              type="button"
              className="dash-logout-btn"
              onClick={logout}
              title="Sign Out"
            >
              Log Out
            </button>
          </div>
        </header>
      )}

      {/* Hidden file input for images */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleImageUpload}
      />

      {/* =========================================================================
          VIEW 1: TEMPLATES GALLERY (SCREENSHOT 1)
          ========================================================================= */}
      {currentView === 'templates' && (
        <div id="v-tpl" className="view">
          {/* Top Pill Navigation Tabs: Clicking "New Design" opens the AI Tool directly! */}
          <div className="mtabs">
            <button
              type="button"
              className=""
              onClick={handleOpenAiTool}
              title="Click to open our AI Newspaper Design Tool"
              style={{ cursor: 'pointer' }}
            >
              📄 New Design
            </button>
            <button
              type="button"
              className="on"
              onClick={() => setCurrentView('templates')}
            >
              📁 Templates
            </button>
          </div>

          {/* Two Dropdowns matching Screenshot 1: State & District */}
          <div className="sel2">
            <select
              id="tst"
              value={selectedState}
              onChange={(e) => handleStateChange(e.target.value)}
              title="Select State (రాష్ట్రం)"
            >
              {ALL_INDIAN_STATES.map(([st]) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <select
              id="tdi"
              value={selectedDistrict}
              onChange={(e) => handleDistrictChange(e.target.value)}
              title="Select District (జిల్లా)"
            >
              {districtsList.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
              <option value="__custom">✏ Other District (enter name)…</option>
            </select>
          </div>

          {/* Hint text matching Screenshot 1 */}
          <p className="hint">
            Choose a layout preview. Your newspaper opens with empty editable story slots.
          </p>

          {/* Template Cards Grid matching Screenshot 1 */}
          <div className="tg">
            {templates.map((tmpl) => (
              <div
                key={tmpl.id}
                className="tc"
                onClick={() => handleOpenPreview(tmpl)}
                title={`Click to preview ${tmpl.label}`}
              >
                <div className="tn">
                  <SheetThumbnail doc={tmpl.d} page={tmpl.pages[0]!} />
                </div>
                <b>{tmpl.name}</b>
                <small>6 pages</small>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 2: MANDALAM BROADSHEET EDITOR (SCREENSHOT 3)
          ========================================================================= */}
      {currentView === 'editor' && (
        <div id="v-ed" className="view">
          {/* Top Bar with Prominent Back Button, AI Tool Switcher, and Profile Capsule */}
          <div id="hd">
            <div id="top">
              {/* Prominent Back to Templates Button */}
              <button
                type="button"
                className="btn-editor-back"
                onClick={() => setCurrentView('templates')}
                title="Templates గ్యాలరీకి తిరిగి వెళ్ళు (Back to Templates)"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="19" y1="12" x2="5" y2="12" />
                  <polyline points="12 19 5 12 12 5" />
                </svg>
                <span>← Back to Templates</span>
              </button>

              {/* Quick switch to AI Tool */}
              <button
                type="button"
                style={{
                  background: 'linear-gradient(135deg, #1e3a8a, #2563eb)',
                  color: '#ffffff',
                  fontWeight: 700,
                  fontSize: 13,
                  padding: '8px 14px',
                  borderRadius: 12,
                  border: 0,
                  boxShadow: '0 2px 8px rgba(37,99,235,0.25)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6
                }}
                onClick={handleOpenCurrentInAiTool}
                title="Open this newspaper in our AI Tool with AI Assistant"
              >
                <span>✨ Open in AI Tool</span>
              </button>

              <button
                type="button"
                id="home"
                onClick={() => setCurrentView('templates')}
                title="Templates Gallery Home"
              >
                🏠
              </button>

              <div
                id="etitle"
                onClick={() => {
                  const renamed = window.prompt('Newspaper Name మార్చు:', activeDoc.name)
                  if (renamed && renamed.trim()) {
                    const nextDoc = { ...activeDoc, name: renamed.trim(), t: Date.now() }
                    persistActiveDoc(nextDoc)
                    pushHistory(nextDoc)
                  }
                }}
                title="Click to rename newspaper"
              >
                {activeDoc.name}
              </div>

              <button
                type="button"
                id="un"
                onClick={handleUndo}
                title="Undo (Ctrl+Z)"
              >
                ↶
              </button>
              <button
                type="button"
                id="re"
                onClick={handleRedo}
                title="Redo (Ctrl+Y)"
              >
                ↷
              </button>

              <button
                type="button"
                id="sharePaper"
                onClick={async () => {
                  const url = window.location.href
                  try {
                    if (navigator.clipboard) {
                      await navigator.clipboard.writeText(url)
                      toast('Newspaper reading link copied to clipboard!')
                    }
                  } catch {
                    toast('Share link ready!')
                  }
                }}
                title="Publish and share"
              >
                ↗ Share
              </button>

              <button
                type="button"
                id="mn"
                onClick={() => setShowMenuDropdown((prev) => !prev)}
                title="Menu options"
              >
                ⋮
              </button>

              {/* User Profile Capsule on Editor Top Right */}
              <div className="dash-user-capsule" style={{ marginLeft: 'auto' }}>
                <div
                  className="dash-user-profile-trigger"
                  onClick={() => openModal('profile')}
                  title="Profile & Settings"
                >
                  <div className="dash-user-avatar-wrap">
                    <div className="dash-user-avatar">{user?.initials || 'VB'}</div>
                    <span className="dash-user-status-dot" />
                  </div>
                  <div className="dash-user-meta">
                    <span className="dash-user-name">{user?.name || 'Vamshi B'}</span>
                    <span className="dash-user-role-badge">{user?.role || 'Chief Editor'}</span>
                  </div>
                </div>

                <button
                  type="button"
                  className="dash-profile-btn"
                  onClick={() => openModal('profile')}
                  title="Edit Profile"
                >
                  Profile
                </button>

                <button
                  type="button"
                  className="dash-logout-btn"
                  onClick={logout}
                  title="Sign Out"
                >
                  Log Out
                </button>
              </div>

              {/* Menu Dropdown */}
              {showMenuDropdown && (
                <div
                  style={{
                    position: 'absolute',
                    top: 52,
                    right: 180,
                    background: '#ffffff',
                    border: '1px solid #dce3ee',
                    borderRadius: 14,
                    boxShadow: '0 8px 30px rgba(0,0,0,0.15)',
                    padding: 8,
                    zIndex: 60,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    minWidth: 230
                  }}
                >
                  <button
                    type="button"
                    style={{ textAlign: 'left', padding: '10px 14px', borderRadius: 8, border: 0, background: 'none', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => {
                      setShowMenuDropdown(false)
                      window.print()
                    }}
                  >
                    🖨 Export Current Page as PDF
                  </button>
                  <button
                    type="button"
                    style={{ textAlign: 'left', padding: '10px 14px', borderRadius: 8, border: 0, background: 'none', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => {
                      setShowMenuDropdown(false)
                      window.print()
                    }}
                  >
                    🖨 Export All 6 Pages as PDF
                  </button>
                  <button
                    type="button"
                    style={{ textAlign: 'left', padding: '10px 14px', borderRadius: 8, border: 0, background: 'none', cursor: 'pointer', fontWeight: 600, color: '#2563eb' }}
                    onClick={() => {
                      setShowMenuDropdown(false)
                      handleOpenCurrentInAiTool()
                    }}
                  >
                    🚀 Open in AI Newspaper Studio
                  </button>
                  <button
                    type="button"
                    style={{ textAlign: 'left', padding: '10px 14px', borderRadius: 8, border: 0, background: 'none', cursor: 'pointer', fontWeight: 600 }}
                    onClick={() => {
                      setShowMenuDropdown(false)
                      setCurrentView('templates')
                    }}
                  >
                    🏠 Templates గ్యాలరీకి వెళ్ళు
                  </button>
                </div>
              )}
            </div>

            {/* Toolbars matching Screenshot 3 */}
            <div id="tk">
              {/* Text formatting bar */}
              <div className="tr" id="fbar">
                <span className="lb">Text</span>
                <button type="button" onClick={() => applyExec('bold')}>
                  <b>B</b>
                </button>
                <button type="button" onClick={() => applyExec('italic')}>
                  <i>I</i>
                </button>
                <button type="button" onClick={() => applyExec('underline')}>
                  <u>U</u>
                </button>
                <button type="button" onClick={() => applyExec('strikeThrough')}>
                  <s>S</s>
                </button>

                <button
                  type="button"
                  style={{ color: '#c0392b' }}
                  onClick={() => setActivePalette(activePalette === 'foreColor' ? null : 'foreColor')}
                >
                  <b>A</b>
                </button>
                <button
                  type="button"
                  style={{ background: '#fff3a0', color: '#000' }}
                  onClick={() => setActivePalette(activePalette === 'hiliteColor' ? null : 'hiliteColor')}
                >
                  🖍
                </button>

                <button type="button" id="fal" onClick={handleCycleAlign}>
                  {ALIGN_ICONS[alignIndex]}
                </button>
                <button type="button" id="fm" onClick={() => handleScaleFont(-0.1)}>
                  A−
                </button>
                <button type="button" id="fp" onClick={() => handleScaleFont(0.1)}>
                  A＋
                </button>
              </div>

              {/* Color palette */}
              {activePalette && (
                <div className="tr" id="pal">
                  {TEXT_COLORS.map((col) => (
                    <i
                      key={col}
                      style={{ background: col }}
                      onClick={() => {
                        applyExec(activePalette, col)
                        setActivePalette(null)
                      }}
                    />
                  ))}
                </div>
              )}

              {/* Story bar */}
              <div className={`tr ${selectedArticle ? '' : 'off'}`} id="abar">
                <span className="lb">Story</span>
                <select
                  value={selectedArticle?.w || 1}
                  disabled={!selectedArticle || activeDoc.lockLayout}
                  onChange={(e) => {
                    const nextW = +e.target.value
                    if (!selectedArticle) return
                    setActiveDoc((prev) => {
                      const nextPages = prev.pages.map((p) => {
                        if (p.id !== prev.cp) return p
                        return {
                          ...p,
                          arts: p.arts.map((a) => (a.id === selectedArticle.id ? { ...a, w: nextW } : a))
                        }
                      })
                      const nextDoc = { ...prev, pages: nextPages, t: Date.now() }
                      persistActiveDoc(nextDoc)
                      return nextDoc
                    })
                  }}
                >
                  {Array.from({ length: 6 }, (_, idx) => (
                    <option key={idx + 1} value={idx + 1}>
                      ↔ {idx + 1}/6
                    </option>
                  ))}
                </select>

                <select
                  value={selectedArticle?.v || 'n'}
                  disabled={!selectedArticle || activeDoc.lockLayout}
                  onChange={(e) => {
                    const nextV = e.target.value as MandalamArticle['v']
                    if (!selectedArticle) return
                    setActiveDoc((prev) => {
                      const nextPages = prev.pages.map((p) => {
                        if (p.id !== prev.cp) return p
                        return {
                          ...p,
                          arts: p.arts.map((a) => (a.id === selectedArticle.id ? { ...a, v: nextV } : a))
                        }
                      })
                      const nextDoc = { ...prev, pages: nextPages, t: Date.now() }
                      persistActiveDoc(nextDoc)
                      return nextDoc
                    })
                  }}
                >
                  <option value="n">Standard</option>
                  <option value="l">Lead</option>
                  <option value="b">Box</option>
                  <option value="d">Color Block</option>
                  <option value="q">Quote</option>
                </select>

                <button
                  type="button"
                  id="ai"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload news photo"
                >
                  📷 Add Image
                </button>

                {selectedArticle?.img && (
                  <button
                    type="button"
                    id="ar"
                    onClick={() => {
                      if (!selectedArticle) return
                      setActiveDoc((prev) => {
                        const nextPages = prev.pages.map((p) => {
                          if (p.id !== prev.cp) return p
                          return {
                            ...p,
                            arts: p.arts.map((a) => (a.id === selectedArticle.id ? { ...a, img: '' } : a))
                          }
                        })
                        const nextDoc = { ...prev, pages: nextPages, t: Date.now() }
                        persistActiveDoc(nextDoc)
                        return nextDoc
                      })
                    }}
                  >
                    🚫 Remove Image
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* 6-Page Switcher Strip matching Screenshot 3 */}
          <div id="sbar">
            <div id="strip">
              {activeDoc.pages.map((pg, idx) => (
                <div
                  key={pg.id}
                  className={`pt ${pg.id === activeDoc.cp ? 'on' : ''}`}
                  onClick={() => {
                    const nextDoc = { ...activeDoc, cp: pg.id }
                    setActiveDoc(nextDoc)
                    setSelectedArticleId(null)
                  }}
                >
                  <div className="tn" style={{ width: 72, height: 110, overflow: 'hidden' }}>
                    <SheetThumbnail doc={activeDoc} page={pg} />
                  </div>
                  <span>{idx + 1}. {pg.name}</span>
                </div>
              ))}
              {!activeDoc.lockLayout && (
                <button
                  type="button"
                  className="pt add"
                  onClick={() => {
                    const newPage = mkpg('classic', `Page ${activeDoc.pages.length + 1}`, '#c0392b')
                    const nextDoc = {
                      ...activeDoc,
                      pages: [...activeDoc.pages, newPage],
                      cp: newPage.id,
                      t: Date.now()
                    }
                    persistActiveDoc(nextDoc)
                    pushHistory(nextDoc)
                  }}
                  title="Add new page"
                >
                  ＋
                </button>
              )}
            </div>

            <div id="zc">
              <button
                type="button"
                id="zp"
                onClick={() => {
                  const z = typeof activeDoc.z === 'number' ? activeDoc.z : zoomScale
                  setActiveDoc((prev) => ({ ...prev, z: Math.min(1.5, +(z + 0.1).toFixed(2)) }))
                }}
              >
                ＋
              </button>
              <button
                type="button"
                id="zf"
                onClick={() => setActiveDoc((prev) => ({ ...prev, z: 'fit' }))}
              >
                Fit
              </button>
              <button
                type="button"
                id="zm"
                onClick={() => {
                  const z = typeof activeDoc.z === 'number' ? activeDoc.z : zoomScale
                  setActiveDoc((prev) => ({ ...prev, z: Math.max(0.25, +(z - 0.1).toFixed(2)) }))
                }}
              >
                −
              </button>
            </div>
          </div>

          {/* Canvas Wrapper (#wrap > #stage) — Silky smooth vertical scrolling down to the bottom */}
          <div id="wrap" ref={wrapRef}>
            <div
              id="stage"
              ref={stageRef}
              dangerouslySetInnerHTML={{
                __html: pageHTML(
                  activeDoc,
                  currentPage,
                  false,
                  zoomScale
                )
              }}
            />
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 1: TEMPLATE PREVIEW MODAL (#pv - SCREENSHOT 2)
          ========================================================================= */}
      {previewTemplate && (
        <div id="pv">
          <div className="bar">
            <button
              type="button"
              id="pvb"
              onClick={() => setPreviewTemplate(null)}
              title="Close Preview"
            >
              ←
            </button>
            <b id="pvh">{previewTemplate.label}</b>
          </div>

          <div className="pvw">
            <div id="pvm">
              <SheetThumbnail
                doc={previewTemplate.d}
                page={previewTemplate.pages[previewPageIndex]!}
                targetWidth={560}
              />
            </div>
          </div>

          {/* 6-page thumbnails strip matching Screenshot 2 */}
          <div id="pvs">
            {previewTemplate.pages.map((pg, i) => (
              <div
                key={pg.id}
                className={`pt ${previewPageIndex === i ? 'on' : ''}`}
                onClick={() => setPreviewPageIndex(i)}
              >
                <div className="tn" style={{ width: 72, height: 110, overflow: 'hidden' }}>
                  <SheetThumbnail doc={previewTemplate.d} page={pg} />
                </div>
                <span>{i + 1}. {pg.name}</span>
              </div>
            ))}
          </div>

          {/* Sticky Bottom Bar with Blue Button matching Screenshot 2 */}
          <div className="pvb">
            <button
              type="button"
              id="use"
              onClick={() => handleUseTemplate(previewTemplate)}
            >
              ✓ Use This Template
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: FULL-STORY ARTICLE READER MODAL (REQUEST 8 - RULE 6)
          ========================================================================= */}
      {activeArticleReader && (
        <div className="article-modal">
          <div
            className="article-backdrop"
            onClick={() => setActiveArticleReader(null)}
          />
          <article className="article-reader">
            <div className="reader-top">
              <span className="reader-kicker">FULL STORY</span>
              <button
                type="button"
                id="readerClose"
                onClick={() => setActiveArticleReader(null)}
              >
                ✕
              </button>
            </div>

            {activeArticleReader.img && (
              <div className="reader-image-wrap">
                <img src={isrc(activeArticleReader.img)} alt="News visual" />
              </div>
            )}

            <div className="reader-content">
              <div className="reader-section">NEWS</div>
              <h1>{activeArticleReader.t || 'వార్తా శీర్షిక'}</h1>
              <h2>{activeArticleReader.s || ''}</h2>
              <div className="reader-meta">
                <span>{activeArticleReader.by || `${activeDoc.name} ప్రతినిధి`}</span>
                <span>{activeDoc.name} · {activeDoc.date}</span>
              </div>
              <div
                className="reader-body"
                dangerouslySetInnerHTML={{ __html: esc(activeArticleReader.b) || '<p>పూర్తి వివరాలు అందుబాటులో లేవు.</p>' }}
              />
            </div>
          </article>
        </div>
      )}
    </div>
  )
}

export const DashboardPage = NewDesignPage
