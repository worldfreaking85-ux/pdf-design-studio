import '../css/composer.css'
import { useEffect, useRef, useState, type ChangeEvent, type KeyboardEvent } from 'react'
import { sendMessage } from '@/ai/chat'
import { watchServer } from '@/ai/server'
import type { Attachment } from '@/ai/types'
import { useVoiceInput } from '@/hooks/useVoiceInput'
import { useChat } from '@/store/chatStore'
import { toast } from '@/store/uiStore'
import { MAX_ATTACHMENTS, readAttachments } from '../file-upload'
import { PromptInput } from '../prompt-input'
import { AgentModeMenu } from '../agent-mode'
import { PlanToggle } from '../plan-toggle'
import { VoiceRecorderButton } from '../voice-recorder'
import { FileUploadButton, AttachmentChips } from '../file-upload'
import { SendButton } from '../send-button'

const MAX_INPUT_H = 140
const clock = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export function Composer() {
  const busy = useChat((s) => s.busy)
  const mode = useChat((s) => s.mode)
  const [draft, setDraft] = useState('')
  const [files, setFiles] = useState<Attachment[]>([])
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const voice = useVoiceInput((text) => {
    setDraft((d) => (d.trim() ? `${d.trimEnd()} ${text}` : text))
    inputRef.current?.focus()
  })

  useEffect(() => watchServer(), [])

  useEffect(() => {
    const input = inputRef.current
    if (!input) return
    input.style.height = 'auto'
    input.style.height = `${Math.min(input.scrollHeight, MAX_INPUT_H)}px`
  }, [draft])

  useEffect(() => {
    if (voice.state !== 'recording') return
    const onKey = (e: globalThis.KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      voice.cancel()
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [voice])

  const canSend = !busy && voice.state === 'idle' && (draft.trim() !== '' || files.length > 0)

  const submit = (): void => {
    if (!canSend) return
    void sendMessage(draft, files)
    setDraft('')
    setFiles([])
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>): void => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      submit()
    }
  }

  const onPick = async (e: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const picked = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (!picked.length) return
    const room = MAX_ATTACHMENTS - files.length
    if (room <= 0) return toast(`You can attach up to ${MAX_ATTACHMENTS} files`)
    const { added, skipped } = await readAttachments(picked, room)
    setFiles((prev) => [...prev, ...added].slice(0, MAX_ATTACHMENTS))
    if (skipped) toast(`${skipped} file${skipped === 1 ? ' was' : 's were'} skipped — attach images or .txt/.md files up to 200 KB`)
    inputRef.current?.focus()
  }

  const recording = voice.state === 'recording'
  const processing = voice.state === 'processing'
  const placeholder = recording
    ? 'Listening… speak in any language'
    : mode === 'ask'
      ? 'Ask about your news, pages or plan…'
      : mode === 'plan'
        ? 'Describe a layout — I’ll plan it first…'
        : 'Tell the agent what to design…'

  return (
    <div className="ai-cmp">
      <div className={`ai-box${recording ? ' rec' : ''}`}>
        {/* Attachment chips */}
        <AttachmentChips
          files={files}
          onRemove={(id) => setFiles((prev) => prev.filter((x) => x.id !== id))}
        />

        {/* 1. Prompt Input Textarea */}
        <PromptInput
          ref={inputRef}
          value={draft}
          placeholder={placeholder}
          onChange={setDraft}
          onKeyDown={onKeyDown}
        />

        {/* Recording status indicator */}
        {(recording || processing) && (
          <div className="cmp-voice" role="status">
            {recording ? (
              <>
                <i className="rec-dot" /> Recording {clock(voice.seconds)} · click ■ to stop, Esc to cancel
              </>
            ) : (
              <>
                <i className="cmp-spin" /> {voice.status || 'Converting speech to text…'}
              </>
            )}
          </div>
        )}

        {/* 2. Bottom Controls Bar */}
        <div className="cmp-bar">
          {/* Agent Mode (∞ Agent ∨) */}
          <AgentModeMenu />

          {/* Plan Toggle */}
          <PlanToggle />

          <span className="cmp-gap" />
          {processing && <i className="cmp-spin" aria-label="Working" />}

          {/* Voice Recorder (🎙️ Microphone) */}
          <VoiceRecorderButton
            recording={recording}
            processing={processing}
            disabled={!voice.available}
            onToggle={voice.toggle}
          />

          {/* File Upload (📎 Paperclip) */}
          <FileUploadButton onPick={onPick} />

          {/* Send Button (⬆️ Up Arrow) */}
          <SendButton disabled={!canSend} onClick={submit} />
        </div>
      </div>
    </div>
  )
}
