import { apiFetch } from './client'
import type { WPPostsResponse, WPPost } from '../types/wordpress'

export async function fetchSitePosts(
  siteId: number,
  options: { page?: number; perPage?: number; after?: string } = {}
): Promise<WPPostsResponse> {
  const { page = 1, perPage = 20, after } = options
  const params = new URLSearchParams({
    number: String(perPage),
    page: String(page),
    fields: 'ID,site_ID,author,date,modified,title,URL,short_URL,content,excerpt,slug,status,like_count,i_like,comment_count,tags,categories,attachments,featured_image',
  })

  if (after) {
    params.set('after', after)
  }

  return apiFetch<WPPostsResponse>(`/sites/${siteId}/posts?${params}`)
}

export async function fetchPost(
  siteId: number,
  postId: number
): Promise<WPPost> {
  return apiFetch<WPPost>(
    `/sites/${siteId}/posts/${postId}?fields=ID,site_ID,author,date,modified,title,URL,short_URL,content,excerpt,slug,status,like_count,i_like,comment_count,tags,categories,attachments,featured_image`
  )
}

export async function fetchPostBySlug(
  domain: string,
  slug: string
): Promise<WPPost> {
  return apiFetch<WPPost>(
    `/sites/${encodeURIComponent(domain)}/posts/slug:${encodeURIComponent(slug)}?fields=ID,site_ID,author,date,modified,title,URL,short_URL,content,excerpt,slug,status,like_count,i_like,comment_count,tags,categories,attachments,featured_image`
  )
}

/**
 * Search for a post by title on a given site domain.
 * Used as a fallback when cross-post links only point to the blog root
 * (e.g., "https://hrp2.wordpress.com") instead of a specific post URL.
 */
export async function searchPostByTitle(
  domain: string,
  title: string
): Promise<WPPost | null> {
  const params = new URLSearchParams({
    search: title,
    number: '5',
    fields: 'ID,site_ID,author,date,modified,title,URL,short_URL,content,excerpt,slug,status,like_count,i_like,comment_count,tags,categories,attachments,featured_image',
  })
  const response = await apiFetch<WPPostsResponse>(
    `/sites/${encodeURIComponent(domain)}/posts?${params}`
  )
  if (!response.posts || response.posts.length === 0) return null

  // Try to find an exact title match (after decoding HTML entities)
  const normalizedSearch = title.toLowerCase().trim()
  const doc = new DOMParser()
  for (const post of response.posts) {
    const postTitle = doc.parseFromString(post.title, 'text/html').body.textContent?.toLowerCase().trim() ?? ''
    if (postTitle === normalizedSearch) return post
  }

  // Fall back to the first search result if no exact match
  return response.posts[0]
}
