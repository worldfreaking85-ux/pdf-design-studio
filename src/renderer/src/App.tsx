import './App.css'

import { TopBar } from '@/top-bar'
import { Toolbar } from '@/toolbar'
import { Canvas } from '@/canvas'
import { NewsPanel, NewsModal } from '@/news-panel'
import { AiChat } from '@/design-assistant'
import { LandingPage } from '@/landing'
import { LoginPage, RegisterPage, ForgotPasswordModal, useAuth, AuthModals } from '@/auth'
import { NewDesignPage } from '@/new-design'
import { Toast } from '@/components/Toast/Toast'
import { VersionsModal } from '@/components/VersionsModal/VersionsModal'
import { HistoryModal } from '@/components/HistoryModal/HistoryModal'
import { ReportersModal } from '@/components/ReportersModal/ReportersModal'
import { HeaderSettingsModal } from '@/header'
import { ArticleModal } from '@/components/ArticleModal/ArticleModal'
import { useDocumentGuards } from '@/hooks/useDocumentGuards'
import { useEditMonitor } from '@/hooks/useEditMonitor'
import { useShortcuts } from '@/hooks/useShortcuts'
import { useView } from '@/store/viewStore'

function Workspace() {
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
      <HistoryModal />
      <ReportersModal />
      <HeaderSettingsModal />
      <ArticleModal />
      <AuthModals />
      <Toast />
    </div>
  )
}

export function App() {
  const isAuthenticated = useAuth((s) => s.isAuthenticated)
  const authView = useAuth((s) => s.authView)
  const activeScreen = useAuth((s) => s.activeScreen)

  if (!isAuthenticated) {
    return (
      <>
        {authView === 'login' ? (
          <LoginPage />
        ) : authView === 'register' ? (
          <RegisterPage />
        ) : (
          <LandingPage />
        )}
        <ForgotPasswordModal />
        <Toast />
      </>
    )
  }

  if (activeScreen === 'dashboard') {
    return (
      <>
        <NewDesignPage />
        <AuthModals />
        <Toast />
      </>
    )
  }

  return <Workspace />
}
