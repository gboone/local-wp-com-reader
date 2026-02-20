import { formatDistanceToNow } from 'date-fns'
import { MediaEmbed } from '../common/MediaEmbed'
import { getCommentUrl } from '../../lib/urlUtils'
import type { CommentNode } from '../../types/app'
import styles from './Comment.module.css'

interface CommentProps {
  comment: CommentNode
  postUrl: string
  siteId: number
  depth: number
}

export function Comment({ comment, postUrl, siteId: _siteId, depth: _depth }: CommentProps) {
  const timeAgo = formatDistanceToNow(new Date(comment.date), { addSuffix: true })
  const commentUrl = getCommentUrl(postUrl, comment.ID)

  return (
    <div className={styles.comment}>
      <div className={styles.header}>
        {comment.author.avatar_URL && (
          <img
            src={comment.author.avatar_URL}
            alt=""
            className={styles.avatar}
            width={20}
            height={20}
          />
        )}
        <span className={styles.authorName}>{comment.author.name}</span>
        <span className={styles.separator}>·</span>
        <time className={styles.time} dateTime={comment.date}>
          {timeAgo}
        </time>
        <a
          href={commentUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.permalink}
          title="Open comment in browser"
        >
          ↗
        </a>
      </div>
      <div className={styles.body}>
        <MediaEmbed html={comment.content} />
      </div>
      {comment.like_count > 0 && (
        <div className={styles.likes}>
          {comment.i_like ? '★' : '☆'} {comment.like_count}
        </div>
      )}
    </div>
  )
}
