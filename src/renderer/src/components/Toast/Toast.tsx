import './Toast.css'

import { useUi } from '@/store/uiStore'

export function Toast() {
  const { message, visible } = useUi((s) => s.toast)

  return (
    <div className={`toast${visible ? ' show' : ''}`} role="status" aria-live="polite">
      {message}
    </div>
  )
}
