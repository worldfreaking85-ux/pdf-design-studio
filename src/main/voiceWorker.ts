/**
 * Speech-to-text worker (Electron utility process). Runs OpenAI Whisper locally
 * through transformers.js + ONNX Runtime: about 99 languages, works offline once the
 * model has been downloaded (first use), audio never leaves the computer.
 */
import { env, pipeline, type AutomaticSpeechRecognitionPipeline } from '@huggingface/transformers'
import type { VoiceProgress, VoiceQuality } from '../shared/desktop'

export type WorkerRequest =
  | { type: 'prepare'; quality: VoiceQuality }
  | { type: 'transcribe'; id: number; quality: VoiceQuality; audio: Float32Array; language: string | null }

export type WorkerReply =
  | { type: 'progress'; progress: VoiceProgress }
  | { type: 'done'; id: number; text: string }
  | { type: 'error'; id: number; message: string }

/** Multilingual Whisper models. Measured on a laptop CPU for a 4 s clip: ~2 s, ~4 s, ~30 s. */
const MODELS: Record<VoiceQuality, string> = {
  fast: 'onnx-community/whisper-base',
  balanced: 'onnx-community/whisper-small',
  best: 'onnx-community/whisper-large-v3-turbo'
}

const port = process.parentPort
env.cacheDir = process.argv[2] ?? env.cacheDir
env.allowLocalModels = false

const send = (reply: WorkerReply): void => port.postMessage(reply)
const progress = (p: VoiceProgress): void => send({ type: 'progress', progress: p })

let loaded: { quality: VoiceQuality; asr: Promise<AutomaticSpeechRecognitionPipeline> } | null = null

function load(quality: VoiceQuality): Promise<AutomaticSpeechRecognitionPipeline> {
  if (loaded?.quality === quality) return loaded.asr
  const previous = loaded?.asr
  const files = new Map<string, { loaded: number; total: number }>()
  let lastSent = 0
  progress({ stage: 'loading' })
  const asr = (async () => {
    await previous?.then((p) => p.dispose()).catch(() => undefined)
    // CPU: DirectML produced wrong text with these models during testing.
    const p = await pipeline('automatic-speech-recognition', MODELS[quality], {
      device: 'cpu',
      dtype: { encoder_model: 'q8', decoder_model_merged: 'q8' },
      progress_callback: (info) => {
        if (info.status !== 'progress') return
        files.set(info.file, { loaded: info.loaded, total: info.total })
        const now = Date.now()
        if (now - lastSent < 250) return
        lastSent = now
        let done = 0
        let total = 0
        for (const f of files.values()) {
          done += f.loaded
          total += f.total
        }
        if (total > 0) progress({ stage: 'download', percent: Math.min(99, Math.round((done / total) * 100)) })
      }
    })
    return p as AutomaticSpeechRecognitionPipeline
  })()
  loaded = { quality, asr }
  asr.then(
    () => progress({ stage: 'ready' }),
    () => {
      if (loaded?.asr === asr) loaded = null
    }
  )
  return asr
}

/** One transcription at a time; requests wait their turn. */
let queue: Promise<unknown> = Promise.resolve()

async function transcribe(req: Extract<WorkerRequest, { type: 'transcribe' }>): Promise<void> {
  try {
    const asr = await load(req.quality)
    progress({ stage: 'transcribing' })
    const out = await asr(req.audio, {
      task: 'transcribe',
      chunk_length_s: 30,
      stride_length_s: 5,
      ...(req.language ? { language: req.language } : {})
    })
    const text = (Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text).trim()
    send({ type: 'done', id: req.id, text })
  } catch (err) {
    send({ type: 'error', id: req.id, message: err instanceof Error ? err.message : String(err) })
  } finally {
    progress({ stage: 'ready' })
  }
}

port.on('message', (e: Electron.MessageEvent) => {
  const req = e.data as WorkerRequest
  if (req.type === 'prepare') void load(req.quality).catch(() => undefined)
  else if (req.type === 'transcribe') queue = queue.then(() => transcribe(req))
})
