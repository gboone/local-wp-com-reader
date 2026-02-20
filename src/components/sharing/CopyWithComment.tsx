import { useState, useEffect, useRef, useCallback } from 'react'
import styles from './ShareMenu.module.css'

interface CopyWithCommentProps {
  url: string
  onClose: () => void
}

export function CopyWithComment({ url, onClose }: CopyWithCommentProps) {
  const [comment, setComment] = useState('')
  const [status, setStatus] = useState<'copied' | 'done' | null>('copied')
  const inputRef = useRef<HTMLInputElement>(null)

  // Immediately copy the URL to clipboard on mount
  useEffect(() => {
    navigator.clipboard.writeText(url).catch(() => {
      // Fallback
      const input = document.createElement('input')
      input.value = url
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
    })
    // Clear the "Copied!" indicator after a moment
    const timer = setTimeout(() => setStatus(null), 1500)
    return () => clearTimeout(timer)
  }, [url])

  // Auto-focus the input
  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = useCallback(async () => {
    const text = comment.trim()
    if (text) {
      // Overwrite clipboard: comment first, then URL (better for Slack pasting)
      const combined = `${text}\n${url}`
      try {
        await navigator.clipboard.writeText(combined)
      } catch {
        const input = document.createElement('input')
        input.value = combined
        document.body.appendChild(input)
        input.select()
        document.execCommand('copy')
        document.body.removeChild(input)
      }
      setStatus('done')
      setTimeout(onClose, 600)
    } else {
      // URL was already copied on mount, just close
      onClose()
    }
  }, [comment, url, onClose])

  return (
    <div className={styles.copyCommentView}>
      <div className={styles.copyCommentStatus}>
        {status === 'copied' && '✓ URL copied'}
        {status === 'done' && '✓ Copied with comment'}
        {status === null && 'Add a comment (optional)'}
      </div>
      <div className={styles.copyCommentForm}>
        <input
          ref={inputRef}
          type="text"
          className={styles.copyCommentInput}
          placeholder="Add a note…"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              handleSubmit()
            }
            if (e.key === 'Escape') {
              e.preventDefault()
              onClose()
            }
          }}
        />
        <button
          className={styles.copyCommentSubmit}
          onClick={handleSubmit}
        >
          {comment.trim() ? 'Copy' : 'Done'}
        </button>
      </div>
    </div>
  )
}
