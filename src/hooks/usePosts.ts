import { useMemo } from 'react'
import { useQuery, useInfiniteQuery } from '@tanstack/react-query'
import { fetchSitePosts, fetchPost, fetchPostBySlug, searchPostByTitle } from '../api/posts'
import { cachePosts } from '../lib/db'
import { parsePostUrl } from '../lib/crossPost'

export function useSitePosts(siteId: number | undefined, enabled = true) {
  return useInfiniteQuery({
    queryKey: ['posts-paginated', siteId],
    queryFn: async ({ pageParam = 1 }) => {
      if (!siteId) throw new Error('No site ID')
      const result = await fetchSitePosts(siteId, { page: pageParam })
      // Cache posts for offline access
      await cachePosts(result.posts).catch(console.error)
      return result
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage, _allPages, lastPageParam) => {
      const fetched = lastPageParam * 20
      if (fetched >= lastPage.found) return undefined
      return lastPageParam + 1
    },
    enabled: Boolean(siteId) && enabled,
    staleTime: 2 * 60 * 1000, // 2 minutes
  })
}

export function usePost(siteId: number | undefined, postId: number | undefined) {
  return useQuery({
    queryKey: ['post', siteId, postId],
    queryFn: () => {
      if (!siteId || !postId) throw new Error('Missing IDs')
      return fetchPost(siteId, postId)
    },
    enabled: Boolean(siteId) && Boolean(postId),
    staleTime: 60 * 1000,
  })
}

/**
 * Fetch the original post for a cross-post.
 *
 * Strategy:
 * 1. If we have a full post URL with a slug, fetch by slug directly.
 * 2. If we only have a blog domain (P2 cross-posts often only link to the blog root),
 *    search that blog for a post matching the original title.
 */
export function useOriginalPost(
  originalUrl: string | null | undefined,
  originalBlogDomain: string | null | undefined,
  originalTitle: string | null | undefined
) {
  const parsed = useMemo(
    () => (originalUrl ? parsePostUrl(originalUrl) : null),
    [originalUrl]
  )

  // Can we fetch by slug?
  const canFetchBySlug = Boolean(parsed)
  // Can we search by title as a fallback?
  const canSearchByTitle = Boolean(originalBlogDomain && originalTitle)
  const isEnabled = canFetchBySlug || canSearchByTitle

  return useQuery({
    queryKey: ['original-post', originalUrl, originalBlogDomain, originalTitle],
    queryFn: async () => {
      // Strategy 1: fetch by slug if we have a full post URL
      if (parsed) {
        return fetchPostBySlug(parsed.domain, parsed.slug)
      }
      // Strategy 2: search by title on the original blog
      if (originalBlogDomain && originalTitle) {
        const result = await searchPostByTitle(originalBlogDomain, originalTitle)
        if (result) return result
        throw new Error(`No post found matching "${originalTitle}" on ${originalBlogDomain}`)
      }
      throw new Error('No resolution strategy available')
    },
    enabled: isEnabled,
    staleTime: 5 * 60 * 1000, // original posts don't change often
    retry: 1, // only retry once — may be a private blog
  })
}
