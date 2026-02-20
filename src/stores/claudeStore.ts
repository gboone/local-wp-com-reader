import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ClaudeMessage } from '../types/claude'

export type AIProvider = 'claude' | 'ollama'

interface ClaudeState {
  // Persisted
  apiKey: string | null
  model: string
  provider: AIProvider
  ollamaModel: string
  libreChatUrl: string

  // Ephemeral (not persisted)
  panelOpen: boolean
  globalPanelOpen: boolean
  conversations: Record<string, ClaudeMessage[]> // keyed by "{siteId}:{postId}" or "global"

  // Actions
  setApiKey: (key: string | null) => void
  setModel: (model: string) => void
  setProvider: (provider: AIProvider) => void
  setOllamaModel: (model: string) => void
  setLibreChatUrl: (url: string) => void
  setPanelOpen: (open: boolean) => void
  togglePanel: () => void
  setGlobalPanelOpen: (open: boolean) => void
  toggleGlobalPanel: () => void
  getConversation: (postKey: string) => ClaudeMessage[]
  addMessage: (postKey: string, message: ClaudeMessage) => void
  updateLastAssistantMessage: (postKey: string, text: string) => void
  clearConversation: (postKey: string) => void
}

export const useClaudeStore = create<ClaudeState>()(
  persist(
    (set, get) => ({
      apiKey: null,
      model: 'claude-sonnet-4-20250514',
      provider: 'ollama',
      ollamaModel: 'llama3.2',
      libreChatUrl: 'https://chat.a8c.com',
      panelOpen: false,
      globalPanelOpen: false,
      conversations: {},

      setApiKey: (key) => set({ apiKey: key }),
      setModel: (model) => set({ model }),
      setProvider: (provider) => set({ provider }),
      setOllamaModel: (model) => set({ ollamaModel: model }),
      setLibreChatUrl: (url) => set({ libreChatUrl: url }),
      setPanelOpen: (open) => set({ panelOpen: open }),
      togglePanel: () => set((s) => ({ panelOpen: !s.panelOpen })),
      setGlobalPanelOpen: (open) => set({ globalPanelOpen: open }),
      toggleGlobalPanel: () => set((s) => ({ globalPanelOpen: !s.globalPanelOpen })),

      getConversation: (postKey) => {
        return get().conversations[postKey] || []
      },

      addMessage: (postKey, message) =>
        set((s) => ({
          conversations: {
            ...s.conversations,
            [postKey]: [...(s.conversations[postKey] || []), message],
          },
        })),

      updateLastAssistantMessage: (postKey, text) =>
        set((s) => {
          const msgs = [...(s.conversations[postKey] || [])]
          // Find the last assistant message and update its content
          for (let i = msgs.length - 1; i >= 0; i--) {
            if (msgs[i].role === 'assistant') {
              msgs[i] = { ...msgs[i], content: text }
              break
            }
          }
          return {
            conversations: {
              ...s.conversations,
              [postKey]: msgs,
            },
          }
        }),

      clearConversation: (postKey) =>
        set((s) => {
          const { [postKey]: _, ...rest } = s.conversations
          void _
          return { conversations: rest }
        }),
    }),
    {
      name: 'p2-reader-claude',
      // Only persist settings — conversations are ephemeral
      partialize: (state) => ({
        apiKey: state.apiKey,
        model: state.model,
        provider: state.provider,
        ollamaModel: state.ollamaModel,
        libreChatUrl: state.libreChatUrl,
      }),
    }
  )
)
