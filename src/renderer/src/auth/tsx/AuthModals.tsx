import { LoginModal } from './LoginModal'
import { RegisterModal } from './RegisterModal'
import { ForgotPasswordModal } from './ForgotPasswordModal'
import { ProfileModal } from './ProfileModal'

export function AuthModals() {
  return (
    <>
      <LoginModal />
      <RegisterModal />
      <ForgotPasswordModal />
      <ProfileModal />
    </>
  )
}
