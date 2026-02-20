import { apiFetch } from './client'
import type { WPCommentsResponse } from '../types/wordpress'

export async function fetchPostComments(
  siteId: number,
  postId: number,
  options: { page?: number; perPage?: number } = {}
): Promise<WPCommentsResponse> {
  const { page = 1, perPage = 100 } = options
  const params = new URLSearchParams({
    number: String(perPage),
    page: String(page),
    order: 'ASC',
  })

  return apiFetch<WPCommentsResponse>(
    `/sites/${siteId}/posts/${postId}/replies?${params}`
  )
}
