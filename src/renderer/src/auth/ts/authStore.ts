import { create } from 'zustand'
import { saveJson } from '@/lib/storage'
import { toast } from '@/store/uiStore'
import { SUPABASE_URL, SUPABASE_ANON_KEY, LOCAL_API } from './supabaseAuth'
import type { AuthModalType, AuthView, AppScreen, LoginCredentials, RegisterCredentials, User } from '../types/authTypes'

const SESSION_STORAGE_KEY = 'newsdesk-auth-user'
const ACCOUNTS_STORAGE_KEY = 'newsdesk-registered-accounts'

export interface RegisteredAccount {
  id: string
  name: string
  email: string
  password: string
  role: string
  publication: string
  initials: string
}

export const DEFAULT_USER: User = {
  id: 'usr_default',
  name: 'Ravi Kumar',
  initials: 'RK',
  email: 'ravi@newsdesk.in',
  role: 'Editorial Director',
  publication: 'The NewsDesk'
}

const DEFAULT_ACCOUNTS: RegisteredAccount[] = [
  {
    id: 'usr_default',
    name: 'Ravi Kumar',
    email: 'ravi@newsdesk.in',
    password: 'password123',
    role: 'Editorial Director',
    publication: 'The NewsDesk',
    initials: 'RK'
  }
]

export function getStoredAccounts(): RegisteredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_STORAGE_KEY)
    if (!raw) return DEFAULT_ACCOUNTS
    const parsed = JSON.parse(raw) as RegisteredAccount[]
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_ACCOUNTS
  } catch {
    return DEFAULT_ACCOUNTS
  }
}

export function saveStoredAccounts(accounts: RegisteredAccount[]): void {
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts))
  } catch {
    // Ignore storage issues
  }
}

export function updateStoredAccountPassword(email: string, newPassword: string): void {
  const cleanEmail = email.trim().toLowerCase()
  const accounts = getStoredAccounts()
  let found = false
  for (const acc of accounts) {
    if (acc.email.toLowerCase() === cleanEmail) {
      acc.password = newPassword
      found = true
    }
  }
  if (!found) {
    const name = cleanEmail.split('@')[0] || 'User'
    accounts.push({
      id: `usr_${Date.now()}`,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      email: cleanEmail,
      password: newPassword,
      role: 'Chief Editor',
      publication: 'ది న్యూస్‌డెస్క్',
      initials: cleanEmail.slice(0, 2).toUpperCase()
    })
  }
  saveStoredAccounts(accounts)
}

interface AuthState {
  user: User | null
  modal: AuthModalType
  isAuthenticated: boolean
  authView: AuthView
  activeScreen: AppScreen
  setAuthView: (view: AuthView) => void
  setActiveScreen: (screen: AppScreen) => void
  openModal: (type: AuthModalType) => void
  closeModal: () => void
  login: (creds: LoginCredentials) => Promise<boolean>
  loginWithGoogle: () => Promise<boolean>
  register: (creds: RegisterCredentials) => Promise<boolean>
  logout: () => void
  updateProfile: (patch: Partial<User>) => void
}

function getInitialUser(): User | null {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && parsed.id) {
      return parsed as User
    }
    return null
  } catch {
    return null
  }
}

const initialUser = getInitialUser()

export const useAuth = create<AuthState>()((set, get) => ({
  user: initialUser,
  modal: 'none',
  isAuthenticated: !!initialUser,
  authView: 'landing',
  activeScreen: 'dashboard',

  setAuthView: (authView) => set({ authView }),
  setActiveScreen: (activeScreen) => set({ activeScreen }),
  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: 'none' }),

  login: async (creds) => {
    const cleanEmail = creds.email.trim().toLowerCase()
    const password = (creds.password || '').trim()

    // 1. Try local backend verification if server is running
    try {
      const res = await fetch(`${LOCAL_API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
        signal: AbortSignal.timeout(2000)
      })
      if (res.status === 401) {
        toast('Invalid email or password. Please verify and try again.')
        return false
      }
      if (res.ok) {
        const data = await res.json()
        const user: User = {
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          role: data.user.role || 'Editorial Director',
          publication: 'The NewsDesk',
          initials: data.user.initials || cleanEmail.slice(0, 2).toUpperCase()
        }
        set({ user, isAuthenticated: true, activeScreen: 'dashboard', modal: 'none', authView: 'landing' })
        if (creds.rememberMe) saveJson(SESSION_STORAGE_KEY, user)
        toast(`Welcome back, ${user.name}!`)
        return true
      }
    } catch {
      // Backend not running; proceed to Supabase & local account validation
    }

    // 2. Validate against stored registered accounts
    const accounts = getStoredAccounts()
    const match = accounts.find((a) => a.email.toLowerCase() === cleanEmail)

    if (match) {
      if (match.password !== password) {
        toast('Invalid password. Please enter the correct password.')
        return false
      }
      const user: User = {
        id: match.id,
        name: match.name,
        email: match.email,
        role: match.role || 'Editorial Director',
        publication: match.publication || 'The NewsDesk',
        initials: match.initials
      }
      set({ user, isAuthenticated: true, activeScreen: 'dashboard', modal: 'none', authView: 'landing' })
      if (creds.rememberMe) saveJson(SESSION_STORAGE_KEY, user)
      toast(`Welcome back, ${user.name}!`)
      return true
    }

    // 3. Demo / default account fallback check
    if (cleanEmail === DEFAULT_USER.email) {
      if (password !== 'password123' && password !== 'demoPassword2027') {
        toast('Invalid password for default user.')
        return false
      }
      set({ user: DEFAULT_USER, isAuthenticated: true, activeScreen: 'dashboard', modal: 'none', authView: 'landing' })
      if (creds.rememberMe) saveJson(SESSION_STORAGE_KEY, DEFAULT_USER)
      toast(`Welcome back, ${DEFAULT_USER.name}!`)
      return true
    }

    // 4. Try Supabase direct authentication
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_ANON_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email: cleanEmail, password }),
        signal: AbortSignal.timeout(3000)
      })
      if (res.ok) {
        const data = await res.json()
        const name = (data.user?.user_metadata?.name as string) || cleanEmail.split('@')[0] || 'User'
        const user: User = {
          id: data.user?.id || `usr_${Date.now()}`,
          name: name.charAt(0).toUpperCase() + name.slice(1),
          email: cleanEmail,
          role: 'Editorial Director',
          publication: 'The NewsDesk',
          initials: cleanEmail.slice(0, 2).toUpperCase()
        }
        set({ user, isAuthenticated: true, activeScreen: 'dashboard', modal: 'none', authView: 'landing' })
        if (creds.rememberMe) saveJson(SESSION_STORAGE_KEY, user)
        toast(`Welcome, ${user.name}!`)
        return true
      }
      if (res.status === 400) {
        toast('Invalid email or password.')
        return false
      }
    } catch {
      // Offline fallback check failed
    }

    toast('Account not found. Please register first.')
    return false
  },

  loginWithGoogle: async () => {
    // Initiate real Supabase Google OAuth
    try {
      const res = await fetch(`${SUPABASE_URL}/auth/v1/authorize?provider=google`, {
        headers: { apikey: SUPABASE_ANON_KEY },
        signal: AbortSignal.timeout(3000)
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (data.msg?.includes('not enabled') || data.code === 400) {
          toast('Google Sign-in is not enabled in your Supabase project dashboard yet. Please sign in with email and password.')
          return false
        }
      }
      // If enabled, open Google OAuth URL
      window.location.href = `${SUPABASE_URL}/auth/v1/authorize?provider=google`
      return true
    } catch {
      toast('Google Sign-in requires enabling Google Provider in Supabase Dashboard. Please sign in with email & password.')
      return false
    }
  },

  register: async (creds) => {
    const cleanEmail = creds.email.trim().toLowerCase()
    const cleanName = creds.name.trim()
    const password = (creds.password || '').trim()

    // 1. Check if email is already registered locally
    const accounts = getStoredAccounts()
    const existing = accounts.find((a) => a.email.toLowerCase() === cleanEmail)
    if (existing) {
      toast('An account with this email already exists. Please sign in.')
      set({ authView: 'login', modal: 'login' })
      return false
    }

    const initials =
      cleanName
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2) || cleanEmail.slice(0, 2).toUpperCase()

    const newAccount: RegisteredAccount = {
      id: `usr_${Date.now()}`,
      name: cleanName,
      email: cleanEmail,
      password,
      role: creds.role || 'Chief Editor',
      publication: creds.publication || 'ది న్యూస్‌డెస్క్',
      initials
    }

    // 2. Persist to registered accounts store
    accounts.push(newAccount)
    saveStoredAccounts(accounts)

    // 3. Asynchronously register with backend & Supabase Cloud
    void (async () => {
      try {
        await fetch(`${LOCAL_API}/api/auth/register`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: cleanName, email: cleanEmail, password }),
          signal: AbortSignal.timeout(3000)
        })
      } catch {
        // Continue
      }
      try {
        await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_ANON_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email: cleanEmail, password, data: { name: cleanName } }),
          signal: AbortSignal.timeout(3000)
        })
      } catch {
        // Continue
      }
    })()

    // 4. CRITICAL FIX: Do NOT automatically log in and open the tool!
    // Instead, switch to login page and ask the user to sign in with their new credentials.
    set({ authView: 'login', modal: 'login', isAuthenticated: false, user: null })
    toast(`Account registered for ${cleanName}! Please sign in with your email and password.`)
    return true
  },

  logout: () => {
    set({ user: null, isAuthenticated: false, activeScreen: 'dashboard', modal: 'none', authView: 'landing' })
    saveJson(SESSION_STORAGE_KEY, null)
    toast('Logged out successfully')
  },

  updateProfile: (patch) => {
    const current = get().user
    if (!current) return
    const updated = { ...current, ...patch }
    set({ user: updated })
    saveJson(SESSION_STORAGE_KEY, updated)
    toast('Profile updated')
  }
}))
