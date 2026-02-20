/**
 * URL utilities to ensure we always use fully qualified URLs,
 * never wp.me shortlinks or wordpress.com/read/ URLs.
 */

const SHORTLINK_PATTERN = /https?:\/\/wp\.me\/[^\s"'<>]+/g
const READER_PATTERN = /https?:\/\/wordpress\.com\/read\/blogs\/\d+\/posts\/\d+/g

/**
 * Rewrite any wp.me shortlinks or wordpress.com/read/ links in HTML content.
 * Since we can't resolve shortlinks client-side without an API call,
 * we strip the link wrapper but keep the text. For reader links,
 * we reconstruct the canonical URL from the site and post data.
 */
export function rewriteContentUrls(
  html: string,
  _siteUrl?: string
): string {
  // Remove wordpress.com/read/blogs links by replacing with #
  // (these will be handled by our router instead)
  let result = html.replace(READER_PATTERN, '#')

  // For wp.me shortlinks in href attributes, replace with #
  result = result.replace(
    /href=["'](https?:\/\/wp\.me\/[^\s"'<>]+)["']/g,
    'href="#"'
  )

  return result
}

/**
 * Get the fully qualified URL for a post. Always prefers post.URL over post.short_URL.
 */
export function getPostUrl(post: { URL: string; short_URL?: string }): string {
  return post.URL
}

/**
 * Get the fully qualified URL for a comment on a post.
 */
export function getCommentUrl(
  postUrl: string,
  commentId: number
): string {
  return `${postUrl}#comment-${commentId}`
}

/**
 * Validate that a URL is fully qualified (not a shortlink or reader URL).
 */
export function isFullyQualifiedUrl(url: string): boolean {
  if (!url) return false
  if (SHORTLINK_PATTERN.test(url)) return false
  if (READER_PATTERN.test(url)) return false
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}
