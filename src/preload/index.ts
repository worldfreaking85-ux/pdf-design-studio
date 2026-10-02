import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC, type AiChatEvent, type DesktopApi, type VoiceProgress } from '../shared/desktop'

const api: DesktopApi = {
  openFile: () => ipcRenderer.invoke(IPC.open),
  saveFile: (req) => ipcRenderer.invoke(IPC.save, req),
  exportPdf: (req) => ipcRenderer.invoke(IPC.exportPdf, req),
  capture: (rect) => ipcRenderer.invoke(IPC.capture, rect),
  voice: {
    prepare: (quality) => ipcRenderer.invoke(IPC.voicePrepare, quality),
    transcribe: (req) => ipcRenderer.invoke(IPC.voiceTranscribe, req),
    onProgress: (cb) => {
      const listener = (_e: IpcRendererEvent, p: VoiceProgress): void => cb(p)
      ipcRenderer.on(IPC.voiceProgress, listener)
      return () => ipcRenderer.removeListener(IPC.voiceProgress, listener)
    }
  },
  ai: {
    status: () => ipcRenderer.invoke(IPC.aiStatus),
    analyzeImage: (dataUrl) => ipcRenderer.invoke(IPC.aiImage, dataUrl),
    chat: (id, req) => ipcRenderer.invoke(IPC.aiChat, id, req),
    cancel: (id) => ipcRenderer.invoke(IPC.aiCancel, id),
    onChat: (cb) => {
      const listener = (_e: IpcRendererEvent, event: AiChatEvent): void => cb(event)
      ipcRenderer.on(IPC.aiChatEvent, listener)
      return () => ipcRenderer.removeListener(IPC.aiChatEvent, listener)
    },
    plan: (req) => ipcRenderer.invoke(IPC.aiPlan, req),
    review: (req) => ipcRenderer.invoke(IPC.aiReview, req),
    feedback: (item) => ipcRenderer.invoke(IPC.aiFeedback, item)
  }
}

contextBridge.exposeInMainWorld('desktop', api)
