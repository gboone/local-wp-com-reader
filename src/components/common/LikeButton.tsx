import { useState, useCallback } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { likePost, unlikePost } from '../../api/likes'
import styles from './LikeButton.module.css'

interface LikeButtonProps {
  siteId: number
  postId: number
  liked: boolean
  likeCount: number
}

export function LikeButton({ siteId, postId, liked, likeCount }: LikeButtonProps) {
  const queryClient = useQueryClient()
  const [optimisticLiked, setOptimisticLiked] = useState(liked)
  const [optimisticCount, setOptimisticCount] = useState(likeCount)

  const mutation = useMutation({
    mutationFn: () =>
      optimisticLiked
        ? unlikePost(siteId, postId)
        : likePost(siteId, postId),
    onMutate: () => {
      setOptimisticLiked(!optimisticLiked)
      setOptimisticCount((c) => (optimisticLiked ? c - 1 : c + 1))
    },
    onError: () => {
      // Revert on error
      setOptimisticLiked(optimisticLiked)
      setOptimisticCount(likeCount)
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['post', siteId, postId] })
      queryClient.invalidateQueries({ queryKey: ['posts', siteId] })
      queryClient.invalidateQueries({ queryKey: ['posts-paginated', siteId] })
    },
  })

  const handleClick = useCallback(() => {
    mutation.mutate()
  }, [mutation])

  return (
    <button
      className={`${styles.likeButton} ${optimisticLiked ? styles.liked : ''}`}
      onClick={handleClick}
      disabled={mutation.isPending}
      aria-label={optimisticLiked ? 'Unlike this post' : 'Like this post'}
      title={optimisticLiked ? 'Unlike' : 'Like'}
    >
      <span className={styles.icon}>{optimisticLiked ? '★' : '☆'}</span>
      {optimisticCount > 0 && (
        <span className={styles.count}>{optimisticCount}</span>
      )}
    </button>
  )
}
