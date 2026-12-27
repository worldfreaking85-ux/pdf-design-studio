import '../css/newsUploadModal.css'
import { useState, useEffect } from 'react'
import { Modal } from '@/components/ui/Modal'
import { addNews, deleteNews, updateNews } from '@/editor/news'
import { useChat } from '@/store/chatStore'
import { useDocument } from '@/store/documentStore'
import { toast, useUi } from '@/store/uiStore'
import { useReporters } from '@/store/reportersStore'
import { NewsInput } from '../news'
import { ImagesUploadZone, processUploadedImages } from '../images'
import { SubmitActions } from '../submit'

export function NewsUploadModal() {
  const editingId = useUi((s) => s.newsModal)
  if (editingId === undefined) return null

  return <NewsUploadDialog key={editingId ?? 'new'} editingId={editingId} />
}

function NewsUploadDialog({ editingId }: { editingId: string | null }) {
  const existing = useDocument((s) => (editingId ? s.doc.news.find((n) => n.id === editingId) : undefined))
  const nextN = useDocument((s) => s.doc.newsSeq + 1)
  const close = useUi((s) => s.closeNewsModal)

  const [headline, setHeadline] = useState(existing?.headline ?? '')
  const [deck, setDeck] = useState(existing?.deck ?? '')
  const [text, setText] = useState(existing?.text ?? '')
  const [images, setImages] = useState<string[]>(() => (existing ? [...existing.images] : []))
  const [invalid, setInvalid] = useState(false)
  const [loading, setLoading] = useState(false)
  const [addedCount, setAddedCount] = useState(0)
  const [linkCopied, setLinkCopied] = useState(false)

  const copyTextSafe = async (value: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(value)
      return true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = value
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.focus()
        ta.select()
        const ok = document.execCommand('copy')
        ta.remove()
        return ok
      } catch {
        return false
      }
    }
  }

  const handleAddImages = async (files: FileList | File[] | null) => {
    setLoading(true)
    const newAssetIds = await processUploadedImages(files)
    setLoading(false)
    if (newAssetIds.length > 0) {
      setImages((prev) => [...prev, ...newAssetIds])
    }
  }

  const handleRemoveImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index))
  }

  // Handle global paste for images
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const data = e.clipboardData
      if (!data) return
      const files = Array.from(data.files).filter((f) => f.type.startsWith('image/'))
      if (files.length === 0) return
      // If user is pasting into a text field with text, don't hijack
      if (data.getData('text/plain').trim()) return
      e.preventDefault()
      void handleAddImages(files)
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  }, [])

  const handleSubmit = () => {
    const clean = text.trim()
    if (!clean) {
      setInvalid(true)
      return
    }

    if (existing) {
      updateNews(existing.id, clean, images, headline, deck)
      toast(`News ${existing.n} updated`)
      close()
      return
    }

    const n = addNews(clean, images, headline, deck)
    toast(`News ${n} added`)
    useChat
      .getState()
      .say(`News ${n} added. You can add more stories, or close to generate the layout.`)
    setHeadline('')
    setDeck('')
    setText('')
    setImages([])
    setAddedCount((c) => c + 1)
  }

  const handleDelete = () => {
    if (!existing) return
    deleteNews(existing.id)
    close()
    toast('News deleted')
  }

  return (
    <Modal
      title={existing ? `Edit News ${existing.n}` : `Add News ${nextN}`}
      onClose={close}
      footer={
        <SubmitActions
          isEditing={!!existing}
          loading={loading}
          onSubmit={handleSubmit}
          onCancel={close}
          onDelete={existing ? handleDelete : undefined}
        />
      }
    >
      {addedCount > 0 && (
        <div className="news-upload-success-badge">
          ✓ News {nextN - 1} added successfully. You can add another story.
        </div>
      )}

      {window.desktop && !existing && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '8px 10px',
            marginBottom: 10,
            borderRadius: 8,
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            fontSize: 12
          }}
        >
          <span style={{ color: '#1e3a8a', fontWeight: 600 }}>
            🔗 Need reporters to send news?
          </span>
          <button
            type="button"
            className="btn border"
            style={{
              padding: '5px 11px',
              fontSize: 11.5,
              fontWeight: 700,
              background: linkCopied ? '#dcfce7' : '#ffffff',
              color: linkCopied ? '#166534' : '#1e3a8a',
              borderColor: linkCopied ? '#86efac' : '#93c5fd'
            }}
            onClick={async () => {
              const url = await useReporters.getState().ensureLink()
              if (!url) {
                toast('Server is starting or offline — please try again in a moment')
                return
              }
              const ok = await copyTextSafe(url)
              if (ok) {
                setLinkCopied(true)
                toast('Copied! Reporter link copied to clipboard')
                setTimeout(() => setLinkCopied(false), 2200)
              } else {
                toast(url)
              }
            }}
          >
            {linkCopied ? '✓ Copied!' : 'Copy Reporter Link'}
          </button>
        </div>
      )}

      {/* 1. News Text Input Section (Title, Subtitle, Paragraph) */}
      <NewsInput
        headline={headline}
        onHeadlineChange={setHeadline}
        deck={deck}
        onDeckChange={setDeck}
        value={text}
        onChange={setText}
        invalid={invalid}
        onClearInvalid={() => setInvalid(false)}
        disabled={loading}
      />

      {/* 2. Images Upload Section */}
      <ImagesUploadZone
        imageIds={images}
        onAddImages={handleAddImages}
        onRemoveImage={handleRemoveImage}
        loading={loading}
      />
    </Modal>
  )
}
