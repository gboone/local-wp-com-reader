import { useMemo, useCallback } from 'react'
import { useQueries, useQueryClient } from '@tanstack/react-query'
import { useSubscriptionStore } from '../stores/subscriptionStore'
import { getReadStatesForSite } from '../lib/db'
import type { WPPost } from '../types/wordpress'

export function useUnreadCounts() {
  const subscriptions = useSubscriptionStore((s) => s.subscriptions)
  const getSitesInGroup = useSubscriptionStore((s) => s.getSitesInGroup)
  const queryClient = useQueryClient()

  const readStateQueries = useQueries({
    queries: subscriptions.map((sub) => ({
      queryKey: ['readState', sub.siteId],
      queryFn: () => getReadStatesForSite(sub.siteId),
      staleTime: 30 * 1000,
      refetchInterval: 30 * 1000,
    })),
  })

  const unreadCounts = useMemo(() => {
    const counts = new Map<number, number>()

    for (let i = 0; i < subscriptions.length; i++) {
      const sub = subscriptions[i]
      const readQuery = readStateQueries[i]
      if (!readQuery.data) continue

      // Get posts from the react-query cache
      const cachedData = queryClient.getQueryData<{
        posts: WPPost[]
      }>(['posts', sub.siteId])

      if (!cachedData?.posts) {
        counts.set(sub.siteId, 0)
        continue
      }

      const readPostIds = readQuery.data
      const unread = cachedData.posts.filter((p) => !readPostIds.has(p.ID)).length
      counts.set(sub.siteId, unread)
    }

    return counts
  }, [subscriptions, readStateQueries, queryClient])

  const totalUnread = useMemo(() => {
    let total = 0
    for (const count of unreadCounts.values()) {
      total += count
    }
    return total
  }, [unreadCounts])

  const groupUnreadCount = useCallback(
    (groupId: string) => {
      const sites = getSitesInGroup(groupId)
      let total = 0
      for (const site of sites) {
        total += unreadCounts.get(site.siteId) ?? 0
      }
      return total
    },
    [getSitesInGroup, unreadCounts]
  )

  return { unreadCounts, totalUnread, groupUnreadCount }
}
