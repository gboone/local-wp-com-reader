import { useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useSubscriptionStore } from '../stores/subscriptionStore'
import { markPostsReadBatch } from '../lib/db'
import type { WPPost } from '../types/wordpress'

/**
 * Hook for bulk mark-as-read operations with instant cache invalidation.
 *
 * IMPORTANT: This pulls post IDs from the React Query cache (['posts', siteId])
 * rather than IndexedDB, because the React Query cache is the source of truth
 * for unread count computation (see useUnreadCounts.ts). The IndexedDB posts
 * cache may be stale or have different site_ID keys, causing mark-as-read to
 * miss posts.
 */
export function useMarkAsRead() {
  const queryClient = useQueryClient()
  const subscriptions = useSubscriptionStore((s) => s.subscriptions)
  const getSitesInGroup = useSubscriptionStore((s) => s.getSitesInGroup)

  const invalidateReadState = useCallback(
    (siteIds: number[]) => {
      for (const siteId of siteIds) {
        queryClient.invalidateQueries({ queryKey: ['readState', siteId] })
      }
    },
    [queryClient]
  )

  /** Get all post IDs for a site from React Query cache */
  const getPostIdsFromCache = useCallback(
    (siteId: number): Array<{ siteId: number; postId: number }> => {
      const cachedData = queryClient.getQueryData<{
        posts: WPPost[]
      }>(['posts', siteId])

      if (!cachedData?.posts) return []
      return cachedData.posts.map((p) => ({ siteId, postId: p.ID }))
    },
    [queryClient]
  )

  /** Mark all posts for a single site as read */
  const markSiteRead = useCallback(
    async (siteId: number) => {
      const items = getPostIdsFromCache(siteId)
      if (items.length > 0) {
        await markPostsReadBatch(items)
      }
      invalidateReadState([siteId])
    },
    [getPostIdsFromCache, invalidateReadState]
  )

  /** Mark all posts for all sites in a group as read */
  const markGroupRead = useCallback(
    async (groupId: string) => {
      const sites = getSitesInGroup(groupId)
      const allItems = sites.flatMap((s) => getPostIdsFromCache(s.siteId))
      if (allItems.length > 0) {
        await markPostsReadBatch(allItems)
      }
      invalidateReadState(sites.map((s) => s.siteId))
    },
    [getSitesInGroup, getPostIdsFromCache, invalidateReadState]
  )

  /** Mark all posts across all subscribed sites as read */
  const markAllRead = useCallback(async () => {
    const allItems = subscriptions.flatMap((s) => getPostIdsFromCache(s.siteId))
    if (allItems.length > 0) {
      await markPostsReadBatch(allItems)
    }
    invalidateReadState(subscriptions.map((s) => s.siteId))
  }, [subscriptions, getPostIdsFromCache, invalidateReadState])

  /** Mark a specific batch of posts as read */
  const markBatchRead = useCallback(
    async (items: Array<{ siteId: number; postId: number }>) => {
      await markPostsReadBatch(items)
      const affectedSiteIds = [...new Set(items.map((i) => i.siteId))]
      invalidateReadState(affectedSiteIds)
    },
    [invalidateReadState]
  )

  return { markSiteRead, markGroupRead, markAllRead, markBatchRead }
}
