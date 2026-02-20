import { useState, useCallback, useRef, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { startOfDay, startOfWeek, startOfMonth, format } from 'date-fns'
import { useClaudeStore } from '../stores/claudeStore'
import { useSubscriptionStore } from '../stores/subscriptionStore'
import { streamClaudeResponse } from '../api/claude'
import { streamOllamaResponse } from '../api/ollama'
import { htmlToText } from '../lib/htmlToText'
import type { WPPost } from '../types/wordpress'
import type { Timeframe } from './useFeedFilters'

const MAX_CONTEXT_CHARS = 100_000
const CONVERSATION_KEY = 'global'

interface CachedPostData {
  posts: WPPost[]
  siteName: string
  siteURL: string
  siteIcon: string | null
}

interface IndexedPost {
  post: WPPost
  siteName: string
}

function getDateCutoff(timeframe: Timeframe): Date | null {
  if (timeframe === 'all') return null
  const now = new Date()
  switch (timeframe) {
    case 'today':
      return startOfDay(now)
    case 'week':
      return startOfWeek(now, { weekStartsOn: 1 })
    case 'month':
      return startOfMonth(now)
  }
}

export function useGlobalChat(
  groupId: string | null,
  timeframe: Timeframe
) {
  const apiKey = useClaudeStore((s) => s.apiKey)
  const model = useClaudeStore((s) => s.model)
  const provider = useClaudeStore((s) => s.provider)
  const ollamaModel = useClaudeStore((s) => s.ollamaModel)
  const conversations = useClaudeStore((s) => s.conversations)
  const addMessage = useClaudeStore((s) => s.addMessage)
  const updateLastAssistantMessage = useClaudeStore((s) => s.updateLastAssistantMessage)
  const clearConversation = useClaudeStore((s) => s.clearConversation)
  const queryClient = useQueryClient()

  const groups = useSubscriptionStore((s) => s.groups)

  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const messages = useMemo(
    () => conversations[CONVERSATION_KEY] || [],
    [conversations]
  )

  // Collect all cached posts, filtered by group and timeframe
  const scopedPosts = useMemo((): IndexedPost[] => {
    const queriesData = queryClient.getQueriesData<CachedPostData>({ queryKey: ['posts'] })
    const allPosts: IndexedPost[] = []

    // If filtering by group, get the site IDs in that group
    const groupSiteIds = groupId
      ? new Set(useSubscriptionStore.getState().getSitesInGroup(groupId).map((s) => s.siteId))
      : null

    for (const [, data] of queriesData) {
      if (!data?.posts) continue
      for (const p of data.posts) {
        // Filter by group
        if (groupSiteIds && !groupSiteIds.has(p.site_ID)) continue
        allPosts.push({ post: p, siteName: data.siteName })
      }
    }

    // Sort by date descending
    allPosts.sort((a, b) => new Date(b.post.date).getTime() - new Date(a.post.date).getTime())

    // Filter by timeframe
    const cutoff = getDateCutoff(timeframe)
    if (cutoff) {
      const cutoffTime = cutoff.getTime()
      return allPosts.filter((p) => new Date(p.post.date).getTime() >= cutoffTime)
    }

    return allPosts
  }, [queryClient, groupId, timeframe, messages]) // eslint-disable-line react-hooks/exhaustive-deps

  // Compute scope label for the system prompt
  const scopeLabel = useMemo(() => {
    const groupName = groupId
      ? groups.find((g) => g.id === groupId)?.name ?? 'Unknown group'
      : 'All subscribed blogs'
    const timeLabels: Record<Timeframe, string> = {
      all: 'All time',
      today: 'Today',
      week: 'This week',
      month: 'This month',
    }
    return { groupName, timeframeLabel: timeLabels[timeframe] }
  }, [groupId, groups, timeframe])

  // Build system prompt from scoped posts
  const systemPrompt = useMemo(() => {
    const { groupName, timeframeLabel } = scopeLabel
    const siteNames = new Set(scopedPosts.map((p) => p.siteName))

    const parts: string[] = [
      `You are a helpful assistant. The user is reviewing posts from their P2 blog subscriptions.`,
      ``,
      `## Scope`,
      `- Group: ${groupName}`,
      `- Timeframe: ${timeframeLabel}`,
      `- Posts: ${scopedPosts.length} posts from ${siteNames.size} blog${siteNames.size !== 1 ? 's' : ''}`,
      ``,
      `## Posts`,
    ]

    // Calculate per-post content budget
    const maxContentPerPost = scopedPosts.length > 0
      ? Math.min(3000, Math.floor((MAX_CONTEXT_CHARS - 5000) / scopedPosts.length))
      : 3000

    for (let i = 0; i < scopedPosts.length; i++) {
      const { post: p, siteName: sName } = scopedPosts[i]
      const plainText = htmlToText(p.content)
      const wordCount = plainText.split(/\s+/).filter(Boolean).length
      const tags = Object.keys(p.tags || {})
      const categories = Object.keys(p.categories || {})
      const truncatedContent = plainText.slice(0, maxContentPerPost)

      parts.push(``)
      parts.push(`### ${i + 1}. "${p.title || '(Untitled)'}" on ${sName}`)
      parts.push(`- Author: ${p.author.name} (@${p.author.login}) | Published: ${format(new Date(p.date), 'MMM d, yyyy h:mm a')}`)

      const meta: string[] = []
      if (tags.length > 0) meta.push(`Tags: ${tags.join(', ')}`)
      if (categories.length > 0) meta.push(`Categories: ${categories.join(', ')}`)
      meta.push(`~${wordCount.toLocaleString()} words`)
      if (p.like_count > 0) meta.push(`${p.like_count} like${p.like_count > 1 ? 's' : ''}`)
      if (p.comment_count > 0) meta.push(`${p.comment_count} comment${p.comment_count > 1 ? 's' : ''}`)
      parts.push(`- ${meta.join(' | ')}`)

      parts.push(`---`)
      parts.push(truncatedContent)
      if (plainText.length > maxContentPerPost) parts.push(`[...truncated]`)
      parts.push(`---`)
    }

    parts.push(``)
    parts.push(`## Instructions`)
    parts.push(`Help the user make sense of these posts. You can:`)
    parts.push(`- Summarize the most important themes and discussions`)
    parts.push(`- Identify action items and follow-ups`)
    parts.push(`- Answer questions about any of the posts`)
    parts.push(`- Compare perspectives across different posts`)
    parts.push(`Be concise and organized. Use bullet points and headers when helpful.`)

    return parts.join('\n')
  }, [scopedPosts, scopeLabel])

  const isConfigured = useMemo(() => {
    if (provider === 'claude') return Boolean(apiKey)
    return true
  }, [provider, apiKey])

  const sendMessage = useCallback(
    async (content: string) => {
      if (provider === 'claude' && !apiKey) {
        setError('Please set your Anthropic API key in settings.')
        return
      }

      setError(null)

      addMessage(CONVERSATION_KEY, { role: 'user', content })
      addMessage(CONVERSATION_KEY, { role: 'assistant', content: '' })

      setIsStreaming(true)

      const currentMessages = useClaudeStore.getState().getConversation(CONVERSATION_KEY)
      const apiMessages = currentMessages.slice(0, -1)

      const abortController = new AbortController()
      abortRef.current = abortController

      try {
        let accumulated = ''
        const stream =
          provider === 'claude'
            ? streamClaudeResponse(apiKey!, apiMessages, systemPrompt, model, abortController.signal)
            : streamOllamaResponse(apiMessages, systemPrompt, ollamaModel, abortController.signal)

        for await (const chunk of stream) {
          accumulated += chunk
          updateLastAssistantMessage(CONVERSATION_KEY, accumulated)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          // User cancelled
        } else {
          setError(err instanceof Error ? err.message : 'Unknown error')
        }
      } finally {
        setIsStreaming(false)
        abortRef.current = null
      }
    },
    [apiKey, model, provider, ollamaModel, systemPrompt, addMessage, updateLastAssistantMessage]
  )

  const summarizeActivity = useCallback(() => {
    sendMessage(
      'Summarize the most important posts and discussions. Highlight key themes, decisions, and anything that needs attention.'
    )
  }, [sendMessage])

  const generateFollowUps = useCallback(() => {
    sendMessage(
      'Based on these posts, generate a checklist of action items and follow-ups. Include who is responsible if mentioned, and group by priority.'
    )
  }, [sendMessage])

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const handleClearConversation = useCallback(() => {
    stopStreaming()
    clearConversation(CONVERSATION_KEY)
    setError(null)
  }, [stopStreaming, clearConversation])

  return {
    messages,
    isStreaming,
    error,
    sendMessage,
    summarizeActivity,
    generateFollowUps,
    stopStreaming,
    clearConversation: handleClearConversation,
    isConfigured,
    scopedPosts,
    scopeLabel,
  }
}
