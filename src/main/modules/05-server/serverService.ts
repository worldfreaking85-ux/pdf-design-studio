import { spawn, spawnSync, type ChildProcess } from 'node:child_process'
import { existsSync, openSync } from 'node:fs'
import { join } from 'node:path'
import { app } from 'electron'

export const LOCAL_API = 'http://127.0.0.1:8765'
export const HEALTH_TIMEOUT_MS = 800

let server: ChildProcess | null = null

export function backendDir(): string {
  if (process.env['NEWSDESK_BACKEND']) return process.env['NEWSDESK_BACKEND']
  return app.isPackaged ? join(process.resourcesPath, 'backend') : join(app.getAppPath(), 'backend')
}

export async function isServerUp(): Promise<boolean> {
  try {
    const res = await fetch(`${LOCAL_API}/api/health`, { signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS) })
    return res.ok
  } catch {
    return false
  }
}

export async function startAiServer(): Promise<void> {
  const api = process.env['NEWSDESK_API']
  if (api && api.replace(/\/+$/, '') !== LOCAL_API) return
  if (await isServerUp()) return
  const dir = backendDir()
  const python = join(dir, '.venv', process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python')
  if (!existsSync(python)) return
  const log = openSync(join(dir, 'server.log'), 'a')
  server = spawn(python, ['-m', 'app'], {
    cwd: dir,
    stdio: ['ignore', log, log],
    windowsHide: true,
    env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
  })
  server.on('exit', () => {
    server = null
  })
}

export function stopAiServer(): void {
  const proc = server
  server = null
  if (!proc?.pid || proc.exitCode !== null) return
  // The venv launcher starts the real interpreter as a child (and the server starts the
  // PaddleOCR helper), so the whole process tree has to go.
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(proc.pid), '/T', '/F'], { windowsHide: true })
  else proc.kill()
}
