import { useEffect, useMemo } from 'react'
import { format } from 'date-fns'
import { useQueryClient } from '@tanstack/react-query'
import { useComments } from '../../hooks/useComments'
import { useOriginalPost } from '../../hooks/usePosts'
import { useClaudeStore } from '../../stores/claudeStore'
import { useSubscriptionStore } from '../../stores/subscriptionStore'
import { MediaEmbed } from '../common/MediaEmbed'
import { LikeButton } from '../common/LikeButton'
import { ExternalLink } from '../common/ExternalLink'
import { ShareMenu } from '../sharing/ShareMenu'
import { CommentThread } from './CommentThread'
import { markPostRead } from '../../lib/db'
import { getPostUrl } from '../../lib/urlUtils'
import { decodeHtmlEntities } from '../../lib/crossPost'
import type { WPPost } from '../../types/wordpress'
import styles from './PostDetail.module.css'

interface PostDetailProps {
  post: WPPost
  siteId: number
  siteName: string
  siteURL: string
  crossPostedTo?: Array<{ siteName: string; siteIcon: string | null }>
  originalUrl?: string | null
  originalBlogDomain?: string | null
  originalTitle?: string | null
  onClose: () => void
}

export function PostDetail({ post, siteId, siteName, siteURL, crossPostedTo, originalUrl, originalBlogDomain, originalTitle, onClose }: PostDetailProps) {
  const queryClient = useQueryClient()
  const toggleClaudePanel = useClaudeStore((s) => s.togglePanel)
  const claudePanelOpen = useClaudeStore((s) => s.panelOpen)
  const subscriptions = useSubscriptionStore((s) => s.subscriptions)

  // Determine if this is an unresolved cross-post that needs fetching
  const needsResolution = Boolean(originalUrl || originalBlogDomain)

  // Fetch the original post if this is a cross-post with an unresolved original
  const { data: fetchedOriginal, isLoading: originalLoading } = useOriginalPost(
    originalUrl,
    originalBlogDomain,
    originalTitle
  )

  // Determine which post to display: resolved original or the passed-in post
  const displayPost = fetchedOriginal ?? post
  const displaySiteId = fetchedOriginal?.site_ID ?? siteId

  // Look up site name from subscriptions for the resolved original
  const displaySiteName = useMemo(() => {
    if (!fetchedOriginal) return siteName
    const sub = subscriptions.find((s) => s.siteId === fetchedOriginal.site_ID)
    if (sub) return sub.siteName
    // Extract a readable name from the post URL domain
    try {
      const host = new URL(fetchedOriginal.URL).host
      return host.replace('.wordpress.com', '').replace(/\./g, ' ')
    } catch {
      return siteName
    }
  }, [fetchedOriginal, siteName, subscriptions])

  const displaySiteURL = useMemo(() => {
    if (!fetchedOriginal) return siteURL
    const sub = subscriptions.find((s) => s.siteId === fetchedOriginal.site_ID)
    if (sub) return sub.siteURL
    try {
      const parsed = new URL(fetchedOriginal.URL)
      return `${parsed.protocol}//${parsed.host}`
    } catch {
      return siteURL
    }
  }, [fetchedOriginal, siteURL, subscriptions])

  // Use the display post for comments/likes
  const { data: comments, isLoading: commentsLoading } = useComments(displaySiteId, displayPost.ID)

  // Mark post as read and immediately update unread counts
  useEffect(() => {
    markPostRead(siteId, post.ID).then(() => {
      queryClient.invalidateQueries({ queryKey: ['readState', siteId] })
    }).catch(console.error)
  }, [siteId, post.ID, queryClient])

  // Also mark the original as read once fetched
  useEffect(() => {
    if (fetchedOriginal) {
      markPostRead(fetchedOriginal.site_ID, fetchedOriginal.ID).then(() => {
        queryClient.invalidateQueries({ queryKey: ['readState', fetchedOriginal.site_ID] })
      }).catch(console.error)
    }
  }, [fetchedOriginal, queryClient])

  const postUrl = getPostUrl(displayPost)
  const formattedDate = format(new Date(displayPost.date), 'MMMM d, yyyy · h:mm a')
  const decodedTitle = decodeHtmlEntities(displayPost.title)

  return (
    <article className={styles.detail}>
      <div className={styles.toolbar}>
        <button className={styles.closeButton} onClick={onClose} aria-label="Close">
          ← Back
        </button>
        <div className={styles.toolbarActions}>
          <button
            className={`${styles.aiButton} ${claudePanelOpen ? styles.aiButtonActive : ''}`}
            onClick={toggleClaudePanel}
            aria-label="AI Assistant"
            title="AI Assistant"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M8 1l1.8 4.2L14 7l-4.2 1.8L8 13l-1.8-4.2L2 7l4.2-1.8L8 1z"
                stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" fill={claudePanelOpen ? 'currentColor' : 'none'} />
            </svg>
          </button>
          <ShareMenu url={postUrl} title={decodedTitle} />
          <ExternalLink post={displayPost} className={styles.openLink}>
            Open ↗
          </ExternalLink>
        </div>
      </div>

      {crossPostedTo && crossPostedTo.length > 0 && (
        <div className={styles.crossPostBanner}>
          ↗ Cross-posted to {crossPostedTo.map((c) => c.siteName).join(', ')}
        </div>
      )}

      {needsResolution && originalLoading ? (
        <div className={styles.postBody}>
          <div className={styles.loadingOriginal}>Loading original post…</div>
        </div>
      ) : (
        <div className={styles.postBody}>
          <header className={styles.header}>
            <div className={styles.meta}>
              <span className={styles.siteName}>{displaySiteName}</span>
            </div>
            <h1 className={styles.title}>{decodedTitle || '(Untitled)'}</h1>
            <div className={styles.authorLine}>
              {displayPost.author.avatar_URL && (
                <img
                  src={displayPost.author.avatar_URL}
                  alt=""
                  className={styles.authorAvatar}
                  width={24}
                  height={24}
                />
              )}
              <span className={styles.authorName}>{displayPost.author.name}</span>
              <span className={styles.date}>{formattedDate}</span>
            </div>
          </header>

          <div className={styles.content}>
            <MediaEmbed html={displayPost.content} siteUrl={displaySiteURL} />
          </div>

          <div className={styles.actions}>
            <LikeButton
              siteId={displaySiteId}
              postId={displayPost.ID}
              liked={displayPost.i_like}
              likeCount={displayPost.like_count}
            />
            <ExternalLink post={displayPost} className={styles.commentLink}>
              Leave a comment ↗
            </ExternalLink>
          </div>

          {/* Comments */}
          <section className={styles.comments}>
            <h2 className={styles.commentsTitle}>
              Comments {comments ? `(${comments.total})` : ''}
            </h2>

            {commentsLoading && (
              <div className={styles.commentsLoading}>Loading comments…</div>
            )}

            {comments && comments.tree.length > 0 ? (
              <CommentThread
                nodes={comments.tree}
                postUrl={postUrl}
                siteId={displaySiteId}
              />
            ) : comments && comments.tree.length === 0 ? (
              <p className={styles.noComments}>No comments yet.</p>
            ) : null}
          </section>
        </div>
      )}
    </article>
  )
}
