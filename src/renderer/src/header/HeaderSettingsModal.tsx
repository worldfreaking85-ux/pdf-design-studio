import { useState, useEffect, useRef, type ChangeEvent } from 'react'
import './headerSettingsModal.css'
import { useHeaderStore } from './headerStore'
import { formatTeluguDate } from './teluguDate'
import { useDocument } from '@/store/documentStore'
import { createMastheadBlocks, createFolioBlocks, HEADER_LOGO_ASSET_ID } from './createHeaderBlocks'

const PRESET_COLORS = [
  { label: 'Eenadu Red', value: '#d32f2f' },
  { label: 'Sakshi Blue', value: '#0284c7' },
  { label: 'Classic Black', value: '#111111' },
  { label: 'Maroon', value: '#881337' },
  { label: 'Royal Orange', value: '#ea580c' }
]

export function HeaderSettingsModal() {
  const { config, isModalOpen, closeModal, updateConfig } = useHeaderStore()
  const [form, setForm] = useState(config)
  const logoInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isModalOpen) {
      setForm(config)
    }
  }, [isModalOpen, config])

  if (!isModalOpen) return null

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxW = 600
        const scale = Math.min(1, maxW / Math.max(1, img.width))
        const w = Math.max(1, Math.round(img.width * scale))
        const h = Math.max(1, Math.round(img.height * scale))
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0, w, h)
          const dataUrl = canvas.toDataURL('image/png')
          setForm((prev) => ({
            ...prev,
            logoDataUrl: dataUrl,
            logoWidth: w,
            logoHeight: h,
            logoPosition: prev.logoPosition || 'left'
          }))
        }
      }
      img.src = reader.result as string
    }
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    updateConfig(form)

    // Register or remove header logo asset in document store
    if (form.logoDataUrl) {
      useDocument.setState((s) => ({
        assets: {
          ...s.assets,
          [HEADER_LOGO_ASSET_ID]: {
            url: form.logoDataUrl!,
            w: form.logoWidth || 240,
            h: form.logoHeight || 80
          }
        }
      }))
    }

    // Immediately update on-canvas header blocks on existing pages
    const doc = useDocument.getState().doc
    const activeLayerId = doc.layers[0]?.id ?? 'l1'
    const totalPages = doc.pages.length

    useDocument.getState().commit((currentDoc) => {
      const updatedPages = currentDoc.pages.map((page, index) => {
        const pageN = index + 1
        const nonHeaderBlocks = page.blocks.filter(
          (b) => b.story?.newsId !== '__masthead__' && !b.story?.newsId?.startsWith('__folio_')
        )

        if (!form.enabled) {
          return { ...page, blocks: nonHeaderBlocks }
        }

        if (pageN === 1) {
          const mastheadBlocks = createMastheadBlocks(currentDoc.setup, form, activeLayerId, totalPages)
          return { ...page, blocks: [...mastheadBlocks, ...nonHeaderBlocks] }
        } else {
          const folioBlocks = createFolioBlocks(currentDoc.setup, form, pageN, totalPages, '', activeLayerId)
          return { ...page, blocks: [...folioBlocks, ...nonHeaderBlocks] }
        }
      })

      return { ...currentDoc, pages: updatedPages }
    })

    closeModal()
  }

  return (
    <div className="header-modal-backdrop" onClick={closeModal}>
      <div className="header-modal" onClick={(e) => e.stopPropagation()}>
        <div className="header-modal-head">
          <h2>📰 Newspaper Header Settings</h2>
          <button className="header-modal-close" onClick={closeModal} title="Close">
            ✕
          </button>
        </div>

        <div className="header-modal-body">
          {/* 0. Newspaper Head Logo Upload */}
          <div className="header-field">
            <label>
              <span>Newspaper Head Logo</span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>PNG / JPG / SVG</span>
            </label>
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              style={{ display: 'none' }}
              onChange={handleLogoUpload}
            />
            <div className="header-logo-row">
              {form.logoDataUrl ? (
                <div className="header-logo-preview">
                  <img src={form.logoDataUrl} alt="Newspaper Logo" />
                </div>
              ) : (
                <div className="header-logo-empty">No logo</div>
              )}
              <div className="header-logo-actions">
                <button
                  type="button"
                  className="header-btn-upload"
                  onClick={() => logoInputRef.current?.click()}
                >
                  {form.logoDataUrl ? 'Change Logo' : '+ Upload Logo'}
                </button>
                {form.logoDataUrl && (
                  <button
                    type="button"
                    className="header-btn-remove-logo"
                    onClick={() => setForm({ ...form, logoDataUrl: null, logoWidth: 0, logoHeight: 0 })}
                  >
                    Remove
                  </button>
                )}
              </div>
              {form.logoDataUrl && (
                <select
                  className="header-logo-pos"
                  value={form.logoPosition || 'left'}
                  onChange={(e) => setForm({ ...form, logoPosition: e.target.value as 'left' | 'center' })}
                  title="Logo position in masthead"
                >
                  <option value="left">Left of Title</option>
                  <option value="center">Center (Replace Title)</option>
                </select>
              )}
            </div>
          </div>

          {/* 1. Newspaper Brand Name */}
          <div className="header-field">
            <label htmlFor="hdr-name">
              <span>Newspaper Name</span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>e.g. Mahesh News / Eenadu</span>
            </label>
            <input
              id="hdr-name"
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Mahesh News"
            />
          </div>

          {/* 2. Tagline */}
          <div className="header-field">
            <label htmlFor="hdr-tagline">
              <span>Tagline / Slogan</span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>e.g. Telugu Daily Broadsheet</span>
            </label>
            <input
              id="hdr-tagline"
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              placeholder="e.g. Daily Newspaper / People's Voice"
            />
          </div>

          {/* 3. Edition & Date row */}
          <div className="header-field-row">
            <div className="header-field">
              <label htmlFor="hdr-edition">Edition / City</label>
              <input
                id="hdr-edition"
                type="text"
                value={form.edition}
                onChange={(e) => setForm({ ...form, edition: e.target.value })}
                placeholder="Hyderabad"
              />
            </div>

            <div className="header-field">
              <label htmlFor="hdr-date">
                <span>Publication Date</span>
                <button
                  type="button"
                  className="header-btn-today"
                  onClick={() => setForm({ ...form, date: formatTeluguDate() })}
                  title="Set today's date"
                >
                  Today
                </button>
              </label>
              <input
                id="hdr-date"
                type="text"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>
          </div>

          {/* 4. Volume & Issue row */}
          <div className="header-field-row">
            <div className="header-field">
              <label htmlFor="hdr-vol">Volume</label>
              <input
                id="hdr-vol"
                type="text"
                value={form.volume}
                onChange={(e) => setForm({ ...form, volume: e.target.value })}
                placeholder="Vol. 1"
              />
            </div>

            <div className="header-field">
              <label htmlFor="hdr-issue">Issue</label>
              <input
                id="hdr-issue"
                type="text"
                value={form.issue}
                onChange={(e) => setForm({ ...form, issue: e.target.value })}
                placeholder="Issue 1"
              />
            </div>
          </div>

          {/* 5. Brand Color Picker */}
          <div className="header-field">
            <label>Title Brand Color</label>
            <div className="header-colors">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  className={`header-color-btn${form.color === c.value ? ' active' : ''}`}
                  style={{ backgroundColor: c.value }}
                  onClick={() => setForm({ ...form, color: c.value })}
                  title={c.label}
                />
              ))}
            </div>
          </div>

          {/* 6. Ear Panels toggle */}
          <div className="header-field">
            <label className="header-checkbox-label">
              <input
                type="checkbox"
                checked={form.showEarPanels}
                onChange={(e) => setForm({ ...form, showEarPanels: e.target.checked })}
              />
              <span>Show Ear Panels (Top Corners)</span>
            </label>
          </div>

          {form.showEarPanels && (
            <div className="header-field-row">
              <div className="header-field">
                <label htmlFor="hdr-leftear">Left Ear Panel</label>
                <input
                  id="hdr-leftear"
                  type="text"
                  value={form.leftEarText}
                  onChange={(e) => setForm({ ...form, leftEarText: e.target.value })}
                />
              </div>

              <div className="header-field">
                <label htmlFor="hdr-rightear">Right Ear Panel</label>
                <input
                  id="hdr-rightear"
                  type="text"
                  value={form.rightEarText}
                  onChange={(e) => setForm({ ...form, rightEarText: e.target.value })}
                />
              </div>
            </div>
          )}
        </div>

        <div className="header-modal-foot">
          <button className="header-btn-cancel" onClick={closeModal}>
            Cancel
          </button>
          <button className="header-btn-save" onClick={handleSave}>
            Save & Apply
          </button>
        </div>
      </div>
    </div>
  )
}
