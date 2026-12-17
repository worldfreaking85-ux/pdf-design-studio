import { app, BrowserWindow, Menu } from 'electron'
import { registerFileIpc } from './modules/01-file'
import { registerAuthIpc } from './modules/02-auth'
import { registerAiIpc } from './modules/03-ai'
import { registerVoiceIpc } from './modules/04-voice'
import { startAiServer, stopAiServer } from './modules/05-server'
import { createWindow } from './modules/window'

// Prevent Windows GPU process crashes (exit_code=34) that cause a blank white window.
app.disableHardwareAcceleration()
app.commandLine.appendSwitch('disable-gpu')

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })

  void app.whenReady().then(() => {
    // The app draws its own menus; this also frees Ctrl+R/Ctrl+W etc. for the editor.
    Menu.setApplicationMenu(null)
    registerFileIpc()
    registerAuthIpc()
    registerVoiceIpc()
    registerAiIpc()
    void startAiServer()
    createWindow()
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit()
  })
  app.on('will-quit', stopAiServer)
}
