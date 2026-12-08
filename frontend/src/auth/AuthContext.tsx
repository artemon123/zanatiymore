import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { authApi, usersApi } from '../api/endpoints'
import { clearTokens, getAccessToken, setTokens } from '../api/client'
import type { UserResponse } from '../api/types'

interface AuthState {
  user: UserResponse | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (body: Record<string, unknown>) => Promise<void>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserResponse | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (getAccessToken()) {
      usersApi
        .me()
        .then(setUser)
        .catch(() => {
          clearTokens()
          setUser(null)
        })
        .finally(() => setLoading(false))
    } else {
      setLoading(false)
    }
  }, [])

  async function login(email: string, password: string) {
    const tokens = await authApi.login({ email, password })
    setTokens(tokens.accessToken, tokens.refreshToken)
    const me = await usersApi.me()
    setUser(me)
  }

  async function register(body: Record<string, unknown>) {
    await authApi.register(body)
    await login(body.email as string, body.password as string)
  }

  async function logout() {
    try {
      await authApi.logout(localStorage.getItem('zanatiymore.refresh'))
    } catch {
      /* ignore */
    }
    clearTokens()
    setUser(null)
  }

  async function refreshUser() {
    const me = await usersApi.me()
    setUser(me)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
