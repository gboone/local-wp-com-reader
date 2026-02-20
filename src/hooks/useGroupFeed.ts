import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { useSubscriptionStore } from '../stores/subscriptionStore'
import { fetchSitePosts } from '../api/posts'
import { cachePosts, getReadStatesForSite } from '../lib/db'
import { deduplicateCrossPosts } from '../lib/crossPost'
import type { FeedPost } from '../types/app'

export function useGroupFeed(groupId: string) {
  const getSitesInGroup = useSubscriptionStore((s) => s.getSitesInGroup)
  const sites = getSitesInGroup(groupId)

  const postQueries = useQueries({
    queries: sites.map((sub) => ({
      queryKey: ['posts', sub.siteId],
      queryFn: async () => {
        const result = await fetchSitePosts(sub.siteId, { perPage: 20 })
        await cachePosts(result.posts).catch(console.error)
        return {
          posts: result.posts,
          siteName: sub.siteName,
          siteURL: sub.siteURL,
          siteIcon: sub.siteIcon,
        }
      },
      staleTime: 2 * 60 * 1000,
    })),
  })

  const readStateQueries = useQueries({
    queries: sites.map((sub) => ({
      queryKey: ['readState', sub.siteId],
      queryFn: () => getReadStatesForSite(sub.siteId),
      staleTime: 30 * 1000,
      refetchInterval: 30 * 1000,
    })),
  })

  const feed = useMemo<FeedPost[]>(() => {
    const allPosts: FeedPost[] = []

    for (let i = 0; i < postQueries.length; i++) {
      const query = postQueries[i]
      const readQuery = readStateQueries[i]
      if (!query.data) continue

      const readPostIds = readQuery.data ?? new Set<number>()

      for (const post of query.data.posts) {
        allPosts.push({
          post,
          siteName: query.data.siteName,
          siteURL: query.data.siteURL,
          siteIcon: query.data.siteIcon,
          isRead: readPostIds.has(post.ID),
        })
      }
    }

    allPosts.sort(
      (a, b) =>
        new Date(b.post.date).getTime() - new Date(a.post.date).getTime()
    )

    return deduplicateCrossPosts(allPosts)
  }, [postQueries, readStateQueries])

  const isLoading = postQueries.some((q) => q.isLoading)
  const isError = postQueries.some((q) => q.isError)
  const refetchAll = () => postQueries.forEach((q) => q.refetch())

  return { feed, isLoading, isError, refetchAll }
}
