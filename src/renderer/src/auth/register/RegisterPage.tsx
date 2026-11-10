import { useState, type FormEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useAuth } from '../ts/authStore'
import './RegisterPage.css'

const GoogleIcon = () => (
  <svg className="google-icon-svg" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
    />
    <path
      fill="#34A853"
      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
    />
    <path
      fill="#FBBC05"
      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
    />
    <path
      fill="#EA4335"
      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
    />
  </svg>
)

export function RegisterPage() {
  const register = useAuth((s) => s.register)
  const loginWithGoogle = useAuth((s) => s.loginWithGoogle)
  const setAuthView = useAuth((s) => s.setAuthView)

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleGoogleAuth = async () => {
    setLoading(true)
    setError(null)
    try {
      await loginWithGoogle()
    } catch {
      setError('Unable to authenticate with Google. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) {
      setError('Please provide your full name.')
      return
    }
    if (!email.trim()) {
      setError('Please enter a valid work email.')
      return
    }
    if (password.length < 6) {
      setError('Password must contain at least 6 characters.')
      return
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match. Please re-check.')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const ok = await register({
        name: name.trim(),
        email: email.trim(),
        password: password.trim()
      })
      if (!ok) {
        setError('Registration could not be completed. Please try again.')
      }
    } catch {
      setError('Unable to register. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page-wrap">
      <div className="register-card-container">
        {/* Left Side: Registration Form */}
        <div className="register-form-side">
          <div>
            <div className="auth-header-bar">
              <button
                type="button"
                className="back-home-btn"
                onClick={() => setAuthView('landing')}
                title="Back to Landing Page"
              >
                ← Back to home
              </button>
              <div className="auth-brand-badge">
                <Icon name="spark" size={13} />
                <span>NEW PUBLICATION</span>
              </div>
            </div>

            <div className="auth-title-area">
              <div className="auth-newspaper-tag">REGISTER</div>
              <h1 className="auth-main-heading">Register</h1>
              <p className="auth-sub-heading">
                Set up your publication profile and access AI-driven broadsheet tools.
              </p>
            </div>

            {error && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  color: '#dc2626',
                  fontSize: '12px',
                  fontWeight: 600,
                  marginBottom: '10px'
                }}
              >
                {error}
              </div>
            )}

            {/* Google OAuth Button */}
            <button
              type="button"
              className="btn-google-auth"
              onClick={handleGoogleAuth}
              disabled={loading}
            >
              <GoogleIcon />
              <span>Continue with Google</span>
            </button>

            <div className="auth-divider-line" style={{ margin: '14px 0 10px 0' }}>
              <span className="auth-divider-text">or continue with email</span>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              {/* Row 1: Full Name and Email Address */}
              <div className="register-grid-2">
                <div className="auth-field-group">
                  <label className="auth-label" htmlFor="reg-name">
                    <span>Full name</span>
                  </label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <Icon name="user" size={15} />
                    </span>
                    <input
                      id="reg-name"
                      type="text"
                      className="auth-input"
                      placeholder="Enter full name"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value)
                        setError(null)
                      }}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field-group">
                  <label className="auth-label" htmlFor="reg-email">
                    <span>Email address</span>
                  </label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <Icon name="user" size={15} />
                    </span>
                    <input
                      id="reg-email"
                      type="email"
                      className="auth-input"
                      placeholder="Enter email address"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value)
                        setError(null)
                      }}
                      autoComplete="email"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Row 2: Password and Confirm */}
              <div className="register-grid-2">
                <div className="auth-field-group">
                  <label className="auth-label" htmlFor="reg-pass">
                    <span>Password</span>
                  </label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <Icon name="lock" size={15} />
                    </span>
                    <input
                      id="reg-pass"
                      type={showPassword ? 'text' : 'password'}
                      className="auth-input"
                      placeholder="Enter password"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        setError(null)
                      }}
                      required
                    />
                  </div>
                </div>

                <div className="auth-field-group">
                  <label className="auth-label" htmlFor="reg-confirm">
                    <span>Confirm password</span>
                  </label>
                  <div className="auth-input-wrapper">
                    <span className="auth-input-icon">
                      <Icon name="lock" size={15} />
                    </span>
                    <input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      className="auth-input"
                      placeholder="Confirm password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value)
                        setError(null)
                      }}
                      required
                    />
                    <button
                      type="button"
                      className="auth-input-toggle"
                      onClick={() => setShowPassword((s) => !s)}
                      title={showPassword ? 'Hide password' : 'Show password'}
                    >
                      <Icon name={showPassword ? 'eyeOff' : 'eye'} size={15} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="terms-note">
                By creating an account, you agree to the NewsDesk terms of service and privacy policy.
              </div>

              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading ? 'Registering...' : 'Register'}
              </button>
            </form>
          </div>

          <div className="auth-switch-prompt">
            <span>Already have an account?</span>
            <button
              type="button"
              className="auth-switch-link"
              onClick={() => setAuthView('login')}
            >
              Sign in
            </button>
          </div>
        </div>

        {/* Right Side: Editorial Showcase */}
        <div className="auth-showcase-side">
          <div className="showcase-masthead">
            <div className="showcase-newspaper-logo">NewsDesk AI</div>
            <div className="showcase-tagline">Real-Time Broadsheet Publishing Suite</div>
          </div>

          <div className="showcase-mockup-paper">
            <div className="mockup-header-row">
              <span className="mockup-paper-name">DAILY CHRONICLE</span>
              <span className="mockup-edition-date">INAUGURAL ISSUE • PRESS READY</span>
            </div>
            <div className="mockup-lead-headline">
              Production Workflow Reimagined: Automated AI Broadsheets
            </div>
            <div className="mockup-two-columns">
              <div className="mockup-lead-box">
                Editor: {name || 'News Editor'}
                <br />
                Role: Chief Editor
              </div>
              <div>
                Multi-column flow, datelines, syllable justification, and pastel box callouts ready for print.
              </div>
            </div>
          </div>

          <div className="showcase-features-list">
            <div className="showcase-feature-item">
              <span className="showcase-feature-icon">✓</span>
              <span>Unlimited broadsheet & tabloid editions</span>
            </div>
            <div className="showcase-feature-item">
              <span className="showcase-feature-icon">✓</span>
              <span>Classic Indian languages & English unicode fonts</span>
            </div>
            <div className="showcase-feature-item">
              <span className="showcase-feature-icon">✓</span>
              <span>Shape masking & dynamic photo frames</span>
            </div>
            <div className="showcase-feature-item">
              <span className="showcase-feature-icon">✓</span>
              <span>High-resolution vector PDF export</span>
            </div>
          </div>

          <div className="showcase-footer-quote">
            “Your news and creative vision — transformed into print-ready broadsheets in minutes.”
          </div>
        </div>
      </div>
    </div>
  )
}
