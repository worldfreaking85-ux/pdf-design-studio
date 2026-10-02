import '../css/aiChat.css'
import { useEffect, useRef } from 'react'
import { useChat } from '@/store/chatStore'
import { ChatHeader } from '../header'
import { WelcomeScreen, ChatMessageView } from '../messages'
import { Composer } from '../composer'

export function AiChat() {
  const messages = useChat((s) => s.messages)
  const feedRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const feed = feedRef.current
    if (feed) feed.scrollTop = feed.scrollHeight
  }, [messages])

  return (
    <div className="chat" aria-label="AI assistant">
      {/* 1. Header with Title, Status, New Chat (+) and Delete Chat (🗑️) */}
      <ChatHeader />

      {/* 2. Messages area: Welcome Screen or Chat Feed */}
      <div className="ai-feed" ref={feedRef}>
        {messages.length === 0 ? (
          <WelcomeScreen />
        ) : (
          messages.map((m) => <ChatMessageView key={m.id} message={m} />)
        )}
      </div>

      {/* 3. Composer: Prompt Input, Agent Mode, Plan, Voice Recorder, File Upload, Send */}
      <Composer />
    </div>
  )
}
