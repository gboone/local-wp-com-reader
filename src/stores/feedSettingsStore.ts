import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface MutedPattern {
  id: string
  pattern: string
  isRegex: boolean
}

interface FeedSettingsState {
  mutedPatterns: MutedPattern[]
  addMutedPattern: (pattern: string, isRegex: boolean) => void
  removeMutedPattern: (id: string) => void
}

export const useFeedSettingsStore = create<FeedSettingsState>()(
  persist(
    (set) => ({
      mutedPatterns: [],

      addMutedPattern: (pattern, isRegex) =>
        set((state) => ({
          mutedPatterns: [
            ...state.mutedPatterns,
            { id: crypto.randomUUID(), pattern, isRegex },
          ],
        })),

      removeMutedPattern: (id) =>
        set((state) => ({
          mutedPatterns: state.mutedPatterns.filter((p) => p.id !== id),
        })),
    }),
    { name: 'p2-reader-feed-settings' }
  )
)
