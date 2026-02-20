import { useState, useMemo, useCallback } from 'react'
import { startOfDay, startOfWeek, startOfMonth } from 'date-fns'
import type { FeedPost } from '../types/app'

export type Timeframe = 'all' | 'today' | 'week' | 'month'

interface AuthorOption {
  login: string
  name: string
}

export function useFeedFilters(feed: FeedPost[]) {
  const [authorFilter, setAuthorFilter] = useState<string | null>(null)
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState<Timeframe>('all')

  const availableAuthors = useMemo(() => {
    const seen = new Map<string, AuthorOption>()
    for (const item of feed) {
      const { login, name } = item.post.author
      if (!seen.has(login)) {
        seen.set(login, { login, name })
      }
    }
    return Array.from(seen.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    )
  }, [feed])

  const availableTags = useMemo(() => {
    const tags = new Set<string>()
    for (const item of feed) {
      for (const tagName of Object.keys(item.post.tags)) {
        tags.add(tagName)
      }
    }
    return Array.from(tags).sort()
  }, [feed])

  const filteredFeed = useMemo(() => {
    let result = feed

    if (authorFilter) {
      result = result.filter((item) => item.post.author.login === authorFilter)
    }

    if (tagFilter) {
      result = result.filter((item) => tagFilter in item.post.tags)
    }

    if (timeframe !== 'all') {
      const now = new Date()
      let cutoff: Date
      switch (timeframe) {
        case 'today':
          cutoff = startOfDay(now)
          break
        case 'week':
          cutoff = startOfWeek(now, { weekStartsOn: 1 })
          break
        case 'month':
          cutoff = startOfMonth(now)
          break
      }
      result = result.filter(
        (item) => new Date(item.post.date).getTime() >= cutoff.getTime()
      )
    }

    return result
  }, [feed, authorFilter, tagFilter, timeframe])

  const hasActiveFilters = authorFilter !== null || tagFilter !== null || timeframe !== 'all'

  const clearFilters = useCallback(() => {
    setAuthorFilter(null)
    setTagFilter(null)
    setTimeframe('all')
  }, [])

  return {
    filteredFeed,
    authorFilter,
    setAuthorFilter,
    tagFilter,
    setTagFilter,
    timeframe,
    setTimeframe,
    availableAuthors,
    availableTags,
    hasActiveFilters,
    clearFilters,
  }
}
