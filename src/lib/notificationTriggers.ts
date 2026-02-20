import type { WPPost, WPComment } from '../types/wordpress'
import type { RegexNotificationPattern } from '../types/app'
import { compilePatterns, matchContent } from './regexEngine'

/**
 * Request browser notification permission.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (!('Notification' in window)) {
    console.warn('Notifications not supported in this browser')
    return false
  }

  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false

  const result = await Notification.requestPermission()
  return result === 'granted'
}

/**
 * Show a browser notification.
 */
export function showNotification(
  title: string,
  options: {
    body: string
    icon?: string
    tag?: string
    data?: Record<string, unknown>
  }
): void {
  if (Notification.permission !== 'granted') return

  const notification = new Notification(title, {
    body: options.body,
    icon: options.icon || '/icons/icon-192.png',
    tag: options.tag,
    data: options.data,
  })

  notification.onclick = () => {
    window.focus()
    notification.close()
  }
}

/**
 * Check new posts against regex patterns and trigger notifications.
 */
export function checkPostsForPatternMatches(
  posts: WPPost[],
  patterns: RegexNotificationPattern[],
  siteName: string
): void {
  if (patterns.length === 0) return

  const compiled = compilePatterns(patterns)
  if (compiled.length === 0) return

  for (const post of posts) {
    const matches = matchContent(post.content, post.title, compiled, 'posts')
    for (const match of matches) {
      showNotification(`Pattern match: ${match.patternLabel}`, {
        body: `"${match.matchedText}" found in "${post.title}" on ${siteName}`,
        tag: `regex-${match.patternId}-post-${post.ID}`,
        data: { type: 'regex-match', siteId: post.site_ID, postId: post.ID },
      })
    }
  }
}

/**
 * Check new comments against regex patterns and trigger notifications.
 */
export function checkCommentsForPatternMatches(
  comments: WPComment[],
  patterns: RegexNotificationPattern[],
  siteName: string
): void {
  if (patterns.length === 0) return

  const compiled = compilePatterns(patterns)
  if (compiled.length === 0) return

  for (const comment of comments) {
    const matches = matchContent(
      comment.content,
      '',
      compiled,
      'comments'
    )
    for (const match of matches) {
      showNotification(`Pattern match: ${match.patternLabel}`, {
        body: `"${match.matchedText}" in comment by ${comment.author.name} on ${siteName}`,
        tag: `regex-${match.patternId}-comment-${comment.ID}`,
        data: { type: 'regex-match', commentId: comment.ID },
      })
    }
  }
}
