import '../css/auth.css'
import { useState, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '../ts/authStore'

export function LoginModal() {
  const modal = useAuth((s) => s.modal)
  const closeModal = useAuth((s) => s.closeModal)
  const openModal = useAuth((s) => s.openModal)
  const login = useAuth((s) => s.login)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)

  if (modal !== 'login') return null

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    void login({ email, password, rememberMe: remember })
  }

  return (
    <Modal title="Sign in to NewsDesk" onClose={closeModal}>
      <form className="auth-form" onSubmit={onSubmit}>
        <div className="auth-field">
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            className="auth-input"
            placeholder="Enter email address"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="auth-field">
          <div className="auth-row-between">
            <label htmlFor="login-password">Password</label>
            <button type="button" className="auth-link" onClick={() => openModal('forgot-password')}>
              Forgot password?
            </button>
          </div>
          <input
            id="login-password"
            type="password"
            className="auth-input"
            placeholder="Enter password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="auth-row-between">
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            Remember me
          </label>
        </div>
        <button type="submit" className="auth-btn-primary">
          Sign In
        </button>
        <div className="auth-footer">
          Don't have an account?{' '}
          <button type="button" className="auth-link" onClick={() => openModal('register')}>
            Create one
          </button>
        </div>
      </form>
    </Modal>
  )
}
