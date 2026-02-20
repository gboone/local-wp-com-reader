import { useQuery } from '@tanstack/react-query'
import { fetchPostComments } from '../api/comments'
import type { WPComment } from '../types/wordpress'
import type { CommentNode } from '../types/app'

function buildCommentTree(comments: WPComment[]): CommentNode[] {
  const map = new Map<number, CommentNode>()
  const roots: CommentNode[] = []

  for (const comment of comments) {
    map.set(comment.ID, { ...comment, children: [] })
  }

  for (const comment of comments) {
    const node = map.get(comment.ID)!
    if (comment.parent && typeof comment.parent === 'object' && comment.parent.ID && map.has(comment.parent.ID)) {
      map.get(comment.parent.ID)!.children.push(node)
    } else {
      roots.push(node)
    }
  }

  return roots
}

export function useComments(
  siteId: number | undefined,
  postId: number | undefined
) {
  return useQuery({
    queryKey: ['comments', siteId, postId],
    queryFn: async () => {
      if (!siteId || !postId) throw new Error('Missing IDs')
      const result = await fetchPostComments(siteId, postId)
      return {
        tree: buildCommentTree(result.comments),
        flat: result.comments,
        total: result.found,
      }
    },
    enabled: Boolean(siteId) && Boolean(postId),
    staleTime: 30 * 1000, // 30 seconds
  })
}
