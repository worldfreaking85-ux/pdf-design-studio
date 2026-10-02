import { join } from 'node:path'
import { BrowserWindow, dialog, nativeTheme, shell } from 'electron'

export const DEV_URL = process.env['ELECTRON_RENDERER_URL']

export function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 680,
    title: 'NewsDesk',
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#10151d' : '#e6eaef',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  })

  win.once('ready-to-show', () => win.show())

  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })

  // Blocks navigation away from the editor (e.g. a file dropped onto the window).
  win.webContents.on('will-navigate', (event, url) => {
    if (!DEV_URL || !url.startsWith(DEV_URL)) event.preventDefault()
  })

  // The renderer blocks unload while there are unsaved changes; ask the user.
  win.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'warning',
      buttons: ['Discard changes', 'Cancel'],
      defaultId: 1,
      cancelId: 1,
      title: 'NewsDesk',
      message: 'You have unsaved changes.',
      detail: 'Close without saving?'
    })
    if (choice === 0) event.preventDefault()
  })

  if (DEV_URL) {
    win.webContents.on('before-input-event', (_e, input) => {
      if (input.type === 'keyDown' && input.key === 'F12') win.webContents.toggleDevTools()
      if (input.type === 'keyDown' && input.key === 'F5') win.webContents.reloadIgnoringCache()
    })
    void win.loadURL(DEV_URL)
  } else {
    void win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}
