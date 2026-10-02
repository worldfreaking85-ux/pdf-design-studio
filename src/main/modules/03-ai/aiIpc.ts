import { ipcMain } from 'electron'
import {
  IPC,
  type AiChatRequest,
  type AiFeedback,
  type AiImageInfo,
  type AiPagePlan,
  type AiPlanRequest,
  type AiReview,
  type AiReviewRequest
} from '../../../shared/desktop'
import {
  checkChatId,
  fetchAiStatus,
  IMAGE_TIMEOUT_MS,
  isText,
  MAX_NEWS_TEXT,
  PLAN_TIMEOUT_MS,
  postJson,
  REVIEW_TIMEOUT_MS,
  runningChats,
  streamChatService,
  validateChatRequest,
  validateImage,
  validatePlanRequest,
  validateReviewRequest
} from './aiService'

export function registerAiIpc(): void {
  ipcMain.handle(IPC.aiImage, (_e, dataUrl: unknown) =>
    postJson<AiImageInfo>('/api/images/analyze', { data: validateImage(dataUrl) }, IMAGE_TIMEOUT_MS)
  )
  ipcMain.handle(IPC.aiPlan, (_e, req: AiPlanRequest) =>
    postJson<AiPagePlan>('/api/plan', validatePlanRequest(req), PLAN_TIMEOUT_MS)
  )
  ipcMain.handle(IPC.aiReview, (_e, req: AiReviewRequest) =>
    postJson<AiReview>('/api/review', { ...validateReviewRequest(req), mime: 'image/jpeg' }, REVIEW_TIMEOUT_MS)
  )
  ipcMain.handle(IPC.aiFeedback, async (_e, item: AiFeedback) => {
    if (!isText(item?.text, MAX_NEWS_TEXT) || !item.text || !isText(item.category, 40)) throw new Error('Invalid feedback')
    const prev = isText(item.previous_category, 40) ? item.previous_category : undefined
    await postJson('/api/learning/feedback', { text: item.text, category: item.category, previous_category: prev }, 5_000)
  })
  ipcMain.handle(IPC.aiStatus, () => fetchAiStatus())
  ipcMain.handle(IPC.aiChat, (e, id: unknown, req: AiChatRequest) => {
    const chatId = checkChatId(id)
    const request = validateChatRequest(req)
    runningChats.get(chatId)?.abort()
    const ctrl = new AbortController()
    runningChats.set(chatId, ctrl)
    void streamChatService(e.sender, chatId, request, ctrl.signal)
  })
  ipcMain.handle(IPC.aiCancel, (_e, id: unknown) => runningChats.get(checkChatId(id))?.abort())
}
