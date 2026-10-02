import '../css/auth.css'
import { useState, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { toast } from '@/store/uiStore'
import { useAuth } from '../ts/authStore'

export function ForgotPasswordModal() {
  const modal = useAuth((s) => s.modal)
  const closeModal = useAuth((s) => s.closeModal)
  const openModal = useAuth((s) => s.openModal)
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  if (modal !== 'forgot-password') return null

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setSent(true)
    toast(`Reset instructions sent to ${email}`)
  }

  return (
    <Modal title="Reset Password" onClose={closeModal}>
      {sent ? (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <p style={{ marginBottom: 16 }}>We have sent a password reset link to <b>{email}</b>.</p>
          <button type="button" className="auth-btn-primary" style={{ width: '100%' }} onClick={closeModal}>
            Back to Editor
          </button>
        </div>
      ) : (
        <form className="auth-form" onSubmit={onSubmit}>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0 }}>
            Enter your account email and we'll send you instructions to reset your password.
          </p>
          <div className="auth-field">
            <label htmlFor="forgot-email">Email</label>
            <input
              id="forgot-email"
              type="email"
              className="auth-input"
              placeholder="editor@newsdesk.in"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="auth-btn-primary">
            Send Reset Link
          </button>
          <div className="auth-footer">
            Remembered your password?{' '}
            <button type="button" className="auth-link" onClick={() => openModal('login')}>
              Sign In
            </button>
          </div>
        </form>
      )}
    </Modal>
  )
}
