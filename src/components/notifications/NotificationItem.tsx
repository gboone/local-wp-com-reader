import { formatDistanceToNow } from 'date-fns'
import type { WPNotification } from '../../types/wordpress'
import styles from './NotificationItem.module.css'

interface NotificationItemProps {
  notification: WPNotification
}

const ICON_MAP: Record<string, string> = {
  comment: '💬',
  like: '★',
  follow: '👤',
  reblog: '🔄',
  mention: '@',
}

export function NotificationItem({ notification }: NotificationItemProps) {
  const icon = ICON_MAP[notification.type] || '🔔'
  const timeAgo = formatDistanceToNow(new Date(notification.timestamp * 1000), {
    addSuffix: true,
  })
  const isUnread = notification.unread > 0

  const subjectText = notification.subject
    .map((s) => s.text)
    .join(' ')

  return (
    <div className={`${styles.item} ${isUnread ? styles.unread : ''}`}>
      <span className={styles.icon}>{icon}</span>
      <div className={styles.content}>
        <p className={styles.subject}>{subjectText}</p>
        {notification.snippet && (
          <p className={styles.snippet}>{notification.snippet}</p>
        )}
        <time className={styles.time}>{timeAgo}</time>
      </div>
    </div>
  )
}
