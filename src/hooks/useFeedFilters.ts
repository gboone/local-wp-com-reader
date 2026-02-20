import { useState, useMemo, useCallback } from 'react'
import { startOfDay, startOfWeek, startOfMonth } from 'date-fns'
import { useFeedSettingsStore } from '../stores/feedSettingsStore'
import { decodeHtmlEntities } from '../lib/crossPost'
import type { FeedPost } from '../types/app'

export type Timeframe = 'all' | 'today' | 'week' | 'month'
export type TitleFilterMode = 'contains' | 'regex'

interface AuthorOption {
  login: string
  name: string
}

export function useFeedFilters(feed: FeedPost[]) {
  const [authorFilter, setAuthorFilter] = useState<string | null>(null)
  const [tagFilter, setTagFilter] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState<Timeframe>('all')
  const [titleFilter, setTitleFilter] = useState<string | null>(null)
  const [titleFilterMode, setTitleFilterMode] = useState<TitleFilterMode>('contains')

  const mutedPatterns = useFeedSettingsStore((s) => s.mutedPatterns)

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

    // Apply persistent mute rules first
    if (mutedPatterns.length > 0) {
      result = result.filter((item) => {
        const title = decodeHtmlEntities(
          item.crossPost?.originalTitle ?? item.post.title
        )
        return !mutedPatterns.some((rule) => {
          if (rule.isRegex) {
            try {
              return new RegExp(rule.pattern, 'i').test(title)
            } catch {
              return false
            }
          }
          return title.toLowerCase().includes(rule.pattern.toLowerCase())
        })
      })
    }

    // Ad-hoc title filter
    if (titleFilter) {
      const query = titleFilter.trim()
      if (query) {
        if (titleFilterMode === 'regex') {
          try {
            const re = new RegExp(query, 'i')
            result = result.filter((item) => {
              const title = decodeHtmlEntities(
                item.crossPost?.originalTitle ?? item.post.title
              )
              return re.test(title)
            })
          } catch {
            // Invalid regex — don't filter
          }
        } else {
          const lower = query.toLowerCase()
          result = result.filter((item) => {
            const title = decodeHtmlEntities(
              item.crossPost?.originalTitle ?? item.post.title
            )
            return title.toLowerCase().includes(lower)
          })
        }
      }
    }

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
  }, [feed, mutedPatterns, titleFilter, titleFilterMode, authorFilter, tagFilter, timeframe])

  const hasActiveFilters =
    authorFilter !== null ||
    tagFilter !== null ||
    timeframe !== 'all' ||
    (titleFilter !== null && titleFilter.trim() !== '')

  const clearFilters = useCallback(() => {
    setAuthorFilter(null)
    setTagFilter(null)
    setTimeframe('all')
    setTitleFilter(null)
  }, [])

  return {
    filteredFeed,
    authorFilter,
    setAuthorFilter,
    tagFilter,
    setTagFilter,
    timeframe,
    setTimeframe,
    titleFilter,
    setTitleFilter,
    titleFilterMode,
    setTitleFilterMode,
    availableAuthors,
    availableTags,
    hasActiveFilters,
    clearFilters,
  }
}
