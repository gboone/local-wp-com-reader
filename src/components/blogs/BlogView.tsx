import { useSitePosts } from '../../hooks/usePosts'
import { FeedItem } from '../feed/FeedItem'
import type { WPPost } from '../../types/wordpress'
import styles from './BlogView.module.css'

interface BlogViewProps {
  siteId: number
  siteName: string
  onSelectPost: (post: WPPost, siteId: number, siteName: string, siteURL: string) => void
  selectedPostId: number | null
}

export function BlogView({ siteId, siteName, onSelectPost, selectedPostId }: BlogViewProps) {
  const { data, isLoading, isError, fetchNextPage, hasNextPage, isFetchingNextPage } = useSitePosts(siteId)

  const posts = data?.pages.flatMap((p) => p.posts) || []

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.skeleton} />
        <div className={styles.skeleton} />
        <div className={styles.skeleton} />
      </div>
    )
  }

  if (isError) {
    return (
      <div className={styles.error}>
        <p>Failed to load posts for {siteName}.</p>
      </div>
    )
  }

  return (
    <div className={styles.blogView}>
      <div className={styles.header}>
        <h2 className={styles.title}>{siteName}</h2>
        <span className={styles.count}>{data?.pages[0]?.found ?? 0} posts</span>
      </div>
      {posts.map((post) => (
        <FeedItem
          key={post.ID}
          post={post}
          siteName={siteName}
          siteURL=""
          isSelected={post.ID === selectedPostId}
          onClick={() => onSelectPost(post, siteId, siteName, '')}
        />
      ))}
      {hasNextPage && (
        <button
          className={styles.loadMore}
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
        >
          {isFetchingNextPage ? 'Loading…' : 'Load more'}
        </button>
      )}
    </div>
  )
}
