import type { ClaudeMessage } from '../../types/claude'
import styles from './ClaudeMessageBubble.module.css'

interface ClaudeMessageBubbleProps {
  message: ClaudeMessage
  isStreaming?: boolean
}

export function ClaudeMessageBubble({ message, isStreaming }: ClaudeMessageBubbleProps) {
  const isUser = message.role === 'user'

  return (
    <div className={`${styles.bubble} ${isUser ? styles.user : styles.assistant}`}>
      <div className={styles.content}>
        {message.content || (isStreaming ? '' : '…')}
        {isStreaming && !isUser && <span className={styles.cursor}>▊</span>}
      </div>
    </div>
  )
}
