import '../css/auth.css'
import { useState, useEffect, type FormEvent } from 'react'
import { Modal } from '@/components/ui/Modal'
import { toast } from '@/store/uiStore'
import { useAuth, updateStoredAccountPassword } from '../ts/authStore'
import { sendPasswordResetOtp, verifyPasswordResetOtp, confirmPasswordReset } from '../ts/supabaseAuth'

type Step = 'email' | 'otp' | 'new-password' | 'success'

export function ForgotPasswordModal() {
  const modal = useAuth((s) => s.modal)
  const closeModal = useAuth((s) => s.closeModal)
  const openModal = useAuth((s) => s.openModal)

  const [step, setStep] = useState<Step>('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [generatedOtp, setGeneratedOtp] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [resendCooldown, setResendCooldown] = useState(0)

  // Cooldown countdown effect
  useEffect(() => {
    if (resendCooldown <= 0) return
    const timer = setTimeout(() => setResendCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [resendCooldown])

  // Reset modal state when opened/closed
  useEffect(() => {
    if (modal === 'forgot-password') {
      setStep('email')
      setEmail('')
      setOtp('')
      setGeneratedOtp(null)
      setPassword('')
      setConfirmPassword('')
      setErrorMsg(null)
      setResendCooldown(0)
    }
  }, [modal])

  if (modal !== 'forgot-password') return null

  // Step 1: Send Reset OTP via Supabase & Local service
  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault()
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) return

    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await sendPasswordResetOtp(cleanEmail)
      if (res.otp) {
        setGeneratedOtp(res.otp)
        toast(`Verification OTP: ${res.otp}`)
      } else {
        toast(res.message || `Verification code sent to ${cleanEmail}`)
      }
      setStep('otp')
      setResendCooldown(45)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unable to send recovery code. Please try again.'
      setErrorMsg(message)
      toast(message)
    } finally {
      setLoading(false)
    }
  }

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || loading) return
    setLoading(true)
    setErrorMsg(null)
    try {
      const res = await sendPasswordResetOtp(email.trim().toLowerCase())
      if (res.otp) {
        setGeneratedOtp(res.otp)
        toast(`New Verification OTP: ${res.otp}`)
      } else {
        toast(res.message || `New verification code sent to ${email}`)
      }
      setResendCooldown(60)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to resend code'
      setErrorMsg(message)
    } finally {
      setLoading(false)
    }
  }

  // Step 2: Verify OTP
  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault()
    const cleanOtp = otp.trim()
    if (cleanOtp.length < 6) {
      setErrorMsg('Please enter the full 6-digit code')
      return
    }

    setLoading(true)
    setErrorMsg(null)
    try {
      const ok = await verifyPasswordResetOtp(email.trim().toLowerCase(), cleanOtp)
      if (!ok) {
        throw new Error('Invalid or expired OTP code. Please verify the 6-digit number.')
      }
      toast('OTP code verified!')
      setStep('new-password')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Invalid or expired OTP code'
      setErrorMsg(message)
      toast(message)
    } finally {
      setLoading(false)
    }
  }

  // Step 3: Set New Password
  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault()
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters')
      return
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match')
      return
    }

    setLoading(true)
    setErrorMsg(null)
    try {
      await confirmPasswordReset(email.trim().toLowerCase(), otp.trim(), password)
      // Update locally registered account password so login immediately works with new password
      updateStoredAccountPassword(email.trim().toLowerCase(), password)
      toast('Password reset successfully!')
      setStep('success')
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Password reset failed'
      setErrorMsg(message)
      toast(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal title="Password Recovery" onClose={closeModal}>
      {/* Step Indicators */}
      <div className="auth-step-dots">
        <div className={`auth-step-dot ${step === 'email' ? 'active' : ''}`} />
        <div className={`auth-step-dot ${step === 'otp' ? 'active' : ''}`} />
        <div className={`auth-step-dot ${step === 'new-password' ? 'active' : ''}`} />
        <div className={`auth-step-dot ${step === 'success' ? 'active' : ''}`} />
      </div>

      {errorMsg && <div className="auth-error-banner">{errorMsg}</div>}

      {/* Step 1: Request OTP */}
      {step === 'email' && (
        <form className="auth-form" onSubmit={handleSendOtp}>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
            Enter your account email. We will send a 6-digit verification OTP to reset your password.
          </p>
          <div className="auth-field">
            <label htmlFor="forgot-email">Account Email</label>
            <input
              id="forgot-email"
              type="email"
              className="auth-input"
              placeholder="editor@newsdesk.in"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {loading ? 'Sending OTP...' : 'Send Verification OTP'}
          </button>
          <div className="auth-footer">
            Remembered your password?{' '}
            <button type="button" className="auth-link" onClick={() => openModal('login')}>
              Sign In
            </button>
          </div>
        </form>
      )}

      {/* Step 2: Enter 6-digit OTP */}
      {step === 'otp' && (
        <form className="auth-form" onSubmit={handleVerifyOtp}>
          {generatedOtp ? (
            <div className="auth-otp-badge-card">
              <div className="auth-otp-badge-top">
                <span className="auth-otp-badge-icon">🔐</span>
                <span className="auth-otp-badge-title">Direct Verification Code</span>
              </div>
              <div className="auth-otp-badge-center">
                <span className="auth-otp-display-code">{generatedOtp}</span>
                <button
                  type="button"
                  className="auth-otp-copy-btn"
                  onClick={() => {
                    setOtp(generatedOtp)
                    toast('OTP inserted into input field')
                  }}
                >
                  Auto-fill OTP
                </button>
              </div>
              <p className="auth-otp-badge-desc">
                Email deliverability may be delayed due to Supabase free-tier limits (3 emails/hr). You can proceed instantly using the code above.
              </p>
            </div>
          ) : (
            <div className="auth-info-banner">
              Code sent to <b>{email}</b>. Please check your inbox / spam folder.
            </div>
          )}
          <div className="auth-field">
            <label htmlFor="forgot-otp" style={{ textAlign: 'center' }}>
              6-Digit Verification Code
            </label>
            <input
              id="forgot-otp"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              className="auth-otp-input"
              placeholder="000000"
              required
              autoFocus
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </div>
          <button type="submit" className="auth-btn-primary" disabled={loading || otp.length < 6}>
            {loading ? 'Verifying...' : 'Verify OTP'}
          </button>
          <div className="auth-row-between" style={{ marginTop: 4 }}>
            <button
              type="button"
              className="auth-link"
              disabled={resendCooldown > 0 || loading}
              onClick={handleResendOtp}
              style={{ opacity: resendCooldown > 0 ? 0.5 : 1 }}
            >
              {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
            </button>
            <button
              type="button"
              className="auth-link"
              onClick={() => {
                setStep('email')
                setErrorMsg(null)
              }}
            >
              Change email
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Enter New Password */}
      {step === 'new-password' && (
        <form className="auth-form" onSubmit={handleResetPassword}>
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: 0 }}>
            Enter your new password for <b>{email}</b>.
          </p>
          <div className="auth-field">
            <label htmlFor="reset-new-password">New Password</label>
            <input
              id="reset-new-password"
              type="password"
              className="auth-input"
              placeholder="Minimum 6 characters"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="auth-field">
            <label htmlFor="reset-confirm-password">Confirm New Password</label>
            <input
              id="reset-confirm-password"
              type="password"
              className="auth-input"
              placeholder="Confirm new password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </div>
          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {loading ? 'Updating Password...' : 'Set New Password'}
          </button>
        </form>
      )}

      {/* Step 4: Success confirmation */}
      {step === 'success' && (
        <div style={{ textAlign: 'center', padding: '16px 0' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🎉</div>
          <h3 style={{ margin: '0 0 8px', fontSize: 18, color: 'var(--ink)' }}>Password Updated!</h3>
          <p style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 20, lineHeight: 1.5 }}>
            Your account password has been updated. You can now log in to NewsDesk with your new credentials.
          </p>
          <button
            type="button"
            className="auth-btn-primary"
            style={{ width: '100%' }}
            onClick={() => openModal('login')}
          >
            Sign In Now
          </button>
        </div>
      )}
    </Modal>
  )
}
