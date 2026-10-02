export interface BackendUser {
  id: string
  name: string
  email: string
  role?: string
  avatarUrl?: string
  token?: string
  createdAt: string
}

export interface AuthSession {
  currentUser: BackendUser | null
  token: string | null
}
