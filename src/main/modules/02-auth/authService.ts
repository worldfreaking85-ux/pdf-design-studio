import { app } from 'electron'
import { join } from 'node:path'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import type { AuthSession, BackendUser } from './types/authTypes'

let currentSession: AuthSession = {
  currentUser: {
    id: 'usr_local_default',
    name: 'Ravi Kumar',
    email: 'ravi@newsdesk.in',
    role: 'Chief Layout Editor',
    createdAt: new Date().toISOString()
  },
  token: null
}

function getSessionPath(): string {
  return join(app.getPath('userData'), 'session.json')
}

export async function loadSavedSession(): Promise<AuthSession> {
  try {
    const raw = await readFile(getSessionPath(), 'utf8')
    const parsed = JSON.parse(raw) as AuthSession
    if (parsed?.currentUser) {
      currentSession = parsed
    }
  } catch {
    // Keep default session
  }
  return currentSession
}

export async function persistSession(session: AuthSession): Promise<void> {
  currentSession = session
  try {
    const dir = app.getPath('userData')
    await mkdir(dir, { recursive: true })
    await writeFile(getSessionPath(), JSON.stringify(session, null, 2), 'utf8')
  } catch {
    // Silently continue if cannot write
  }
}

export function getCurrentSession(): AuthSession {
  return currentSession
}

export async function logoutSession(): Promise<void> {
  currentSession = { currentUser: null, token: null }
  await persistSession(currentSession)
}

export async function updateSessionUser(updates: Partial<BackendUser>): Promise<BackendUser | null> {
  if (!currentSession.currentUser) return null
  currentSession.currentUser = { ...currentSession.currentUser, ...updates }
  await persistSession(currentSession)
  return currentSession.currentUser
}
