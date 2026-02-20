import type { WPPost } from '../types/wordpress'
import type { FeedPost } from '../types/app'

export interface CrossPostInfo {
  originalTitle: string
  originalUrl: string | null
  originalBlogDomain: string | null
  type: 'x-post' | 'x-comment'
}

export interface CrossPostData {
  originalTitle: string
  originalUrl: string | null
  originalBlogDomain: string | null
  originalPost?: WPPost
  originalSiteId?: number
  originalSiteName?: string
  originalSiteURL?: string
  type: 'x-post' | 'x-comment'
  crossPostedTo: Array<{ siteName: string; siteIcon: string | null }>
}

/**
 * Decode HTML entities (&#8217; → ', &amp; → &, etc.)
 */
export function decodeHtmlEntities(text: string): string {
  const doc = new DOMParser().parseFromString(text, 'text/html')
  return doc.body.textContent || text
}

/**
 * Parse a WordPress post URL into domain and slug.
 * E.g. "https://vipproduct.wordpress.com/2026/02/19/safe-publish/" → { domain: "vipproduct.wordpress.com", slug: "safe-publish" }
 */
export function parsePostUrl(url: string): { domain: string; slug: string } | null {
  try {
    const parsed = new URL(url)
    const domain = parsed.host

    // Strip trailing slashes, split path segments, take the last non-empty one as slug
    const segments = parsed.pathname.replace(/\/+$/, '').split('/').filter(Boolean)
    if (segments.length === 0) return null

    // The slug is the last path segment (after date components if present)
    const slug = segments[segments.length - 1]
    if (!slug) return null

    // Skip if it looks like a fragment-only URL (e.g., /2026/02/19/#comment-123)
    if (slug.startsWith('#')) return null

    return { domain, slug }
  } catch {
    return null
  }
}

/**
 * Check if a post is a cross-post based on its title or body.
 */
export function isCrossPost(post: WPPost): boolean {
  const title = decodeHtmlEntities(post.title).trim()
  if (/^x-(?:post|comment):/i.test(title)) return true

  // Check body: starts with "<p>X-post from" or "<p>X-comment from"
  const content = post.content.trim()
  if (/^<p>\s*x-(?:post|comment)\s+from/i.test(content)) return true

  return false
}

/**
 * Parse cross-post metadata from a post.
 * Returns null if the post is not a cross-post.
 */
export function parseCrossPost(post: WPPost): CrossPostInfo | null {
  const title = decodeHtmlEntities(post.title).trim()
  const titleMatch = title.match(/^x-(post|comment):\s*(.+)$/i)

  let type: 'x-post' | 'x-comment' = 'x-post'
  let originalTitle = title

  if (titleMatch) {
    type = titleMatch[1].toLowerCase() === 'comment' ? 'x-comment' : 'x-post'
    originalTitle = titleMatch[2].trim()
  } else {
    // Check body for type
    const bodyMatch = post.content.match(/^<p>\s*x-(post|comment)\s+from/i)
    if (bodyMatch) {
      type = bodyMatch[1].toLowerCase() === 'comment' ? 'x-comment' : 'x-post'
    } else {
      return null // Not a cross-post
    }
  }

  // Extract URL and blog domain from body HTML
  const origin = extractCrossPostOrigin(post.content)
  // Fallback: extract blog domain from the body text pattern ("+blogname")
  // when the HTML link extraction fails
  const blogDomain = origin?.blogDomain ?? extractBlogDomainFromText(post.content)

  return {
    originalTitle,
    // Only set originalUrl if we have a full post URL (with path/slug).
    // Blog-root URLs (e.g., "https://hrp2.wordpress.com") go into originalBlogDomain
    // and will be resolved via title search instead.
    originalUrl: origin?.postUrl ?? null,
    originalBlogDomain: blogDomain,
    type,
  }
}

/**
 * Fallback: extract the original blog domain from the body text pattern.
 * Cross-post bodies always contain "+blogname" (e.g., "X-post from +parselyproductteam:").
 * When HTML link extraction fails, we can still derive the domain as blogname.wordpress.com.
 */
function extractBlogDomainFromText(html: string): string | null {
  const match = html.match(/x-(?:post|comment)\s+from\s+\+(\w[\w-]*)/i)
  if (!match) return null
  return `${match[1]}.wordpress.com`
}

/**
 * Extract the origin info from cross-post body HTML.
 *
 * P2 cross-post bodies typically look like:
 *   <p>X-post from <a href="https://blogname.wordpress.com">+blogname</a>: Title</p>
 *
 * The link may point to just the blog root (no specific post URL), or it may
 * include a full post path. We extract both the blog domain and, if present,
 * the full post URL.
 */
function extractCrossPostOrigin(html: string): {
  blogUrl: string
  blogDomain: string
  postUrl: string | null
} | null {
  const doc = new DOMParser().parseFromString(html, 'text/html')

  // Collect all links from the cross-post body
  const links = doc.querySelectorAll('a[href]')
  if (links.length === 0) return null

  // The first link is typically the "+blogname" link pointing to the blog
  const firstHref = links[0].getAttribute('href')
  if (!firstHref) return null

  let blogDomain: string
  let blogUrl: string
  try {
    const parsed = new URL(firstHref)
    blogDomain = parsed.host
    blogUrl = `${parsed.protocol}//${parsed.host}`
  } catch {
    return null
  }

  // Check if any link in the body is a full post URL (has path segments beyond /)
  // This handles cases where the cross-post body links directly to the original post
  let postUrl: string | null = null
  for (const link of links) {
    const href = link.getAttribute('href')
    if (!href) continue
    try {
      const parsed = new URL(href)
      const segments = parsed.pathname.replace(/\/+$/, '').split('/').filter(Boolean)
      // A post URL has path segments (e.g., /2026/02/19/my-post/)
      // A blog URL is just the root (no segments)
      if (segments.length > 0) {
        const lastSegment = segments[segments.length - 1]
        // Skip fragment-only paths and comment anchors
        if (!lastSegment.startsWith('#') && !lastSegment.startsWith('comment-')) {
          postUrl = href
          // Also update blogDomain from the post URL if available
          blogDomain = parsed.host
          blogUrl = `${parsed.protocol}//${parsed.host}`
          break
        }
      }
    } catch {
      continue
    }
  }

  return { blogUrl, blogDomain, postUrl }
}

/**
 * Normalize a URL for matching purposes.
 * Strips protocol, www., trailing slashes, query strings, and fragments.
 */
export function normalizeUrl(url: string): string {
  try {
    const parsed = new URL(url)
    let path = parsed.pathname.replace(/\/+$/, '') // strip trailing slashes
    const host = parsed.host.replace(/^www\./, '')
    return `${host}${path}`.toLowerCase()
  } catch {
    // Fallback: basic normalization
    return url
      .replace(/^https?:\/\//, '')
      .replace(/^www\./, '')
      .replace(/\/+$/, '')
      .replace(/\?.*$/, '')
      .replace(/#.*$/, '')
      .toLowerCase()
  }
}

/**
 * Process a feed and deduplicate cross-posts.
 *
 * Groups cross-posts that point to the same original URL. If the original
 * post is in the feed, it becomes the primary entry with cross-post badges.
 * If not, the first cross-post entry stands in with cleaned-up metadata.
 *
 * Duplicate cross-post entries (same original from different blogs) are
 * collapsed into one entry showing all blogs that cross-posted it.
 */
export function deduplicateCrossPosts(feed: FeedPost[]): FeedPost[] {
  // Index: normalized original URL → array of cross-post feed items + parsed info
  const crossPostGroups = new Map<string, Array<{ item: FeedPost; info: CrossPostInfo }>>()
  // Track which feed items are cross-posts (by index)
  const crossPostIndices = new Set<number>()
  // Index: normalized post URL → feed item (for finding originals)
  const postsByUrl = new Map<string, { item: FeedPost; index: number }>()

  // First pass: index all posts by their URL and detect cross-posts
  for (let i = 0; i < feed.length; i++) {
    const item = feed[i]

    // Index by URL
    if (item.post.URL) {
      postsByUrl.set(normalizeUrl(item.post.URL), { item, index: i })
    }

    // Detect cross-posts
    const info = parseCrossPost(item.post)
    if (info) {
      // Group key: prefer the full post URL if available, otherwise use blog domain + title
      let key: string | null = null
      if (info.originalUrl) {
        key = normalizeUrl(info.originalUrl)
      } else if (info.originalBlogDomain && info.originalTitle) {
        key = `${info.originalBlogDomain.toLowerCase()}::${info.originalTitle.toLowerCase().trim()}`
      }

      if (key) {
        crossPostIndices.add(i)
        const group = crossPostGroups.get(key) || []
        group.push({ item, info })
        crossPostGroups.set(key, group)
      }
    }
  }

  // If no cross-posts, return as-is
  if (crossPostGroups.size === 0) return feed

  // Track indices to remove from the output
  const indicesToRemove = new Set<number>()
  // Track indices of originals that got crossPost data added
  const enhancedOriginals = new Map<number, CrossPostData>()

  for (const [normalizedUrl, group] of crossPostGroups) {
    // Check if the original post exists in the feed
    const original = postsByUrl.get(normalizedUrl)

    // Collect all blog names where this was cross-posted
    const crossPostedTo = group.map((g) => ({
      siteName: g.item.siteName,
      siteIcon: g.item.siteIcon,
    }))

    // Mark all cross-post entries for removal
    for (const g of group) {
      const idx = feed.indexOf(g.item)
      if (idx !== -1) indicesToRemove.add(idx)
    }

    if (original && !crossPostIndices.has(original.index)) {
      // Original post is in the feed — enhance it with cross-post data
      enhancedOriginals.set(original.index, {
        originalTitle: group[0].info.originalTitle,
        originalUrl: group[0].info.originalUrl,
        originalBlogDomain: group[0].info.originalBlogDomain,
        originalPost: original.item.post,
        originalSiteId: original.item.post.site_ID,
        originalSiteName: original.item.siteName,
        originalSiteURL: original.item.siteURL,
        type: group[0].info.type,
        crossPostedTo,
      })
    } else {
      // Original not in feed — keep the first cross-post as a stand-in
      const primary = group[0]
      const primaryIdx = feed.indexOf(primary.item)
      // Don't remove the primary
      indicesToRemove.delete(primaryIdx)

      // Try to resolve the original post from the feed by URL match
      // (in case the URL normalization found it but it was also a cross-post)
      const resolvedOriginal = original?.item

      enhancedOriginals.set(primaryIdx, {
        originalTitle: primary.info.originalTitle,
        originalUrl: primary.info.originalUrl,
        originalBlogDomain: primary.info.originalBlogDomain,
        originalPost: resolvedOriginal?.post,
        originalSiteId: resolvedOriginal?.post.site_ID,
        originalSiteName: resolvedOriginal ? resolvedOriginal.siteName : undefined,
        originalSiteURL: resolvedOriginal ? resolvedOriginal.siteURL : undefined,
        type: primary.info.type,
        crossPostedTo,
      })
    }
  }

  // Build the output feed
  const result: FeedPost[] = []
  for (let i = 0; i < feed.length; i++) {
    if (indicesToRemove.has(i)) continue

    const item = feed[i]
    const crossPostData = enhancedOriginals.get(i)

    if (crossPostData) {
      result.push({ ...item, crossPost: crossPostData })
    } else {
      result.push(item)
    }
  }

  return result
}
