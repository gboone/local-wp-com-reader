import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AuthState {
  token: string | null
  tokenExpiry: number | null
  userId: number | null
  displayName: string | null
  username: string | null
  avatarUrl: string | null
  setAuth: (token: string, expiresIn: number) => void
  setUser: (user: { ID: number; display_name: string; username: string; avatar_URL: string }) => void
  clearAuth: () => void
  isExpired: () => boolean
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      token: null,
      tokenExpiry: null,
      userId: null,
      displayName: null,
      username: null,
      avatarUrl: null,

      setAuth: (token: string, expiresIn: number) => {
        set({
          token,
          tokenExpiry: Date.now() + expiresIn * 1000,
        })
      },

      setUser: (user) => {
        set({
          userId: user.ID,
          displayName: user.display_name,
          username: user.username,
          avatarUrl: user.avatar_URL,
        })
      },

      clearAuth: () => {
        set({
          token: null,
          tokenExpiry: null,
          userId: null,
          displayName: null,
          username: null,
          avatarUrl: null,
        })
      },

      isExpired: () => {
        const { tokenExpiry } = get()
        if (!tokenExpiry) return true
        return Date.now() > tokenExpiry
      },
    }),
    {
      name: 'p2-reader-auth',
    }
  )
)
