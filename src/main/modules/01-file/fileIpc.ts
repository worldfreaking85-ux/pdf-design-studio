import { BrowserWindow, ipcMain, type IpcMainInvokeEvent } from 'electron'
import { IPC, type PdfRequest, type SaveRequest, type ScreenRect } from '../../../shared/desktop'
import { captureService, exportPdfService, openEditionService, saveEditionService } from './fileService'

const windowOf = (e: IpcMainInvokeEvent): BrowserWindow => {
  const win = BrowserWindow.fromWebContents(e.sender)
  if (!win) throw new Error('No window for this request')
  return win
}

export function registerFileIpc(): void {
  ipcMain.handle(IPC.open, (e) => openEditionService(windowOf(e)))
  ipcMain.handle(IPC.save, (e, req: SaveRequest) => saveEditionService(windowOf(e), req))
  ipcMain.handle(IPC.exportPdf, (e, req: PdfRequest) => exportPdfService(windowOf(e), req))
  ipcMain.handle(IPC.capture, (e, rect: ScreenRect) => captureService(e.sender, rect))
}
