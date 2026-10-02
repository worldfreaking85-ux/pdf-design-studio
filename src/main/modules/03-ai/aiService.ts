import type { WebContents } from 'electron'
import {
  IPC,
  type AiChatEvent,
  type AiChatRequest,
  type AiModelInfo,
  type AiPlanRequest,
  type AiReviewRequest,
  type AiStatus
} from '../../../shared/desktop'

export const BASE = (process.env['NEWSDESK_API'] ?? 'http://127.0.0.1:8765').replace(/\/+$/, '')
export const STATUS_TIMEOUT_MS = 800
export const MAX_TEXT = 20_000
export const MODES: ReadonlySet<string> = new Set(['agent', 'plan', 'ask'])

export const runningChats = new Map<string, AbortController>()

export async function fetchAiStatus(): Promise<AiStatus> {
  try {
    const res = await fetch(`${BASE}/api/models`, { signal: AbortSignal.timeout(STATUS_TIMEOUT_MS) })
    if (!res.ok) return { online: false, models: [] }
    return { online: true, models: (await res.json()) as AiModelInfo[] }
  } catch {
    return { online: false, models: [] }
  }
}

export const isText = (v: unknown, max = MAX_TEXT): v is string => typeof v === 'string' && v.length <= max

export function checkChatId(id: unknown): string {
  if (!isText(id, 64) || !id) throw new Error('Invalid chat id')
  return id
}

export function validateChatRequest(req: AiChatRequest): AiChatRequest {
  const turns = req?.messages
  const valid =
    isText(req?.model, 40) &&
    MODES.has(req?.mode) &&
    isText(req?.context) &&
    Array.isArray(turns) &&
    turns.length > 0 &&
    turns.length <= 40 &&
    turns.every((t) => (t?.role === 'user' || t?.role === 'assistant') && isText(t.content))
  if (!valid) throw new Error('Invalid chat request')
  return { model: req.model, mode: req.mode, context: req.context, messages: turns.map((t) => ({ role: t.role, content: t.content })) }
}

export async function errorDetail(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { detail?: unknown }
    if (typeof body.detail === 'string' && body.detail) return body.detail
  } catch {
    /* not JSON */
  }
  return `AI server error ${res.status}`
}

export async function streamChatService(sender: WebContents, id: string, req: AiChatRequest, signal: AbortSignal): Promise<void> {
  const send = (e: AiChatEvent): void => {
    if (!sender.isDestroyed()) sender.send(IPC.aiChatEvent, e)
  }
  try {
    const res = await fetch(`${BASE}/api/chat`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
      signal
    })
    if (!res.ok || !res.body) return send({ id, error: await errorDetail(res) })
    const decoder = new TextDecoder()
    let buffer = ''
    for await (const chunk of res.body) {
      buffer += decoder.decode(chunk, { stream: true })
      let nl: number
      while ((nl = buffer.indexOf('\n')) >= 0) {
        const line = buffer.slice(0, nl).trim()
        buffer = buffer.slice(nl + 1)
        if (!line) continue
        const msg = JSON.parse(line) as { t?: unknown; done?: unknown; model?: unknown; ms?: unknown; error?: unknown }
        if (typeof msg.t === 'string') send({ id, text: msg.t })
        else if (msg.done) return send({ id, done: true, model: String(msg.model ?? ''), ms: Number(msg.ms) || 0 })
        else if (msg.error) return send({ id, error: String(msg.error) })
      }
    }
    send({ id, error: 'The AI server stopped before finishing the reply' })
  } catch {
    send({ id, error: signal.aborted ? 'Stopped' : 'Cannot reach the AI server' })
  } finally {
    runningChats.delete(id)
  }
}

export const PLAN_TIMEOUT_MS = 180_000
export const MAX_NEWS = 200
export const MAX_NEWS_TEXT = 50_000

export function validatePlanRequest(req: AiPlanRequest): AiPlanRequest {
  const news = req?.news
  const valid =
    isText(req?.model, 40) &&
    Array.isArray(news) &&
    news.length > 0 &&
    news.length <= MAX_NEWS &&
    news.every((n) => isText(n?.id, 64) && isText(n.text, MAX_NEWS_TEXT) && Number.isInteger(n.images) && n.images >= 0)
  if (!valid) throw new Error('Invalid plan request')
  return { model: req.model, news: news.map((n) => ({ id: n.id, text: n.text, images: Math.min(n.images, 50) })) }
}

export async function postJson<T>(path: string, body: unknown, timeoutMs: number): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${BASE}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs)
    })
  } catch {
    throw new Error('Cannot reach the AI server')
  }
  if (!res.ok) throw new Error(await errorDetail(res))
  return (await res.json()) as T
}

export const IMAGE_TIMEOUT_MS = 20_000
export const MAX_IMAGE_URL = 56_000_000
export const DATA_URL = /^data:image\/[\w.+-]+;base64,/

export function validateImage(dataUrl: unknown): string {
  const prefix = isText(dataUrl, MAX_IMAGE_URL) ? dataUrl.match(DATA_URL) : null
  if (!prefix) throw new Error('Invalid image')
  return (dataUrl as string).slice(prefix[0].length)
}

export const REVIEW_TIMEOUT_MS = 180_000
export const MAX_PAGE_TEXT = 30_000
export const MAX_SHOT = 20_000_000
export const BASE64 = /^[A-Za-z0-9+/]+=*$/

export function validateReviewRequest(req: AiReviewRequest): AiReviewRequest {
  if (!isText(req?.image, MAX_SHOT) || !BASE64.test(req.image) || !isText(req.page, MAX_PAGE_TEXT)) throw new Error('Invalid review request')
  return { image: req.image, page: req.page }
}
