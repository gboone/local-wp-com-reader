import { useEffect } from 'react'
import { useAuthStore } from '../stores/authStore'
import { fetchMe } from '../api/sites'
import { getAuthUrl } from '../api/auth'

export function useAuth() {
  const { token, isExpired, clearAuth, setUser, displayName, username, avatarUrl, userId } = useAuthStore()

  const isAuthenticated = Boolean(token) && !isExpired()

  useEffect(() => {
    if (isAuthenticated && !userId) {
      fetchMe()
        .then((me) => setUser(me))
        .catch(console.error)
    }
  }, [isAuthenticated, userId, setUser])

  const login = () => {
    window.location.href = getAuthUrl()
  }

  const logout = () => {
    clearAuth()
  }

  return {
    isAuthenticated,
    login,
    logout,
    user: isAuthenticated
      ? { id: userId, displayName, username, avatarUrl }
      : null,
  }
}
