import { create } from 'zustand'
import { useAuth } from '@/auth/ts/authStore'
import { LOCAL_API } from '@/auth/ts/supabaseAuth'
import { useDocument } from '@/store/documentStore'
import { addNews } from '@/editor/news'
import { toast } from '@/store/uiStore'

const autoImportingIds = new Set<string>()

export interface ReporterRecord {
  id: string
  name: string
  phone: string
  email: string
  area: string
  deviceId: string
  deviceInfo: string
  selfieData: string
  status: 'pending' | 'approved' | 'rejected'
  createdAt: number
}

export interface SecurityAlertRecord {
  id: number
  reporterName: string
  reporterPhone: string
  deviceInfo: string
  message: string
  seen: boolean
  createdAt: number
}

export interface ReporterSubmissionRecord {
  id: string
  reporterId: string
  reporterName: string
  reporterArea: string
  title: string
  subtitle: string
  body: string
  images: string[]
  status: 'pending' | 'imported' | 'rejected'
  createdAt: number
}

export type NewsOrderMode = 'ai' | 'manual'

function measureImageDataUrl(url: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve({ w: img.naturalWidth || 800, h: img.naturalHeight || 600 })
    img.onerror = () => resolve({ w: 800, h: 600 })
    img.src = url
  })
}

interface ReportersState {
  linkToken: string | null
  publicUrl: string | null
  lanIp: string | null
  port: number
  reporters: ReporterRecord[]
  alerts: SecurityAlertRecord[]
  submissions: ReporterSubmissionRecord[]
  pageLimit: number
  setPageLimit: (limit: number) => void
  orderMode: NewsOrderMode
  loading: boolean
  setOrderMode: (mode: NewsOrderMode) => void
  ensureLink: () => Promise<string | null>
  regenerateLink: () => Promise<string | null>
  refreshOverview: () => Promise<void>
  decideReporter: (id: string, status: 'approved' | 'rejected') => Promise<void>
  acknowledgeAlert: (id: number) => Promise<void>
  importSubmission: (sub: ReporterSubmissionRecord) => Promise<number>
  rejectSubmission: (id: string) => Promise<void>
}

export function buildReporterShareUrl(
  token: string | null,
  publicUrl: string | null,
  lanIp: string | null,
  port: number
): string | null {
  if (!token) return null
  const cleanPublic = (publicUrl || '').trim().replace(/\/+$/, '')
  const base = cleanPublic || (lanIp && lanIp !== '127.0.0.1' ? `http://${lanIp}:${port}` : LOCAL_API)
  return `${base}/submit/${token}`
}

export const useReporters = create<ReportersState>()((set, get) => ({
  linkToken: null,
  publicUrl: null,
  lanIp: null,
  port: 8765,
  reporters: [],
  alerts: [],
  submissions: [],
  orderMode: 'ai',
  pageLimit: 12,
  setPageLimit: (limit) => set({ pageLimit: Math.max(1, Math.min(12, Math.round(limit) || 12)) }),
  loading: false,

  setOrderMode: (orderMode) => set({ orderMode }),

  ensureLink: async () => {
    const email = useAuth.getState().user?.email?.trim().toLowerCase() || 'editor@newsdesk.in'
    try {
      const res = await fetch(`${LOCAL_API}/api/reporters/link`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          editionName: useAuth.getState().user?.publication || 'NewsDesk'
        }),
        signal: AbortSignal.timeout(4000)
      })
      if (!res.ok) return null
      const data = (await res.json()) as { token?: string; publicUrl?: string; lanIp?: string; port?: number }
      const token = data.token || null
      const publicUrl = data.publicUrl || null
      const lanIp = data.lanIp || null
      const port = data.port || 8765
      set({ linkToken: token, publicUrl, lanIp, port })
      return buildReporterShareUrl(token, publicUrl, lanIp, port)
    } catch {
      return null
    }
  },

  regenerateLink: async () => {
    const email = useAuth.getState().user?.email?.trim().toLowerCase() || 'editor@newsdesk.in'
    try {
      const res = await fetch(`${LOCAL_API}/api/reporters/link/regenerate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          editionName: useAuth.getState().user?.publication || 'NewsDesk'
        }),
        signal: AbortSignal.timeout(4000)
      })
      if (!res.ok) return null
      const data = (await res.json()) as { token?: string; publicUrl?: string; lanIp?: string; port?: number }
      const token = data.token || null
      const publicUrl = data.publicUrl || null
      const lanIp = data.lanIp || null
      const port = data.port || 8765
      set({ linkToken: token, publicUrl, lanIp, port, reporters: [], alerts: [], submissions: [] })
      return buildReporterShareUrl(token, publicUrl, lanIp, port)
    } catch {
      return null
    }
  },

  refreshOverview: async () => {
    const email = useAuth.getState().user?.email?.trim().toLowerCase() || 'editor@newsdesk.in'
    set({ loading: true })
    try {
      const res = await fetch(`${LOCAL_API}/api/reporters/overview?email=${encodeURIComponent(email)}`, {
        signal: AbortSignal.timeout(4000)
      })
      if (!res.ok) return
      const data = (await res.json()) as {
        linkToken?: string | null
        publicUrl?: string | null
        lanIp?: string | null
        port?: number
        reporters?: ReporterRecord[]
        alerts?: SecurityAlertRecord[]
        submissions?: ReporterSubmissionRecord[]
      }
      const nextSubmissions = Array.isArray(data.submissions) ? data.submissions : []
      set({
        linkToken: data.linkToken ?? get().linkToken,
        publicUrl: data.publicUrl ?? get().publicUrl,
        lanIp: data.lanIp ?? get().lanIp,
        port: data.port ?? get().port,
        reporters: Array.isArray(data.reporters) ? data.reporters : [],
        alerts: Array.isArray(data.alerts) ? data.alerts : [],
        submissions: nextSubmissions
      })
      for (const sub of nextSubmissions) {
        if (sub.status !== 'pending' || autoImportingIds.has(sub.id)) continue
        autoImportingIds.add(sub.id)
        try {
          const n = await get().importSubmission(sub)
          toast(`New story from ${sub.reporterName || 'Reporter'} added as News ${n}`)
        } finally {
          autoImportingIds.delete(sub.id)
        }
      }
    } catch {
      // Backend offline
    } finally {
      set({ loading: false })
    }
  },

  decideReporter: async (id, status) => {
    try {
      await fetch(`${LOCAL_API}/api/reporters/${encodeURIComponent(id)}/decision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
        signal: AbortSignal.timeout(4000)
      })
      await get().refreshOverview()
    } catch {
      // Ignore
    }
  },

  acknowledgeAlert: async (id) => {
    set((s) => ({
      alerts: s.alerts.map((a) => (a.id === id ? { ...a, seen: true } : a))
    }))
    try {
      await fetch(`${LOCAL_API}/api/reporters/alerts/${id}/ack`, {
        method: 'POST',
        signal: AbortSignal.timeout(3000)
      })
    } catch {
      // Ignore
    }
  },

  importSubmission: async (sub) => {
    const addAsset = useDocument.getState().addAsset
    const assetIds: string[] = []
    for (const url of sub.images || []) {
      const dims = await measureImageDataUrl(url)
      assetIds.push(addAsset({ url, w: dims.w, h: dims.h }))
    }
    const n = addNews(sub.body, assetIds, sub.title, sub.subtitle)
    set((s) => ({
      submissions: s.submissions.map((item) => (item.id === sub.id ? { ...item, status: 'imported' } : item))
    }))
    try {
      await fetch(`${LOCAL_API}/api/reporters/submissions/${encodeURIComponent(sub.id)}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'imported' }),
        signal: AbortSignal.timeout(4000)
      })
    } catch {
      // Ignore
    }
    return n
  },

  rejectSubmission: async (id) => {
    set((s) => ({
      submissions: s.submissions.map((item) => (item.id === id ? { ...item, status: 'rejected' } : item))
    }))
    try {
      await fetch(`${LOCAL_API}/api/reporters/submissions/${encodeURIComponent(id)}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'rejected' }),
        signal: AbortSignal.timeout(4000)
      })
    } catch {
      // Ignore
    }
  }
}))
