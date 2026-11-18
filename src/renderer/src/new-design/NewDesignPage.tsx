import { useCallback, useEffect, useRef } from 'react'
import { useAuth } from '@/auth/ts/authStore'
import { useDocument } from '@/store/documentStore'
import { createDoc } from '@/editor/model/defaults'
import { toast } from '@/store/uiStore'
import './NewDesignPage.css'

export type HubTab = 'templates' | 'editor'

export function NewDesignPage() {
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const setActiveScreen = useAuth((s) => s.setActiveScreen)
  const iframeRef = useRef<HTMLIFrameElement>(null)

  const syncHostUser = useCallback(() => {
    const win = iframeRef.current?.contentWindow
    if (!win) return
    win.postMessage(
      {
        type: 'NEWSDESK_USER',
        user: user
          ? {
              name: user.name,
              role: user.role,
              email: user.email,
              initials: user.initials
            }
          : null
      },
      '*'
    )
  }, [user])

  const handleOpenAiTool = useCallback(() => {
    const doc = createDoc()
    useDocument.getState().load({
      doc,
      assets: {},
      versions: [],
      filePath: null
    })
    toast('Opening Newspaper AI Design Studio...')
    setActiveScreen('workspace')
  }, [setActiveScreen])

  useEffect(() => {
    syncHostUser()
  }, [syncHostUser])

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return
      const data = event.data
      if (!data || typeof data !== 'object') return

      if (data.type === 'MANDALAM_READY') {
        syncHostUser()
      } else if (data.type === 'MANDALAM_OPEN_AI_TOOL') {
        handleOpenAiTool()
      } else if (data.type === 'MANDALAM_LOGOUT') {
        logout()
      }
    }

    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [handleOpenAiTool, logout, syncHostUser])

  return (
    <div className="template-studio-host">
      <iframe
        ref={iframeRef}
        src="./template/mandalam-studio.html"
        title="Mandalam E-Paper Studio"
        className="template-studio-frame"
        onLoad={syncHostUser}
      />
    </div>
  )
}

export const DashboardPage = NewDesignPage
