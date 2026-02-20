import { useState, useRef, useEffect } from 'react'
import styles from './ClaudeChatInput.module.css'

interface ClaudeChatInputProps {
  onSend: (message: string) => void
  onSummarize: () => void
  isStreaming: boolean
  onStop: () => void
  isEmpty: boolean
  onHandoff?: () => void
}

export function ClaudeChatInput({
  onSend,
  onSummarize,
  isStreaming,
  onStop,
  isEmpty,
  onHandoff,
}: ClaudeChatInputProps) {
  const [input, setInput] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = Math.min(el.scrollHeight, 120) + 'px'
    }
  }, [input])

  const handleSubmit = () => {
    const text = input.trim()
    if (!text || isStreaming) return
    onSend(text)
    setInput('')
  }

  return (
    <div className={styles.inputArea}>
      {isEmpty && !isStreaming && (
        <button className={styles.summarizeButton} onClick={onSummarize}>
          ✦ Summarize this post
        </button>
      )}
      <div className={styles.inputRow}>
        <textarea
          ref={textareaRef}
          className={styles.textarea}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault()
              handleSubmit()
            }
          }}
          placeholder={isEmpty ? 'Ask about this post…' : 'Follow up…'}
          rows={1}
          disabled={isStreaming}
        />
        {isStreaming ? (
          <button className={styles.stopButton} onClick={onStop} title="Stop generating">
            ■
          </button>
        ) : (
          <button
            className={styles.sendButton}
            onClick={handleSubmit}
            disabled={!input.trim()}
            title="Send"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path
                d="M2 8l12-6-4 14-3-5-5-3z"
                fill="currentColor"
              />
            </svg>
          </button>
        )}
      </div>
      {onHandoff && !isStreaming && (
        <button className={styles.handoffButton} onClick={onHandoff}>
          Continue in LibreChat ↗
        </button>
      )}
    </div>
  )
}
