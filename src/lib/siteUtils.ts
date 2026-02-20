import type { WPSite } from '../types/wordpress'

/**
 * Case-insensitive search matching a site's name or URL against a query string.
 */
export function matchesSiteQuery(site: WPSite, query: string): boolean {
  const q = query.toLowerCase()
  return (
    site.name.toLowerCase().includes(q) ||
    site.URL.toLowerCase().includes(q)
  )
}

/**
 * Extract the WordPress.com subdomain from a site URL.
 * e.g. "https://examplep2.wordpress.com" → "examplep2"
 * For custom domains, extracts the first hostname segment as a fallback.
 */
export function extractSubdomain(siteUrl: string): string | null {
  try {
    const url = new URL(siteUrl)
    const hostname = url.hostname
    if (hostname.endsWith('.wordpress.com')) {
      return hostname.replace('.wordpress.com', '')
    }
    // Fallback for custom domains
    const parts = hostname.split('.')
    return parts[0] || null
  } catch {
    return null
  }
}
