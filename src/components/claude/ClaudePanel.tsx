import { useState, useRef, useEffect } from 'react'
import { useClaudeChat } from '../../hooks/useClaudeChat'
import { useClaudeStore } from '../../stores/claudeStore'
import { handoffToLibreChat } from '../../lib/libreChatHandoff'
import { ClaudeMessageBubble } from './ClaudeMessageBubble'
import { ClaudeChatInput } from './ClaudeChatInput'
import { ClaudeApiKeyForm } from './ClaudeApiKeyForm'
import type { WPPost } from '../../types/wordpress'
import styles from './ClaudePanel.module.css'

interface ClaudePanelProps {
  siteId: number
  postId: number
  post: WPPost
  siteName: string
}

export function ClaudePanel({ siteId, postId, post, siteName }: ClaudePanelProps) {
  const closePanel = useClaudeStore((s) => s.setPanelOpen)
  const libreChatUrl = useClaudeStore((s) => s.libreChatUrl)
  const [showSettings, setShowSettings] = useState(false)
  const [copiedToLibreChat, setCopiedToLibreChat] = useState(false)

  const {
    messages,
    isStreaming,
    error,
    sendMessage,
    summarize,
    stopStreaming,
    clearConversation,
    isConfigured,
  } = useClaudeChat(siteId, postId, post, siteName)
  const provider = useClaudeStore((s) => s.provider)

  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleHandoff = async () => {
    const success = await handoffToLibreChat(libreChatUrl, post.title, post.content, messages)
    if (success) {
      setCopiedToLibreChat(true)
      setTimeout(() => setCopiedToLibreChat(false), 2000)
    }
  }

  // Show settings if provider isn't configured
  const showApiKeyForm = !isConfigured || showSettings

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.headerTitle}>✦ AI Assistant</span>
        <div className={styles.headerActions}>
          {messages.length > 0 && (
            <>
              <button
                className={`${styles.headerButton} ${copiedToLibreChat ? styles.headerButtonCopied : ''}`}
                onClick={handleHandoff}
                title={copiedToLibreChat ? 'Copied!' : 'Continue in LibreChat'}
                aria-label="Continue in LibreChat"
              >
                {copiedToLibreChat ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M3 7l3 3 5-6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M6 2H3a1 1 0 00-1 1v8a1 1 0 001 1h8a1 1 0 001-1V8M8 2h4v4M7 7l5-5"
                      stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </button>
              <button
                className={styles.headerButton}
                onClick={clearConversation}
                title="Clear conversation"
                aria-label="Clear conversation"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M2 4h10M5 4V3a1 1 0 011-1h2a1 1 0 011 1v1M9 7v4M5 7v4M3 4l.5 7.5a1 1 0 001 .5h5a1 1 0 001-.5L11 4"
                    stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </>
          )}
          <button
            className={`${styles.headerButton} ${showSettings ? styles.headerButtonActive : ''}`}
            onClick={() => setShowSettings(!showSettings)}
            title="Settings"
            aria-label="AI Settings"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M7 9a2 2 0 100-4 2 2 0 000 4z" stroke="currentColor" strokeWidth="1.2" />
              <path d="M5.7 1.5l-.3 1.2a4.5 4.5 0 00-1.5.9l-1.2-.3-1.3 2.2 1 .8a4.5 4.5 0 000 1.7l-1 .8 1.3 2.2 1.2-.3c.4.4.9.7 1.5.9l.3 1.2h2.6l.3-1.2c.5-.2 1-.5 1.5-.9l1.2.3 1.3-2.2-1-.8a4.5 4.5 0 000-1.7l1-.8-1.3-2.2-1.2.3a4.5 4.5 0 00-1.5-.9l-.3-1.2H5.7z"
                stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <button
            className={styles.headerButton}
            onClick={() => closePanel(false)}
            title="Close"
            aria-label="Close AI panel"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>

      {showApiKeyForm ? (
        <div className={styles.settingsArea}>
          <ClaudeApiKeyForm onDone={() => setShowSettings(false)} />
        </div>
      ) : (
        <>
          <div className={styles.messages}>
            {messages.length === 0 && (
              <div className={styles.emptyState}>
                <p className={styles.emptyTitle}>
                  Ask {provider === 'ollama' ? 'AI' : 'Claude'} about this post
                </p>
                <p className={styles.emptyHint}>
                  Get a summary, ask questions, or explore related topics.
                </p>
              </div>
            )}
            {messages.map((msg, i) => (
              <ClaudeMessageBubble
                key={i}
                message={msg}
                isStreaming={isStreaming && i === messages.length - 1 && msg.role === 'assistant'}
              />
            ))}
            {error && (
              <div className={styles.error}>{error}</div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <ClaudeChatInput
            onSend={sendMessage}
            onSummarize={summarize}
            isStreaming={isStreaming}
            onStop={stopStreaming}
            isEmpty={messages.length === 0}
            onHandoff={messages.length > 0 ? handleHandoff : undefined}
          />
        </>
      )}
    </div>
  )
}
