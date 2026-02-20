import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RegexNotificationPattern } from '../types/app'

interface NotificationState {
  patterns: RegexNotificationPattern[]
  lastChecked: number
  unreadCount: number
  notificationsEnabled: boolean

  addPattern: (pattern: Omit<RegexNotificationPattern, 'id'>) => void
  removePattern: (id: string) => void
  updatePattern: (id: string, updates: Partial<RegexNotificationPattern>) => void
  togglePattern: (id: string) => void
  setLastChecked: (timestamp: number) => void
  setUnreadCount: (count: number) => void
  setNotificationsEnabled: (enabled: boolean) => void
}

export const useNotificationStore = create<NotificationState>()(
  persist(
    (set, get) => ({
      patterns: [],
      lastChecked: 0,
      unreadCount: 0,
      notificationsEnabled: false,

      addPattern: (pattern) => {
        const id = crypto.randomUUID()
        set((state) => ({
          patterns: [...state.patterns, { ...pattern, id }],
        }))
      },

      removePattern: (id) => {
        set((state) => ({
          patterns: state.patterns.filter((p) => p.id !== id),
        }))
      },

      updatePattern: (id, updates) => {
        set((state) => ({
          patterns: state.patterns.map((p) =>
            p.id === id ? { ...p, ...updates } : p
          ),
        }))
      },

      togglePattern: (id) => {
        const pattern = get().patterns.find((p) => p.id === id)
        if (pattern) {
          set((state) => ({
            patterns: state.patterns.map((p) =>
              p.id === id ? { ...p, enabled: !p.enabled } : p
            ),
          }))
        }
      },

      setLastChecked: (timestamp) => set({ lastChecked: timestamp }),
      setUnreadCount: (count) => set({ unreadCount: count }),
      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
    }),
    {
      name: 'p2-reader-notifications',
    }
  )
)
