import { createContext, useContext } from 'react'

export type Role = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN'

export type User = {
  id: string
  username: string
  role: Role
  status: 'ACTIVE' | 'BLOCKED'
}

export type AuthState = {
  user: User | null
  loading: boolean
  /** Why the user was signed out without asking, e.g. session expired. */
  notice: string | null
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: 'Admin',
  AUDITOR: 'Auditor',
  TECHNICIAN: 'Technician',
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside AuthProvider')
  return auth
}
