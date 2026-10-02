/**
 * Typed chat messages. The reply depends on the agent mode:
 * Agent acts on the page, Plan proposes and waits for Apply, Ask only answers.
 * Attached files can be turned into a news story.
 */
import type { AiChatRequest } from '@shared/desktop'
import { insertBlocks, placement } from '@/editor/actions'
import { makeText } from '@/editor/model/defaults'
import { addNews } from '@/editor/news'
import { activeLayerId, activePageId } from '@/editor/state'
import { collectStories } from '@/editor/stories'
import { useChat, type NewMessage } from '@/store/chatStore'
import { useDocument } from '@/store/documentStore'
import { toast } from '@/store/uiStore'
import { CATEGORY_LABEL } from './categories'
import { buildNewsReport } from './newsReport'
import { serverModel, streamChat, useModels } from './server'
import { AI_REPLY_DELAY_MS, generateLayout, planSteps } from './templates'
import type { AgentMode, Attachment } from './types'
import { estimateTokens, outOfTokens, PLANS, resetDate, tokenLimit, useUsage } from './usage'

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** False (and explains why in the chat) when this month's tokens are used up. */
export function hasTokens(): boolean {
  if (!outOfTokens()) return true
  const plan = PLANS[useUsage.getState().plan].label
  useChat
    .getState()
    .push({
      role: 'ai',
      kind: 'text',
      text: `You’ve used all ${tokenLimit().toLocaleString()} tokens of your ${plan} plan this month. Open the Plan menu to upgrade, or wait until ${resetDate()}.`
    })
  return false
}

/** Demo layout: a headline and a story frame on the current page. Returns the page number. */
export function applyDemoLayout(): number {
  const { setup, pages } = useDocument.getState().doc
  const layerId = activeLayerId()
  const head = makeText('headline', setup, { x: 0, y: 0, layerId })
  const body = makeText('body', setup, { x: 0, y: 0, layerId })
  const at = placement(head.w, head.h + 16 + body.h)
  insertBlocks([
    { ...head, x: Math.round(at.x), y: Math.round(at.y) },
    { ...body, x: Math.round(at.x), y: Math.round(at.y + head.h + 16) }
  ])
  return pages.findIndex((p) => p.id === activePageId()) + 1
}

function answerQuestion(question: string): string {
  const q = question.toLowerCase()
  const doc = useDocument.getState().doc
  if (/news|stor|వార్త/.test(q)) {
    const report = buildNewsReport(doc.news)
    const designed = doc.designedNews.length
    const onPages = designed ? ` ${designed} more ${designed === 1 ? 'is' : 'are'} already designed on the pages.` : ''
    if (!report.total) {
      return designed
        ? `All ${designed} news are designed on the pages. No new news is waiting — use + to add more.`
        : 'No news has been added yet. Use the + button in the News panel to add stories.'
    }
    const parts = report.groups.map((g) => `${g.numbers.length} ${CATEGORY_LABEL[g.category].en}`)
    return `You have ${report.total} news waiting: ${parts.join(', ')}.${onPages}`
  }
  if (/page|పేజీ/.test(q)) {
    const designed = new Set(collectStories(doc).map((s) => s.pageId)).size
    return `This edition has ${doc.pages.length} pages; ${designed} of them have AI-designed stories.`
  }
  if (/token|plan|subscri/.test(q)) {
    const u = useUsage.getState()
    return `You are on the ${PLANS[u.plan].label} plan and have used ${u.used.toLocaleString()} of ${PLANS[u.plan].tokens.toLocaleString()} tokens this month.`
  }
  return 'I’m in Ask mode, so I only answer questions and never change the page. Ask me about your news, pages or plan — or switch to Agent to let me design.'
}

function reply(text: string, attachments: Attachment[], mode: AgentMode): NewMessage {
  if (attachments.length) {
    const newsText = [text, ...attachments.map((a) => a.text ?? '')].map((s) => s.trim()).filter(Boolean).join('\n\n')
    return { role: 'ai', kind: 'attachments', newsText, attachments, addedAs: null }
  }
  if (mode === 'ask') return { role: 'ai', kind: 'text', text: answerQuestion(text) }
  const code = generateLayout(text)
  if (mode === 'plan') {
    const steps = planSteps(text).map((s, i) => `${i + 1}. ${s}`)
    return { role: 'ai', kind: 'code', intro: `Here’s my plan — nothing changes until you click Apply:\n${steps.join('\n')}`, code }
  }
  const page = applyDemoLayout()
  return { role: 'ai', kind: 'code', intro: `Done — I added a headline and a story frame to page ${page}. Press Ctrl+Z to undo.`, code, applied: true }
}

/** What the server model should know about the open edition. */
function editionFacts(): string {
  const doc = useDocument.getState().doc
  const report = buildNewsReport(doc.news)
  const groups = report.groups.map((g) => `${g.numbers.length} ${CATEGORY_LABEL[g.category].en}`)
  return [
    `Pages: ${doc.pages.length}`,
    `News waiting to be designed: ${report.total}${groups.length ? ` (${groups.join(', ')})` : ''}`,
    `News already designed on the pages: ${doc.designedNews.length}`
  ].join('\n')
}

const HISTORY_TURNS = 12

/** Streams the answer from the AI server into the chat; false if the server could not answer. */
async function replyFromServer(model: string, typingId: string): Promise<boolean> {
  const chat = useChat.getState()
  const messages = chat.messages
    .flatMap((m): AiChatRequest['messages'] => {
      if (m.role === 'me') return [{ role: 'user', content: m.text }]
      return m.kind === 'text' ? [{ role: 'assistant', content: m.text }] : []
    })
    .filter((t) => t.content.trim())
    .slice(-HISTORY_TURNS)
  let replyId: string | null = null
  let full = ''
  try {
    await streamChat({ model, mode: chat.mode, messages, context: editionFacts() }, (piece) => {
      full += piece
      replyId ??= useChat.getState().replace(typingId, { role: 'ai', kind: 'text', text: '' })[0] ?? null
      if (replyId) useChat.getState().update(replyId, (m) => (m.role === 'ai' && m.kind === 'text' ? { ...m, text: full } : m))
    })
    useUsage.getState().add(estimateTokens(full))
    return true
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err)
    if (replyId) {
      useChat.getState().update(replyId, (m) => (m.role === 'ai' && m.kind === 'text' ? { ...m, text: `${full}\n\n(Stopped: ${reason})` } : m))
      return true
    }
    toast(`AI server: ${reason} — the built-in assistant answered instead`)
    void useModels.getState().refresh()
    return false
  }
}

export async function sendMessage(raw: string, attachments: Attachment[] = []): Promise<void> {
  const text = raw.trim()
  const chat = useChat.getState()
  if ((!text && !attachments.length) || chat.busy || !hasTokens()) return
  const [, typingId] = chat.push(
    { role: 'me', text, ...(attachments.length ? { attachments } : {}) },
    { role: 'ai', kind: 'typing' }
  )
  chat.setBusy(true)
  try {
    const model = serverModel()
    if (model && !attachments.length && chat.mode === 'ask' && (await replyFromServer(model, typingId!))) return
    await wait(AI_REPLY_DELAY_MS)
    useChat.getState().replace(typingId!, reply(text, attachments, useChat.getState().mode))
  } finally {
    useChat.getState().setBusy(false)
  }
}

/** "Add as news" on an attachments reply. */
export function addAttachmentsAsNews(messageId: string): void {
  const msg = useChat.getState().messages.find((m) => m.id === messageId)
  if (!msg || msg.role !== 'ai' || msg.kind !== 'attachments' || msg.addedAs !== null) return
  if (!msg.newsText) return toast('Type the news text or attach a text file first')
  const images = msg.attachments.flatMap((a) => (a.kind === 'image' && a.assetId ? [a.assetId] : []))
  const n = addNews(msg.newsText, images)
  useChat.getState().update(messageId, (m) => (m.role === 'ai' && m.kind === 'attachments' ? { ...m, addedAs: n } : m))
  toast(`News ${n} added`)
}
