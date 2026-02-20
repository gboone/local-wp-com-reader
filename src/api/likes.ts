import { apiFetch } from './client'
import type { WPLikeResponse } from '../types/wordpress'

export async function likePost(
  siteId: number,
  postId: number
): Promise<WPLikeResponse> {
  return apiFetch<WPLikeResponse>(
    `/sites/${siteId}/posts/${postId}/likes/new`,
    { method: 'POST' }
  )
}

export async function unlikePost(
  siteId: number,
  postId: number
): Promise<WPLikeResponse> {
  return apiFetch<WPLikeResponse>(
    `/sites/${siteId}/posts/${postId}/likes/mine/delete`,
    { method: 'POST' }
  )
}

export async function likeComment(
  siteId: number,
  commentId: number
): Promise<WPLikeResponse> {
  return apiFetch<WPLikeResponse>(
    `/sites/${siteId}/comments/${commentId}/likes/new`,
    { method: 'POST' }
  )
}

export async function unlikeComment(
  siteId: number,
  commentId: number
): Promise<WPLikeResponse> {
  return apiFetch<WPLikeResponse>(
    `/sites/${siteId}/comments/${commentId}/likes/mine/delete`,
    { method: 'POST' }
  )
}
