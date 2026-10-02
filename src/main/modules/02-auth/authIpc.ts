import { ipcMain } from 'electron'
import { loadSavedSession, logoutSession, updateSessionUser } from './authService'
import type { BackendUser } from './types/authTypes'

export function registerAuthIpc(): void {
  ipcMain.handle('auth:getSession', async () => {
    return loadSavedSession()
  })

  ipcMain.handle('auth:logout', async () => {
    await logoutSession()
    return true
  })

  ipcMain.handle('auth:updateProfile', async (_e, updates: Partial<BackendUser>) => {
    return updateSessionUser(updates)
  })
}
