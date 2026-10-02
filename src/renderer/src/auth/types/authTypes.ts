export interface User {
  id: string
  name: string
  initials: string
  email: string
  role?: string
  avatarUrl?: string
}

export interface LoginCredentials {
  email: string
  password?: string
  rememberMe?: boolean
}

export interface RegisterCredentials {
  name: string
  email: string
  password?: string
  confirmPassword?: string
}

export interface ResetPasswordRequest {
  email: string
}

export type AuthModalType = 'none' | 'login' | 'register' | 'forgot-password' | 'profile'
