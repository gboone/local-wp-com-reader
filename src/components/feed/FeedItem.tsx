import { formatDistanceToNow } from 'date-fns'
import type { WPPost } from '../../types/wordpress'
import type { FeedPost } from '../../types/app'
import { decodeHtmlEntities } from '../../lib/crossPost'
import styles from './FeedItem.module.css'

interface FeedItemProps {
  post: WPPost
  siteName: string
  siteURL: string
  isSelected: boolean
  isRead?: boolean
  crossPost?: FeedPost['crossPost']
  onClick: () => void
}

function stripHtmlForExcerpt(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return doc.body.textContent?.trim() || ''
}

export function FeedItem({ post, siteName, isSelected, isRead = false, crossPost, onClick }: FeedItemProps) {
  // Use the original post for excerpt if we've resolved it
  const displayPost = crossPost?.originalPost ?? post
  const displayTitle = crossPost?.originalTitle ?? decodeHtmlEntities(post.title)

  const excerpt = displayPost.excerpt
    ? stripHtmlForExcerpt(displayPost.excerpt)
    : stripHtmlForExcerpt(displayPost.content)

  // For cross-posts with a resolved original, show the original's author/site
  const displaySiteName = crossPost?.originalSiteName ?? siteName
  const displayAuthor = crossPost?.originalPost?.author.name ?? post.author.name

  const timeAgo = formatDistanceToNow(new Date(post.date), { addSuffix: true })

  return (
    <article
      className={`${styles.item} ${isSelected ? styles.selected : ''} ${isRead ? styles.read : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
    >
      <div className={styles.meta}>
        <span className={styles.siteName}>{displaySiteName}</span>
        <span className={styles.separator}>·</span>
        <span className={styles.author}>{displayAuthor}</span>
        <span className={styles.separator}>·</span>
        <time className={styles.time} dateTime={post.date}>
          {timeAgo}
        </time>
      </div>
      <h3 className={styles.title}>{displayTitle || '(Untitled)'}</h3>
      {excerpt && (
        <p className={styles.excerpt}>
          {excerpt.length > 140 ? excerpt.slice(0, 140) + '…' : excerpt}
        </p>
      )}
      <div className={styles.stats}>
        {displayPost.like_count > 0 && (
          <span className={styles.stat}>
            {displayPost.i_like ? '★' : '☆'} {displayPost.like_count}
          </span>
        )}
        {displayPost.comment_count > 0 && (
          <span className={styles.stat}>
            💬 {displayPost.comment_count}
          </span>
        )}
      </div>
      {crossPost && crossPost.crossPostedTo.length > 0 && (
        <div className={styles.crossPostBadge}>
          ↗ Cross-posted to {crossPost.crossPostedTo.map((c) => c.siteName).join(', ')}
        </div>
      )}
    </article>
  )
}
