import '../css/welcomeScreen.css'
import { Icon } from '@/components/ui/Icon'

export function WelcomeScreen() {
  return (
    <div className="welcome-screen-root ai-empty">
      <div className="welcome-logo ai-logo">
        <Icon name="spark" />
      </div>
      <h3 className="welcome-title">How can I help with your ePaper?</h3>
      <p className="welcome-subtitle">Ask me to arrange stories, place images or clean up a page.</p>
    </div>
  )
}
