import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Subscription, SubscriptionGroup } from '../types/app'

interface SubscriptionState {
  subscriptions: Subscription[]
  groups: SubscriptionGroup[]

  // Subscription actions
  subscribe: (site: { ID: number; name: string; URL: string; icon: { img: string } | null }) => void
  unsubscribe: (siteId: number) => void
  isSubscribed: (siteId: number) => boolean
  getSubscribedIds: () => number[]

  // Group actions
  createGroup: (name: string) => string
  renameGroup: (groupId: string, name: string) => void
  deleteGroup: (groupId: string) => void
  toggleGroupCollapsed: (groupId: string) => void
  reorderGroups: (groupIds: string[]) => void

  // Site ↔ group assignment
  assignToGroup: (siteId: number, groupId: string | null) => void
  moveSiteToGroup: (siteId: number, groupId: string | null) => void
  getGroupForSite: (siteId: number) => string | null
  getSitesInGroup: (groupId: string | null) => Subscription[]
}

export const useSubscriptionStore = create<SubscriptionState>()(
  persist(
    (set, get) => ({
      subscriptions: [],
      groups: [],

      subscribe: (site) => {
        const existing = get().subscriptions.find((s) => s.siteId === site.ID)
        if (existing) return

        set((state) => ({
          subscriptions: [
            ...state.subscriptions,
            {
              siteId: site.ID,
              siteName: site.name,
              siteURL: site.URL,
              siteIcon: site.icon?.img ?? null,
              subscribedAt: Date.now(),
              groupId: null,
            },
          ],
        }))
      },

      unsubscribe: (siteId: number) => {
        set((state) => ({
          subscriptions: state.subscriptions.filter((s) => s.siteId !== siteId),
        }))
      },

      isSubscribed: (siteId: number) => {
        return get().subscriptions.some((s) => s.siteId === siteId)
      },

      getSubscribedIds: () => {
        return get().subscriptions.map((s) => s.siteId)
      },

      // Group actions
      createGroup: (name: string) => {
        const id = crypto.randomUUID()
        const maxOrder = get().groups.reduce((max, g) => Math.max(max, g.order), -1)
        set((state) => ({
          groups: [...state.groups, { id, name, order: maxOrder + 1, collapsed: false }],
        }))
        return id
      },

      renameGroup: (groupId: string, name: string) => {
        set((state) => ({
          groups: state.groups.map((g) =>
            g.id === groupId ? { ...g, name } : g
          ),
        }))
      },

      deleteGroup: (groupId: string) => {
        // Move all sites in this group to ungrouped
        set((state) => ({
          groups: state.groups.filter((g) => g.id !== groupId),
          subscriptions: state.subscriptions.map((s) =>
            s.groupId === groupId ? { ...s, groupId: null } : s
          ),
        }))
      },

      toggleGroupCollapsed: (groupId: string) => {
        set((state) => ({
          groups: state.groups.map((g) =>
            g.id === groupId ? { ...g, collapsed: !g.collapsed } : g
          ),
        }))
      },

      reorderGroups: (groupIds: string[]) => {
        set((state) => ({
          groups: state.groups.map((g) => ({
            ...g,
            order: groupIds.indexOf(g.id),
          })),
        }))
      },

      // Site ↔ group assignment
      assignToGroup: (siteId: number, groupId: string | null) => {
        set((state) => ({
          subscriptions: state.subscriptions.map((s) =>
            s.siteId === siteId ? { ...s, groupId } : s
          ),
        }))
      },

      moveSiteToGroup: (siteId: number, groupId: string | null) => {
        get().assignToGroup(siteId, groupId)
      },

      getGroupForSite: (siteId: number) => {
        const sub = get().subscriptions.find((s) => s.siteId === siteId)
        return sub?.groupId ?? null
      },

      getSitesInGroup: (groupId: string | null) => {
        return get().subscriptions.filter((s) => s.groupId === groupId)
      },
    }),
    {
      name: 'p2-reader-subscriptions',
      version: 2,
      migrate: (persisted: unknown, version: number) => {
        const state = persisted as Record<string, unknown>
        if (version < 2) {
          // Migrate subscriptions to include groupId
          const subs = (state.subscriptions || []) as Subscription[]
          return {
            ...state,
            subscriptions: subs.map((s) => ({
              ...s,
              groupId: s.groupId ?? null,
            })),
            groups: (state.groups || []) as SubscriptionGroup[],
          }
        }
        return state as unknown as SubscriptionState
      },
    }
  )
)
