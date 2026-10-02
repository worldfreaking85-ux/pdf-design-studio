import { create } from 'zustand'
import { loadJson, saveJson } from '@/lib/storage'
import { toast } from '@/store/uiStore'
import type { AuthModalType, LoginCredentials, RegisterCredentials, User } from '../types/authTypes'

const STORAGE_KEY = 'newsdesk-auth-user'

const DEFAULT_USER: User = {
  id: 'usr_default',
  name: 'Ravi Kumar',
  initials: 'RK',
  email: 'ravi@newsdesk.in',
  role: 'Chief Editor'
}

interface AuthState {
  user: User | null
  modal: AuthModalType
  isAuthenticated: boolean
  openModal: (type: AuthModalType) => void
  closeModal: () => void
  login: (creds: LoginCredentials) => Promise<boolean>
  register: (creds: RegisterCredentials) => Promise<boolean>
  logout: () => void
  updateProfile: (patch: Partial<User>) => void
}

export const useAuth = create<AuthState>()((set, get) => ({
  user: loadJson<User>(STORAGE_KEY, DEFAULT_USER),
  modal: 'none',
  isAuthenticated: !!loadJson<User>(STORAGE_KEY, DEFAULT_USER),

  openModal: (modal) => set({ modal }),
  closeModal: () => set({ modal: 'none' }),

  login: async (creds) => {
    const initials = creds.email.slice(0, 2).toUpperCase()
    const name = creds.email.split('@')[0] ?? 'User'
    const user: User = {
      id: `usr_${Date.now()}`,
      name: name.charAt(0).toUpperCase() + name.slice(1),
      initials,
      email: creds.email,
      role: 'Editor'
    }
    set({ user, isAuthenticated: true, modal: 'none' })
    saveJson(STORAGE_KEY, user)
    toast(`Welcome back, ${user.name}!`)
    return true
  },

  register: async (creds) => {
    const initials = creds.name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2) || 'U'
    const user: User = {
      id: `usr_${Date.now()}`,
      name: creds.name,
      initials,
      email: creds.email,
      role: 'Editor'
    }
    set({ user, isAuthenticated: true, modal: 'none' })
    saveJson(STORAGE_KEY, user)
    toast(`Account created for ${user.name}!`)
    return true
  },

  logout: () => {
    set({ user: null, isAuthenticated: false, modal: 'none' })
    saveJson(STORAGE_KEY, null)
    toast('Logged out successfully')
  },

  updateProfile: (patch) => {
    const current = get().user
    if (!current) return
    const updated = { ...current, ...patch }
    set({ user: updated })
    saveJson(STORAGE_KEY, updated)
    toast('Profile updated')
  }
}))
