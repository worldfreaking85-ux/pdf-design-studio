import { join } from 'node:path'
import { app, BrowserWindow, utilityProcess, type UtilityProcess } from 'electron'
import {
  IPC,
  VOICE_LANGUAGES,
  VOICE_MAX_SECONDS,
  VOICE_SAMPLE_RATE,
  type TranscribeRequest,
  type VoiceProgress,
  type VoiceQuality
} from '../../../shared/desktop'
import type { WorkerReply, WorkerRequest } from '../../voiceWorker'

export const QUALITIES: ReadonlySet<string> = new Set<VoiceQuality>(['fast', 'balanced', 'best'])

let worker: UtilityProcess | null = null
let nextId = 1
const pending = new Map<number, { resolve: (text: string) => void; reject: (err: Error) => void }>()

export function broadcastVoiceProgress(p: VoiceProgress): void {
  for (const win of BrowserWindow.getAllWindows()) win.webContents.send(IPC.voiceProgress, p)
}

export function getVoiceWorker(): UtilityProcess {
  if (worker) return worker
  const child = utilityProcess.fork(join(__dirname, 'voiceWorker.js'), [join(app.getPath('userData'), 'voice-models')], {
    serviceName: 'NewsDesk voice typing'
  })
  child.on('message', (reply: WorkerReply) => {
    if (reply.type === 'progress') return broadcastVoiceProgress(reply.progress)
    const job = pending.get(reply.id)
    if (!job) return
    pending.delete(reply.id)
    if (reply.type === 'done') job.resolve(reply.text)
    else job.reject(new Error(reply.message))
  })
  child.on('exit', () => {
    worker = null
    for (const job of pending.values()) job.reject(new Error('Voice engine stopped unexpectedly'))
    pending.clear()
    broadcastVoiceProgress({ stage: 'ready' })
  })
  worker = child
  return child
}

export const postWorkerMessage = (msg: WorkerRequest): void => getVoiceWorker().postMessage(msg)

export function checkVoiceQuality(q: unknown): VoiceQuality {
  if (typeof q !== 'string' || !QUALITIES.has(q)) throw new Error('Invalid voice quality')
  return q as VoiceQuality
}

export function transcribeAudio(req: TranscribeRequest): Promise<string> {
  const quality = checkVoiceQuality(req?.quality)
  const { audio } = req
  if (!(audio instanceof Float32Array) || audio.length === 0 || audio.length > VOICE_MAX_SECONDS * VOICE_SAMPLE_RATE) {
    throw new Error('Invalid recording')
  }
  const language = req.language === null ? null : String(req.language)
  if (language !== null && !(language in VOICE_LANGUAGES)) throw new Error('Unsupported language')
  const id = nextId++
  return new Promise<string>((resolve, reject) => {
    pending.set(id, { resolve, reject })
    postWorkerMessage({ type: 'transcribe', id, quality, audio, language })
  })
}

export function terminateVoiceWorker(): void {
  worker?.kill()
}
