import { app, ipcMain } from 'electron'
import { IPC, type TranscribeRequest } from '../../../shared/desktop'
import { checkVoiceQuality, postWorkerMessage, terminateVoiceWorker, transcribeAudio } from './voiceService'

export function registerVoiceIpc(): void {
  ipcMain.handle(IPC.voicePrepare, (_e, quality: unknown) =>
    postWorkerMessage({ type: 'prepare', quality: checkVoiceQuality(quality) })
  )
  ipcMain.handle(IPC.voiceTranscribe, (_e, req: TranscribeRequest) => transcribeAudio(req))
  app.on('will-quit', () => terminateVoiceWorker())
}
