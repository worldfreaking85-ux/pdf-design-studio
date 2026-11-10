import { useState, useEffect } from 'react'
import './headerSettingsModal.css'
import { useHeaderStore } from './headerStore'
import { formatTeluguDate } from './teluguDate'
import { useDocument } from '@/store/documentStore'
import { createMastheadBlocks, createFolioBlocks } from './createHeaderBlocks'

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

  useEffect(() => {
    if (isModalOpen) {
      setForm(config)
    }
  }, [isModalOpen, config])

  if (!isModalOpen) return null

  const handleSave = () => {
    updateConfig(form)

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
