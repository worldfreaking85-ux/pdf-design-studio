import { readFile, rename, stat, writeFile } from 'node:fs/promises'
import { BrowserWindow, dialog, type WebContents } from 'electron'
import { FILE_EXTENSION, type PdfRequest, type SaveRequest, type ScreenRect } from '../../../shared/desktop'

export const EDITION_FILTER = { name: 'NewsDesk edition', extensions: [FILE_EXTENSION] }
export const MAX_FILE_BYTES = 512 * 1024 * 1024

/** Paths the user picked in a dialog this session; the renderer may only write to these without asking again. */
export const approvedPaths = new Set<string>()

export function safeName(name: unknown): string {
  return (typeof name === 'string' ? name : '').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 120) || 'Untitled edition'
}

/** Writes via a temp file so a crash mid-write never corrupts the existing edition. */
export async function writeAtomic(path: string, data: string | Buffer): Promise<void> {
  const tmp = `${path}.${process.pid}.tmp`
  await writeFile(tmp, data)
  await rename(tmp, path)
}

export async function openEditionService(win: BrowserWindow): Promise<{ path: string; content: string } | null> {
  const res = await dialog.showOpenDialog(win, {
    title: 'Open edition',
    filters: [EDITION_FILTER],
    properties: ['openFile']
  })
  const path = res.filePaths[0]
  if (res.canceled || !path) return null
  if ((await stat(path)).size > MAX_FILE_BYTES) throw new Error('File is too large')
  const content = await readFile(path, 'utf8')
  approvedPaths.add(path)
  return { path, content }
}

export async function saveEditionService(win: BrowserWindow, req: SaveRequest): Promise<string | null> {
  if (typeof req?.content !== 'string') throw new Error('Invalid save request')
  let path = typeof req.path === 'string' && approvedPaths.has(req.path) ? req.path : null
  if (!path) {
    const res = await dialog.showSaveDialog(win, {
      title: 'Save edition',
      defaultPath: `${safeName(req.suggestedName)}.${FILE_EXTENSION}`,
      filters: [EDITION_FILTER]
    })
    if (res.canceled || !res.filePath) return null
    path = res.filePath
  }
  await writeAtomic(path, req.content)
  approvedPaths.add(path)
  return path
}

export async function exportPdfService(win: BrowserWindow, req: PdfRequest): Promise<string | null> {
  const width = Number(req?.width)
  const height = Number(req?.height)
  if (!(width > 0 && height > 0)) throw new Error('Invalid page size')
  const res = await dialog.showSaveDialog(win, {
    title: 'Export PDF',
    defaultPath: `${safeName(req.suggestedName)}.pdf`,
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  })
  if (res.canceled || !res.filePath) return null
  const pdf = await win.webContents.printToPDF({
    printBackground: true,
    preferCSSPageSize: true,
    pageSize: { width: width / 96, height: height / 96 },
    margins: { top: 0, right: 0, bottom: 0, left: 0 }
  })
  await writeAtomic(res.filePath, pdf)
  return res.filePath
}

const JPEG_QUALITY = 85
const MIN_CAPTURE = 50

export async function captureService(sender: WebContents, rect: ScreenRect): Promise<string> {
  const box = [rect?.x, rect?.y, rect?.width, rect?.height].map(Number)
  if (!box.every(Number.isFinite) || box[2]! < MIN_CAPTURE || box[3]! < MIN_CAPTURE) throw new Error('Invalid capture area')
  const [x, y, width, height] = box.map(Math.round) as [number, number, number, number]
  const shot = await sender.capturePage({ x, y, width, height })
  return shot.toJPEG(JPEG_QUALITY).toString('base64')
}
