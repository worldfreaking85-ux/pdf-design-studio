import { useState, useMemo, useRef } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '@/auth/ts/authStore'
import { useDocument } from '@/store/documentStore'
import { createDoc, defaultSetup, newPage, newLayer } from '@/editor/model/defaults'
import { uid } from '@/lib/ids'
import type { Doc, TextBlock, ShapeBlock } from '@/editor/model/types'
import { NEWSPAPER_TEMPLATES, type NewspaperTemplate } from './templatesData'
import { toast } from '@/store/uiStore'
import './DashboardPage.css'

export type ViewFormat = 'grid' | 'cube3d' | 'list'

export function DashboardPage() {
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const openModal = useAuth((s) => s.openModal)
  const setActiveScreen = useAuth((s) => s.setActiveScreen)

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [viewFormat, setViewFormat] = useState<ViewFormat>('grid')
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)
  const templatesSectionRef = useRef<HTMLDivElement>(null)

  // Filter templates
  const filteredTemplates = useMemo(() => {
    return NEWSPAPER_TEMPLATES.filter((tmpl) => {
      const matchCat = selectedCategory === 'all' || tmpl.category === selectedCategory
      const query = searchQuery.trim().toLowerCase()
      if (!query) return matchCat
      const matchText =
        tmpl.title.toLowerCase().includes(query) ||
        tmpl.subtitle.toLowerCase().includes(query) ||
        tmpl.headline.toLowerCase().includes(query) ||
        (tmpl.districtName && tmpl.districtName.toLowerCase().includes(query)) ||
        (tmpl.tagline && tmpl.tagline.toLowerCase().includes(query))
      return matchCat && matchText
    })
  }, [searchQuery, selectedCategory])

  // Handle creating a clean new design
  const handleCreateNewDesign = () => {
    const doc = createDoc()
    useDocument.getState().load({
      doc,
      assets: {},
      versions: [],
      filePath: null
    })
    toast('New blank broadsheet created!')
    setActiveScreen('workspace')
  }

  // Handle loading a pre-configured template into the editor
  const handleOpenTemplate = (tmpl: NewspaperTemplate) => {
    const setup = defaultSetup()
    setup.columns = tmpl.columns

    const p = newPage()
    const layer = newLayer('Template Layer')

    // 1. Header/Masthead Block
    const mastheadBlock: TextBlock = {
      id: uid('b'),
      type: 'text',
      role: 'headline',
      layerId: layer.id,
      x: 38,
      y: 40,
      w: setup.width - 76,
      h: 80,
      rotation: 0,
      opacity: 1,
      locked: false,
      groupId: null,
      autoHeight: true,
      text: tmpl.title.toUpperCase(),
      style: {
        fontFamily: 'Ramabhadra, "Noto Serif Telugu", serif',
        fontSize: 48,
        bold: true,
        italic: false,
        underline: false,
        strike: false,
        color: tmpl.accentColor,
        highlight: null,
        fill: tmpl.headerBg || '#f8fafc',
        align: 'center',
        valign: 'middle',
        lineHeight: 1.15,
        letterSpacing: 2,
        wordSpacing: 0,
        paragraphSpacing: 0,
        indent: 0,
        dropCap: false,
        columns: 1,
        columnGap: 16,
        padding: 8
      }
    }

    // 2. Dateline Subtitle Strip
    const datelineBlock: TextBlock = {
      id: uid('b'),
      type: 'text',
      role: 'subtitle',
      layerId: layer.id,
      x: 38,
      y: 124,
      w: setup.width - 76,
      h: 26,
      rotation: 0,
      opacity: 1,
      locked: false,
      groupId: null,
      autoHeight: true,
      text: `${tmpl.subtitle.toUpperCase()} • ${tmpl.date} • ₹5.00`,
      style: {
        fontFamily: '"Noto Sans Telugu", sans-serif',
        fontSize: 11,
        bold: true,
        italic: false,
        underline: false,
        strike: false,
        color: '#475467',
        highlight: null,
        fill: null,
        align: 'center',
        valign: 'middle',
        lineHeight: 1.2,
        letterSpacing: 1,
        wordSpacing: 0,
        paragraphSpacing: 0,
        indent: 0,
        dropCap: false,
        columns: 1,
        columnGap: 16,
        padding: 2
      }
    }

    // 3. Lead Headline
    const headlineBlock: TextBlock = {
      id: uid('b'),
      type: 'text',
      role: 'headline',
      layerId: layer.id,
      x: 38,
      y: 158,
      w: setup.width - 76,
      h: 90,
      rotation: 0,
      opacity: 1,
      locked: false,
      groupId: null,
      autoHeight: true,
      text: tmpl.headline,
      style: {
        fontFamily: '"Noto Serif Telugu", "Playfair Display", serif',
        fontSize: 34,
        bold: true,
        italic: false,
        underline: false,
        strike: false,
        color: '#0f172a',
        highlight: null,
        fill: null,
        align: 'left',
        valign: 'top',
        lineHeight: 1.2,
        letterSpacing: 0,
        wordSpacing: 0,
        paragraphSpacing: 0,
        indent: 0,
        dropCap: false,
        columns: 1,
        columnGap: 16,
        padding: 4
      }
    }

    // 4. Photo Placeholder or Lead Shape
    const photoBlock: ShapeBlock = {
      id: uid('b'),
      type: 'shape',
      shape: tmpl.photoMask === 'circle' ? 'ellipse' : 'rect',
      layerId: layer.id,
      x: 38,
      y: 256,
      w: Math.round((setup.width - 76) * 0.45),
      h: 220,
      rotation: 0,
      opacity: 0.95,
      locked: false,
      groupId: null,
      stroke: tmpl.accentColor,
      strokeWidth: 2,
      fill: tmpl.headerBg || '#f1f5f9',
      radius: 4,
      sides: 4
    }

    // 5. Lead Story Body Paragraphs
    const bodyBlock: TextBlock = {
      id: uid('b'),
      type: 'text',
      role: 'body',
      layerId: layer.id,
      x: 38 + Math.round((setup.width - 76) * 0.45) + 16,
      y: 256,
      w: Math.round((setup.width - 76) * 0.55) - 16,
      h: 220,
      rotation: 0,
      opacity: 1,
      locked: false,
      groupId: null,
      autoHeight: true,
      text: `${tmpl.districtName || 'STATE'}: ${tmpl.excerpt}\n\nOur syllable-aware Telugu soft break algorithms ensure harmonious newspaper column balancing without awkward whitespace gaps between words. Editors can adjust styles, add cutouts, and export press-ready PDF files instantly.`,
      style: {
        fontFamily: '"Noto Serif Telugu", Georgia, serif',
        fontSize: 13,
        bold: false,
        italic: false,
        underline: false,
        strike: false,
        color: '#1e293b',
        highlight: null,
        fill: null,
        align: 'justify',
        valign: 'top',
        lineHeight: 1.6,
        letterSpacing: 0,
        wordSpacing: 0,
        paragraphSpacing: 8,
        indent: 14,
        dropCap: true,
        columns: 2,
        columnGap: 14,
        padding: 4
      }
    }

    p.blocks = [mastheadBlock, datelineBlock, headlineBlock, photoBlock, bodyBlock]

    const doc: Doc = {
      setup,
      pages: [p],
      layers: [layer],
      news: [],
      newsSeq: 0,
      designedNews: []
    }

    useDocument.getState().load({
      doc,
      assets: {},
      versions: [],
      filePath: null
    })

    toast(`Loaded "${tmpl.title}" template into editor!`)
    setActiveScreen('workspace')
  }

  // Cycle view format when cube button is clicked
  const handleToggleCubeFormat = () => {
    if (viewFormat === 'grid') setViewFormat('cube3d')
    else if (viewFormat === 'cube3d') setViewFormat('list')
    else setViewFormat('grid')
  }

  return (
    <div className="dash-container">
      {/* ---------------- Top App Header Bar ---------------- */}
      <header className="dash-navbar">
        <div className="dash-brand-block" onClick={() => setActiveScreen('dashboard')}>
          <div className="dash-brand-icon">
            <Icon name="newspaper" size={20} />
          </div>
          <div className="dash-brand-text">
            <span className="dash-brand-title">NewsDesk AI</span>
            <span className="dash-brand-tag">Studio Hub</span>
          </div>
        </div>

        {/* User Profile Capsule with Interactive Trigger */}
        <div className="dash-user-capsule">
          <div
            className="dash-user-profile-trigger"
            onClick={() => openModal('profile')}
            title="Click to view and edit your profile"
          >
            <div className="dash-user-avatar">{user?.initials || 'ED'}</div>
            <div className="dash-user-meta">
              <span className="dash-user-name">{user?.name || 'Chief Editor'}</span>
              <span className="dash-user-pub">{user?.publication || 'ది న్యూస్‌డెస్క్'}</span>
            </div>
          </div>
          <button
            type="button"
            className="dash-profile-btn"
            onClick={() => openModal('profile')}
            title="Edit Profile Details"
          >
            <Icon name="user" size={13} />
            <span>Profile</span>
          </button>
          <button
            type="button"
            className="dash-logout-btn"
            onClick={logout}
            title="Log out and return to landing page"
          >
            Log Out
          </button>
        </div>
      </header>

      {/* ---------------- Main Content Stage ---------------- */}
      <main className="dash-stage">
        {/* Row 1: Search Designs Input Bar */}
        <div className="dash-search-wrapper">
          <div className="dash-search-bar">
            <div className="dash-search-left">
              <span className="dash-search-icon">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                </svg>
              </span>
              <input
                type="text"
                className="dash-search-input"
                placeholder="Search Designs"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="dash-search-right" title="Filter by folder or project">
              <span className="dash-folder-badge">📁</span>
            </div>
          </div>
        </div>

        {/* Row 2: Action Buttons (new design & Select Template) */}
        <div className="dash-action-capsules-row">
          <button
            type="button"
            className="dash-action-pill dash-pill-new-design"
            onClick={handleCreateNewDesign}
            title="Create a fresh blank newspaper canvas"
          >
            <span className="dash-pill-icon">📄</span>
            <span className="dash-pill-text">new design</span>
          </button>

          <button
            type="button"
            className="dash-action-pill dash-pill-select-template"
            onClick={() => {
              setSelectedCategory('all')
              templatesSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
            }}
            title="Browse all broadsheet and tabloid templates"
          >
            <span className="dash-pill-icon">📁</span>
            <span className="dash-pill-text">Select Template</span>
          </button>
        </div>

        {/* Row 3: Section Heading & View Switchers */}
        <div className="dash-section-bar" ref={templatesSectionRef}>
          <div className="dash-section-left">
            <h2 className="dash-section-heading">Recently Opened ↓</h2>
            <span className="dash-template-count">({filteredTemplates.length} Templates)</span>
          </div>

          <div className="dash-section-right">
            {/* Category Filter Pills */}
            <div className="dash-category-pills">
              <button
                type="button"
                className={`dash-cat-btn ${selectedCategory === 'all' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('all')}
              >
                All (30)
              </button>
              <button
                type="button"
                className={`dash-cat-btn ${selectedCategory === 'broadsheet' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('broadsheet')}
              >
                Broadsheets (8)
              </button>
              <button
                type="button"
                className={`dash-cat-btn ${selectedCategory === 'district' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('district')}
              >
                District Specials (6)
              </button>
              <button
                type="button"
                className={`dash-cat-btn ${selectedCategory === 'tabloid' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('tabloid')}
              >
                Tabloids (5)
              </button>
              <button
                type="button"
                className={`dash-cat-btn ${selectedCategory === 'sports' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('sports')}
              >
                Sports (5)
              </button>
              <button
                type="button"
                className={`dash-cat-btn ${selectedCategory === 'special' ? 'active' : ''}`}
                onClick={() => setSelectedCategory('special')}
              >
                Specials (6)
              </button>
            </div>

            {/* View Mode Toggle Button Group */}
            <div className="dash-view-toggle-group">
              <button
                type="button"
                className={`dash-view-btn ${viewFormat === 'list' ? 'active' : ''}`}
                onClick={() => setViewFormat('list')}
                title="Switch to List Format"
              >
                ☰
              </button>
              <button
                type="button"
                className={`dash-view-btn ${viewFormat === 'grid' || viewFormat === 'cube3d' ? 'active' : ''}`}
                onClick={handleToggleCubeFormat}
                title={`Format: ${viewFormat.toUpperCase()} (Click to toggle Grid / 3D Cube / List)`}
              >
                {viewFormat === 'cube3d' ? '⊞ 3D' : '▦'}
              </button>
            </div>
          </div>
        </div>

        {/* ---------------- Row 4: Template Cards / List Display ---------------- */}
        {filteredTemplates.length === 0 ? (
          <div className="dash-empty-state">
            <span className="dash-empty-icon">📰</span>
            <h3>No matching templates found</h3>
            <p>Try searching with another keyword or select "All" categories.</p>
            <button type="button" className="dash-reset-btn" onClick={() => { setSearchQuery(''); setSelectedCategory('all') }}>
              Reset Filters
            </button>
          </div>
        ) : viewFormat === 'list' ? (
          /* ================= LIST FORMAT ================= */
          <div className="dash-list-view">
            <div className="dash-list-header">
              <span>EDITION & PUBLICATION</span>
              <span>FORMAT</span>
              <span>COLUMNS</span>
              <span>DISTRICT</span>
              <span>STATUS</span>
              <span>ACTION</span>
            </div>
            {filteredTemplates.map((tmpl) => (
              <div
                key={tmpl.id}
                className="dash-list-row"
                onClick={() => handleOpenTemplate(tmpl)}
              >
                <div className="dash-list-title-cell">
                  <span className="dash-row-icon">📰</span>
                  <div>
                    <div className="dash-row-title">{tmpl.title}</div>
                    <div className="dash-row-sub">{tmpl.subtitle}</div>
                  </div>
                </div>
                <div className="dash-list-badge-cell">
                  <span className="dash-badge-pill">{tmpl.format}</span>
                </div>
                <div>{tmpl.columns} Columns</div>
                <div>{tmpl.districtName || 'National'}</div>
                <div>
                  <span className="dash-status-dot" /> {tmpl.badge || 'Ready'}
                </div>
                <div>
                  <button type="button" className="dash-open-btn">
                    Open Design →
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* ================= GRID & 3D CUBE FORMATS ================= */
          <div className={`dash-cards-grid ${viewFormat === 'cube3d' ? 'cube3d-mode' : ''}`}>
            {filteredTemplates.map((tmpl) => (
              <div
                key={tmpl.id}
                  className="dash-template-card"
                  onClick={() => handleOpenTemplate(tmpl)}
                  title={`Open "${tmpl.title}" in Broadsheet Editor`}
                >
                  {/* Card Header: Mini icon, Title, Subtitle, 3-dots */}
                  <div className="dash-card-header">
                    <div className="dash-card-title-group">
                      <div className="dash-card-mini-icon">
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
                          <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
                        </svg>
                      </div>
                      <div className="dash-card-names">
                        <div className="dash-card-main-title">{tmpl.title}</div>
                        <div className="dash-card-sub-title">{tmpl.subtitle}</div>
                      </div>
                    </div>

                    <div className="dash-card-menu-btn" onClick={(e) => { e.stopPropagation(); setActiveMenuId(activeMenuId === tmpl.id ? null : tmpl.id) }}>
                      ⋮
                    </div>
                  </div>

                  {/* Broadsheet Miniature Preview Thumbnail */}
                  <div className="dash-card-preview-thumb">
                    {/* Masthead Header line */}
                    <div
                      className="dash-thumb-masthead"
                      style={{ color: tmpl.accentColor, background: tmpl.headerBg || '#fafafa' }}
                    >
                      <span className="dash-thumb-masthead-text">
                        {tmpl.districtName || tmpl.title}
                      </span>
                      <span className="dash-thumb-date">{tmpl.date.split('·')[0] || 'DAILY'}</span>
                    </div>

                    {/* Miniature Photo Placeholder Box */}
                    <div
                      className={`dash-thumb-photo-box mask-${tmpl.photoMask || 'rect'}`}
                      style={{ borderColor: tmpl.accentColor }}
                    >
                      <span className="dash-thumb-sun" />
                    </div>

                    {/* Miniature Headline */}
                    <div className="dash-thumb-headline">{tmpl.headline}</div>

                    {/* Miniature Newspaper Columns */}
                    <div className="dash-thumb-columns">
                      <div className="dash-thumb-col">
                        <div className="dash-line-full" />
                        <div className="dash-line-full" />
                        <div className="dash-line-mid" />
                        <div className="dash-line-full" />
                      </div>
                      <div className="dash-thumb-col">
                        {/* Callout box like in screenshot 1 */}
                        <div
                          className="dash-thumb-callout"
                          style={{ borderColor: tmpl.accentColor }}
                        >
                          <div className="dash-line-mid" />
                          <div className="dash-line-full" />
                        </div>
                        <div className="dash-line-full" />
                        <div className="dash-line-short" />
                      </div>
                    </div>

                    {/* Hover Overlay with Action Button */}
                    <div className="dash-card-hover-overlay">
                      <button type="button" className="dash-card-launch-btn">
                        <span>Edit Design</span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <line x1="5" y1="12" x2="19" y2="12" />
                          <polyline points="12 5 19 12 12 19" />
                        </svg>
                      </button>
                    </div>
                  </div>

                  {/* Card Bottom Pill Tag */}
                  <div className="dash-card-footer">
                    <span className="dash-card-format-tag">{tmpl.format} • {tmpl.columns} Col</span>
                    <span className="dash-card-date-tag">{tmpl.date}</span>
                  </div>
                </div>
              )
            )}
          </div>
        )}
      </main>

      {/* ---------------- Floating Action Button (FAB) + ---------------- */}
      <button
        type="button"
        className="dash-fab-btn"
        onClick={handleCreateNewDesign}
        title="Create New Newspaper Design (+)"
      >
        <span className="dash-fab-plus">+</span>
      </button>
    </div>
  )
}
