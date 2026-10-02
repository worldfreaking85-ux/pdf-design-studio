import '../css/auth.css'
import { useState, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { toast } from '@/store/uiStore'
import { useAuth } from '../ts/authStore'

export function RegisterModal() {
  const modal = useAuth((s) => s.modal)
  const closeModal = useAuth((s) => s.closeModal)
  const openModal = useAuth((s) => s.openModal)
  const register = useAuth((s) => s.register)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  if (modal !== 'register') return null

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim()) return
    if (password !== confirmPassword) {
      toast('Passwords do not match')
      return
    }
    void register({ name, email, password, confirmPassword })
  }

  return (
    <Modal title="Create a NewsDesk Account" onClose={closeModal}>
      <form className="auth-form" onSubmit={onSubmit}>
        <div className="auth-field">
          <label htmlFor="reg-name">Full name</label>
          <input
            id="reg-name"
            type="text"
            className="auth-input"
            placeholder="Ravi Kumar"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="auth-field">
          <label htmlFor="reg-email">Work Email</label>
          <input
            id="reg-email"
            type="email"
            className="auth-input"
            placeholder="editor@newsdesk.in"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="auth-field">
          <label htmlFor="reg-password">Password</label>
          <input
            id="reg-password"
            type="password"
            className="auth-input"
            placeholder="At least 8 characters"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <div className="auth-field">
          <label htmlFor="reg-confirm">Confirm password</label>
          <input
            id="reg-confirm"
            type="password"
            className="auth-input"
            placeholder="Repeat password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="auth-btn-primary">
          Create Account
        </button>
        <div className="auth-footer">
          Already have an account?{' '}
          <button type="button" className="auth-link" onClick={() => openModal('login')}>
            Sign In
          </button>
        </div>
      </form>
    </Modal>
  )
}
