import { useState, type FormEvent } from 'react'
import { Icon } from '@/components/ui/Icon'
import { useAuth, DEFAULT_USER } from '../ts/authStore'
import './LoginPage.css'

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

export function LoginPage() {
  const login = useAuth((s) => s.login)
  const loginWithGoogle = useAuth((s) => s.loginWithGoogle)
  const setAuthView = useAuth((s) => s.setAuthView)
  const openModal = useAuth((s) => s.openModal)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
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
    if (!email.trim()) {
      setError('Please enter your email address.')
      return
    }
    if (!password.trim()) {
      setError('Please enter your password.')
      return
    }

    setLoading(true)
    setError(null)
    try {
      const ok = await login({ email: email.trim(), password: password.trim(), rememberMe })
      if (!ok) {
        setError('Invalid credentials. Please verify and try again.')
      }
    } catch {
      setError('Unable to sign in. Please check your connection.')
    } finally {
      setLoading(false)
    }
  }

  const handleDemoLogin = async () => {
    setLoading(true)
    setError(null)
    await login({
      email: DEFAULT_USER.email,
      password: 'demoPassword2027',
      rememberMe: true
    })
    setLoading(false)
  }

  return (
    <div className="auth-page-wrap">
      <div className="auth-card-container">
        {/* Left Side: Editorial Form */}
        <div className="auth-form-side">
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
                <Icon name="spark" size={14} />
                <span>AI STUDIO</span>
              </div>
            </div>

            <div className="auth-title-area">
              <div className="auth-newspaper-tag">EDITORIAL ACCESS</div>
              <h1 className="auth-main-heading">Sign In</h1>
              <p className="auth-sub-heading">
                Enter your credentials to manage your publications and broadsheet layouts.
              </p>
            </div>

            {error && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  color: '#dc2626',
                  fontSize: '13px',
                  fontWeight: 600,
                  marginBottom: '18px'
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

            <div className="auth-divider-line" style={{ margin: '14px 0 12px 0' }}>
              <span className="auth-divider-text">or continue with email</span>
            </div>

            <form className="auth-form" onSubmit={handleSubmit}>
              <div className="auth-field-group">
                <label className="auth-label" htmlFor="login-email">
                  <span>Email address</span>
                </label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon">
                    <Icon name="user" size={16} />
                  </span>
                  <input
                    id="login-email"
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

              <div className="auth-field-group">
                <label className="auth-label" htmlFor="login-password">
                  <span>Password</span>
                </label>
                <div className="auth-input-wrapper">
                  <span className="auth-input-icon">
                    <Icon name="lock" size={16} />
                  </span>
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    className="auth-input"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value)
                      setError(null)
                    }}
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="auth-input-toggle"
                    onClick={() => setShowPassword((s) => !s)}
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <Icon name={showPassword ? 'eyeOff' : 'eye'} size={16} />
                  </button>
                </div>
              </div>

              <div className="auth-row-options">
                <label className="auth-remember-check">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>
                <button
                  type="button"
                  className="auth-forgot-link"
                  onClick={() => openModal('forgot-password')}
                >
                  Forgot password?
                </button>
              </div>

              <button type="submit" className="auth-submit-btn" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In to Workspace →'}
              </button>

              <div className="auth-divider-line">
                <span className="auth-divider-text">or</span>
              </div>

              <button
                type="button"
                className="auth-demo-btn"
                onClick={handleDemoLogin}
                disabled={loading}
              >
                <Icon name="spark" size={15} />
                <span>One-Click Demo Editor Access</span>
              </button>
            </form>
          </div>

          <div className="auth-switch-prompt">
            <span>Don't have an account?</span>
            <button
              type="button"
              className="auth-switch-link"
              onClick={() => setAuthView('register')}
            >
              Register
            </button>
          </div>
        </div>

        {/* Right Side: Editorial Newspaper Showcase */}
        <div className="auth-showcase-side">
          <div className="showcase-masthead">
            <div className="showcase-newspaper-logo">NewsDesk AI</div>
            <div className="showcase-tagline">Intelligent Broadsheet Publishing Platform</div>
          </div>

          <div className="showcase-mockup-paper">
            <div className="mockup-header-row">
              <span className="mockup-paper-name">THE DAILY CHRONICLE</span>
              <span className="mockup-edition-date">EDITION 14 • HYDERABAD</span>
            </div>
            <div className="mockup-lead-headline">
              Next-Gen AI Publishing: Assemble Full Broadsheets in Minutes
            </div>
            <div className="mockup-two-columns">
              <div className="mockup-lead-box">
                Lead Story: Automated column balance, datelines, and pastel callouts ready for commercial printing.
              </div>
              <div>
                Zero-width syllable justification and circular image masking for production-grade offset print quality.
              </div>
            </div>
          </div>

          <div className="showcase-features-list">
            <div className="showcase-feature-item">
              <span className="showcase-feature-icon">✓</span>
              <span>Automated Multi-Column Layout Engine</span>
            </div>
            <div className="showcase-feature-item">
              <span className="showcase-feature-icon">✓</span>
              <span>Syllable-Aware Zero-Gap Text Justification</span>
            </div>
            <div className="showcase-feature-item">
              <span className="showcase-feature-icon">✓</span>
              <span>300+ DPI Vector Broadsheet PDF Export</span>
            </div>
          </div>

          <div className="showcase-footer-quote">
            “From wire report to printing press in minutes — complete editorial control at your fingertips.”
          </div>
        </div>
      </div>
    </div>
  )
}
