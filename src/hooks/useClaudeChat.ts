import { useState, useCallback, useRef, useMemo } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useClaudeStore } from '../stores/claudeStore'
import { streamClaudeResponse } from '../api/claude'
import { streamOllamaResponse } from '../api/ollama'
import { htmlToText } from '../lib/htmlToText'
import type { WPPost } from '../types/wordpress'
import { format } from 'date-fns'

const MAX_CONTEXT_CHARS = 100_000
const MAX_INJECTED_CHARS = 50_000
const MAX_CATALOG_POSTS = 50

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

export function useClaudeChat(
  siteId: number,
  postId: number,
  post: WPPost,
  siteName: string
) {
  const postKey = `${siteId}:${postId}`
  const apiKey = useClaudeStore((s) => s.apiKey)
  const model = useClaudeStore((s) => s.model)
  const provider = useClaudeStore((s) => s.provider)
  const ollamaModel = useClaudeStore((s) => s.ollamaModel)
  const conversations = useClaudeStore((s) => s.conversations)
  const addMessage = useClaudeStore((s) => s.addMessage)
  const updateLastAssistantMessage = useClaudeStore((s) => s.updateLastAssistantMessage)
  const clearConversation = useClaudeStore((s) => s.clearConversation)
  const queryClient = useQueryClient()

  const [isStreaming, setIsStreaming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<AbortController | null>(null)

  const messages = useMemo(
    () => conversations[postKey] || [],
    [conversations, postKey]
  )

  // Collect all cached posts from all subscribed sites
  const allCachedPosts = useMemo((): IndexedPost[] => {
    const queriesData = queryClient.getQueriesData<CachedPostData>({ queryKey: ['posts'] })
    const posts: IndexedPost[] = []
    for (const [, data] of queriesData) {
      if (data?.posts) {
        for (const p of data.posts) {
          posts.push({ post: p, siteName: data.siteName })
        }
      }
    }
    // Sort by date descending, limit to catalog size
    posts.sort((a, b) => new Date(b.post.date).getTime() - new Date(a.post.date).getTime())
    return posts
  }, [queryClient, messages]) // eslint-disable-line react-hooks/exhaustive-deps
  // Note: messages dep ensures catalog refreshes when user sends a message

  // Build the rich system prompt with full post metadata
  const systemPrompt = useMemo(() => {
    const plainText = htmlToText(post.content).slice(0, MAX_CONTEXT_CHARS)
    const wordCount = plainText.split(/\s+/).filter(Boolean).length
    const tags = Object.keys(post.tags || {})
    const categories = Object.keys(post.categories || {})
    const attachmentCount = Object.keys(post.attachments || {}).length

    const parts: string[] = [
      `You are a helpful assistant. The user is reading a blog post.`,
      ``,
      `## Post Metadata`,
      `- Title: ${post.title || '(Untitled)'}`,
      `- Blog: ${siteName}`,
      `- Author: ${post.author.name} (@${post.author.login})`,
      `- Published: ${format(new Date(post.date), 'MMMM d, yyyy, h:mm a')}`,
      `- Last modified: ${format(new Date(post.modified), 'MMMM d, yyyy, h:mm a')}`,
      `- URL: ${post.URL}`,
      `- Word count: ~${wordCount.toLocaleString()}`,
      `- Like count: ${post.like_count}`,
      `- Comment count: ${post.comment_count}`,
      `- Tags: ${tags.length > 0 ? tags.join(', ') : 'None'}`,
      `- Categories: ${categories.length > 0 ? categories.join(', ') : 'None'}`,
      `- Status: ${post.status}`,
    ]

    if (post.featured_image) {
      parts.push(`- Featured image: ${post.featured_image}`)
    }
    if (attachmentCount > 0) {
      parts.push(`- Attachments: ${attachmentCount} file${attachmentCount > 1 ? 's' : ''}`)
    }

    parts.push(``)
    parts.push(`## Post Content`)
    parts.push(`---`)
    parts.push(plainText)
    parts.push(`---`)

    // Add cross-post catalog
    const otherPosts = allCachedPosts
      .filter((p) => !(p.post.site_ID === siteId && p.post.ID === postId))
      .slice(0, MAX_CATALOG_POSTS)

    if (otherPosts.length > 0) {
      parts.push(``)
      parts.push(`## Other Posts Available`)
      parts.push(`The user subscribes to multiple blogs. Here is an index of other recent posts. If the user asks about one of these, you can reference this information. If they ask about a specific post's content, it may be injected into the conversation automatically.`)
      parts.push(``)
      for (const { post: p, siteName: sName } of otherPosts) {
        const pTags = Object.keys(p.tags || {})
        const pDate = format(new Date(p.date), 'MMM d, yyyy')
        let line = `- [${sName}] "${p.title}" (by ${p.author.name}, ${pDate})`
        if (pTags.length > 0) line += ` — Tags: ${pTags.join(', ')}`
        if (p.like_count > 0 || p.comment_count > 0) {
          const stats = []
          if (p.like_count > 0) stats.push(`${p.like_count} like${p.like_count > 1 ? 's' : ''}`)
          if (p.comment_count > 0) stats.push(`${p.comment_count} comment${p.comment_count > 1 ? 's' : ''}`)
          line += ` — ${stats.join(', ')}`
        }
        parts.push(line)
      }
    }

    parts.push(``)
    parts.push(`Help the user understand this post. You can answer questions about its content, metadata, author, tags, or related topics. You can also answer questions about other posts listed above. Be concise and helpful.`)

    return parts.join('\n')
  }, [post, siteName, siteId, postId, allCachedPosts])

  const isConfigured = useMemo(() => {
    if (provider === 'claude') return Boolean(apiKey)
    return true // Ollama doesn't need a key
  }, [provider, apiKey])

  // Find posts referenced in a user message
  const findReferencedPosts = useCallback(
    (userMessage: string): IndexedPost[] => {
      const lower = userMessage.toLowerCase()
      const matches: IndexedPost[] = []
      const seen = new Set<string>()

      for (const entry of allCachedPosts) {
        // Skip the current post
        if (entry.post.site_ID === siteId && entry.post.ID === postId) continue

        const key = `${entry.post.site_ID}:${entry.post.ID}`
        if (seen.has(key)) continue

        // Check for URL match
        if (userMessage.includes(entry.post.URL) || userMessage.includes(entry.post.short_URL)) {
          matches.push(entry)
          seen.add(key)
          continue
        }

        // Check for title match (case-insensitive, at least 4 chars to avoid false positives)
        const title = entry.post.title.toLowerCase()
        if (title.length >= 4 && lower.includes(title)) {
          matches.push(entry)
          seen.add(key)
          continue
        }

        // Check for blog name match — but only if they seem to be asking about posts from that blog
        const sName = entry.siteName.toLowerCase()
        if (sName.length >= 3 && lower.includes(sName)) {
          // Only add a few recent posts from that blog, not all of them
          if (!seen.has(`blog:${sName}`)) {
            seen.add(`blog:${sName}`)
            const blogPosts = allCachedPosts
              .filter((p) => p.siteName.toLowerCase() === sName && !(p.post.site_ID === siteId && p.post.ID === postId))
              .slice(0, 3)
            for (const bp of blogPosts) {
              const bpKey = `${bp.post.site_ID}:${bp.post.ID}`
              if (!seen.has(bpKey)) {
                matches.push(bp)
                seen.add(bpKey)
              }
            }
          }
        }
      }

      return matches.slice(0, 5) // Limit to 5 referenced posts max
    },
    [allCachedPosts, siteId, postId]
  )

  const sendMessage = useCallback(
    async (content: string) => {
      if (provider === 'claude' && !apiKey) {
        setError('Please set your Anthropic API key in settings.')
        return
      }

      setError(null)

      // Add user message
      addMessage(postKey, { role: 'user', content })
      // Add empty assistant message placeholder for streaming
      addMessage(postKey, { role: 'assistant', content: '' })

      setIsStreaming(true)

      // Build messages for API (exclude the empty placeholder)
      const currentMessages = useClaudeStore.getState().getConversation(postKey)
      const apiMessages = [...currentMessages.slice(0, -1)]

      // Check for cross-post references in the user's message and inject context
      const referenced = findReferencedPosts(content)
      if (referenced.length > 0) {
        let injected = ''
        let totalChars = 0
        for (const { post: refPost, siteName: refSiteName } of referenced) {
          const refPlainText = htmlToText(refPost.content)
          const refTags = Object.keys(refPost.tags || {})
          const refDate = format(new Date(refPost.date), 'MMMM d, yyyy')
          const available = MAX_INJECTED_CHARS - totalChars
          if (available <= 0) break
          const truncatedContent = refPlainText.slice(0, available)
          injected += `\n[Context from referenced post "${refPost.title}" on ${refSiteName}:]\n`
          injected += `Author: ${refPost.author.name}, Published: ${refDate}`
          if (refTags.length > 0) injected += `, Tags: ${refTags.join(', ')}`
          injected += `\n${truncatedContent}\n---\n`
          totalChars += truncatedContent.length
        }

        // Prepend the context to the last user message in apiMessages
        const lastIdx = apiMessages.length - 1
        if (lastIdx >= 0 && apiMessages[lastIdx].role === 'user') {
          apiMessages[lastIdx] = {
            ...apiMessages[lastIdx],
            content: injected + '\n' + apiMessages[lastIdx].content,
          }
        }
      }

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
          updateLastAssistantMessage(postKey, accumulated)
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          // User cancelled — keep what we have
        } else {
          setError(err instanceof Error ? err.message : 'Unknown error')
        }
      } finally {
        setIsStreaming(false)
        abortRef.current = null
      }
    },
    [apiKey, model, provider, ollamaModel, postKey, systemPrompt, addMessage, updateLastAssistantMessage, findReferencedPosts]
  )

  const summarize = useCallback(() => {
    sendMessage('Please summarize this post concisely.')
  }, [sendMessage])

  const stopStreaming = useCallback(() => {
    abortRef.current?.abort()
  }, [])

  const handleClearConversation = useCallback(() => {
    stopStreaming()
    clearConversation(postKey)
    setError(null)
  }, [stopStreaming, clearConversation, postKey])

  return {
    messages,
    isStreaming,
    error,
    sendMessage,
    summarize,
    stopStreaming,
    clearConversation: handleClearConversation,
    isConfigured,
  }
}
