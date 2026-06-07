/**
 * AuthContext.jsx
 * ----------------
 * Global auth state backed by the real Flask backend.
 * Token stored in localStorage as a simple string.
 */
import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const AuthContext   = createContext(null)
const SESSION_KEY   = 'foodbridge_v2_user'

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  // Hydrate from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(SESSION_KEY)
      if (stored) setUser(JSON.parse(stored))
    } catch { localStorage.removeItem(SESSION_KEY) }
    finally   { setLoading(false) }
  }, [])

  /** Call after successful /auth/login or /auth/signup */
  const login = useCallback((userData) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(userData))
    setUser(userData)
    return userData
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(SESSION_KEY)
    setUser(null)
  }, [])

  const updateUser = useCallback((patch) => {
    setUser(prev => {
      const updated = { ...prev, ...patch }
      localStorage.setItem(SESSION_KEY, JSON.stringify(updated))
      return updated
    })
  }, [])

  return (
    <AuthContext.Provider value={{
      user, loading,
      isAuthenticated: !!user,
      role: user?.role ?? null,
      login, logout, updateUser,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be inside <AuthProvider>')
  return ctx
}
export default AuthContext
