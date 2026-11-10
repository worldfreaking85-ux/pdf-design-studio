import '../css/auth.css'
import { useState, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { useAuth } from '../ts/authStore'

export function ProfileModal() {
  const user = useAuth((s) => s.user)
  const modal = useAuth((s) => s.modal)
  const closeModal = useAuth((s) => s.closeModal)
  const updateProfile = useAuth((s) => s.updateProfile)

  const [name, setName] = useState(user?.name ?? '')
  const [role, setRole] = useState(user?.role ?? 'Editor')
  const [publication, setPublication] = useState(user?.publication ?? 'ది న్యూస్‌డెస్క్')

  if (modal !== 'profile' || !user) return null

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    updateProfile({ name, role, publication })
    closeModal()
  }

  return (
    <Modal title="User Profile & Settings" onClose={closeModal}>
      <form className="auth-form" onSubmit={onSubmit}>
        <div className="profile-avatar-large">{user.initials}</div>
        <div className="auth-field">
          <label htmlFor="prof-name">Name</label>
          <input
            id="prof-name"
            type="text"
            className="auth-input"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="auth-field">
          <label htmlFor="prof-email">Email</label>
          <input id="prof-email" type="email" className="auth-input" disabled value={user.email} />
        </div>
        <div className="auth-field">
          <label htmlFor="prof-pub">Publication / Newspaper</label>
          <input
            id="prof-pub"
            type="text"
            className="auth-input"
            placeholder="e.g. ది న్యూస్‌డెస్క్, ఆంధ్రజ్యోతి, సాక్షి..."
            value={publication}
            onChange={(e) => setPublication(e.target.value)}
          />
        </div>
        <div className="auth-field">
          <label htmlFor="prof-role">Designation / Role</label>
          <input
            id="prof-role"
            type="text"
            className="auth-input"
            value={role}
            onChange={(e) => setRole(e.target.value)}
          />
        </div>
        <button type="submit" className="auth-btn-primary">
          Save Changes
        </button>
      </form>
    </Modal>
  )
}
