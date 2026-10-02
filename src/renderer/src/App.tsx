import './App.css'

import { TopBar } from '@/top-bar'
import { Toolbar } from '@/toolbar'
import { Canvas } from '@/canvas'
import { NewsPanel, NewsModal } from '@/news-panel'
import { AiChat } from '@/design-assistant'
import { AuthModals } from '@/auth'
import { Toast } from '@/components/Toast/Toast'
import { VersionsModal } from '@/components/VersionsModal/VersionsModal'
import { useDocumentGuards } from '@/hooks/useDocumentGuards'
import { useEditMonitor } from '@/hooks/useEditMonitor'
import { useShortcuts } from '@/hooks/useShortcuts'
import { useView } from '@/store/viewStore'

export function App() {
  useShortcuts()
  useDocumentGuards()
  useEditMonitor()
  const preview = useView((s) => s.preview)

  return (
    <div className={`app${preview ? ' preview' : ''}`}>
      <TopBar />
      <Toolbar />
      <main className="workspace">
        {!preview && <NewsPanel />}
        <div className="center">
          <Canvas />
        </div>
        {!preview && (
          <aside className="side chat-panel">
            <AiChat />
          </aside>
        )}
      </main>
      <NewsModal />
      <VersionsModal />
      <AuthModals />
      <Toast />
    </div>
  )
}
