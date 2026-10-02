import { useCallback, useEffect, useRef, useState } from 'react'
import type { VoiceProgress } from '@shared/desktop'
import { isSilent, startRecording, type Recording } from '@/ai/voice/recorder'
import { useVoiceSettings } from '@/ai/voice/settings'
import { toast } from '@/store/uiStore'

export type VoiceState = 'idle' | 'recording' | 'processing'

function micError(err: unknown): string {
  const name = err instanceof DOMException ? err.name : ''
  if (name === 'NotAllowedError') return 'Microphone is blocked. Allow it in Windows Settings › Privacy & security › Microphone.'
  if (name === 'NotFoundError') return 'No microphone found. Plug one in and try again.'
  return 'Could not start the microphone.'
}

const progressLabel = (p: VoiceProgress): string =>
  p.stage === 'download'
    ? `Downloading voice model ${p.percent}% (first time only)`
    : p.stage === 'loading'
      ? 'Loading voice model…'
      : p.stage === 'transcribing'
        ? 'Converting speech to text…'
        : ''

/** Click to talk, click again to stop; the spoken words come back as text via `onText`. */
export function useVoiceInput(onText: (text: string) => void) {
  const [state, setState] = useState<VoiceState>('idle')
  const [seconds, setSeconds] = useState(0)
  const [status, setStatus] = useState('')
  const recording = useRef<Recording | null>(null)
  const onTextRef = useRef(onText)
  onTextRef.current = onText
  const available = typeof window.desktop?.voice !== 'undefined'

  useEffect(() => window.desktop?.voice.onProgress((p) => setStatus(progressLabel(p))), [])

  useEffect(() => {
    if (state !== 'recording') return
    setSeconds(0)
    const started = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 250)
    return () => clearInterval(timer)
  }, [state])

  const stop = useCallback(async () => {
    const rec = recording.current
    const voice = window.desktop?.voice
    if (!rec || !voice) return
    recording.current = null
    setState('processing')
    try {
      const audio = await rec.stop()
      if (isSilent(audio)) {
        toast('I didn’t hear anything — try again a little closer to the mic')
        return
      }
      const { quality, language } = useVoiceSettings.getState()
      const text = await voice.transcribe({ audio, quality, language })
      if (text) onTextRef.current(text)
      else toast('I couldn’t make out any words — please try again')
    } catch (err) {
      console.error(err)
      toast('Voice typing failed. Check your internet connection for the first-time model download.')
    } finally {
      setState('idle')
      setStatus('')
    }
  }, [])

  const start = useCallback(async () => {
    const voice = window.desktop?.voice
    if (!voice) return toast('Voice typing works in the desktop app')
    try {
      recording.current = await startRecording(() => void stop())
      setState('recording')
      void voice.prepare(useVoiceSettings.getState().quality)
    } catch (err) {
      toast(micError(err))
    }
  }, [stop])

  const cancel = useCallback(() => {
    recording.current?.cancel()
    recording.current = null
    setState('idle')
  }, [])

  useEffect(() => () => recording.current?.cancel(), [])

  const toggle = useCallback(() => {
    if (state === 'idle') void start()
    else if (state === 'recording') void stop()
  }, [state, start, stop])

  return { state, seconds, status, available, toggle, cancel }
}
