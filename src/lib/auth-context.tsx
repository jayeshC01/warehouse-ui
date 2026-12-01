import { useQueryClient } from '@tanstack/react-query'
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { apiRequest, onUnauthorized, tokenStore } from './api-client'
import { AuthContext, type AuthState, type User } from './use-auth'

type LoginResponse = { token: string; expiresAt: string; user: User }

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => tokenStore.get() !== null)
  const [notice, setNotice] = useState<string | null>(null)

  const signOutLocally = useCallback(() => {
    tokenStore.clear()
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  useEffect(() => {
    onUnauthorized((error) => {
      signOutLocally()
      setNotice(error.message)
    })
    return () => onUnauthorized(null)
  }, [signOutLocally])

  // Restore the session after a page reload
  useEffect(() => {
    if (!tokenStore.get()) return
    apiRequest<User>('/api/auth/me/')
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (username: string, password: string) => {
    tokenStore.clear()
    const response = await apiRequest<LoginResponse>('/api/auth/login/', {
      method: 'POST',
      body: { username, password },
    })
    tokenStore.set(response.token)
    setNotice(null)
    setUser(response.user)
  }, [])

  const logout = useCallback(async () => {
    await apiRequest('/api/auth/logout/', { method: 'POST' }).catch(() => undefined)
    signOutLocally()
  }, [signOutLocally])

  const value = useMemo<AuthState>(
    () => ({ user, loading, notice, login, logout }),
    [user, loading, notice, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
