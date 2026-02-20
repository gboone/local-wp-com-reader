import { useState, useRef, useEffect } from 'react'
import { useGlobalChat } from '../../hooks/useGlobalChat'
import { useClaudeStore } from '../../stores/claudeStore'
import { useSubscriptionStore } from '../../stores/subscriptionStore'
import { handoffToLibreChat } from '../../lib/libreChatHandoff'
import { ClaudeMessageBubble } from './ClaudeMessageBubble'
import { ClaudeApiKeyForm } from './ClaudeApiKeyForm'
import type { Timeframe } from '../../hooks/useFeedFilters'
import styles from './GlobalChatPanel.module.css'

export function GlobalChatPanel() {
  const closePanel = useClaudeStore((s) => s.setGlobalPanelOpen)
  const libreChatUrl = useClaudeStore((s) => s.libreChatUrl)
  const provider = useClaudeStore((s) => s.provider)

  const groups = useSubscriptionStore((s) => s.groups)

  const [groupId, setGroupId] = useState<string | null>(null)
  const [timeframe, setTimeframe] = useState<Timeframe>('week')
  const [showSettings, setShowSettings] = useState(false)
  const [copiedToLibreChat, setCopiedToLibreChat] = useState(false)
  const [input, setInput] = useState('')

  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const {
    messages,
    isStreaming,
    error,
    sendMessage,
    summarizeActivity,
    generateFollowUps,
    stopStreaming,
    clearConversation,
    isConfigured,
    scopedPosts,
    scopeLabel,
  } = useGlobalChat(groupId, timeframe)

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current
    if (el) {
      el.style.height = 'auto'
      el.style.height = Math.min(el.scrollHeight, 120) + 'px'
    }
  }, [input])

  const handleScopeChange = (newGroupId: string | null, newTimeframe: Timeframe) => {
    if (newGroupId !== groupId || newTimeframe !== timeframe) {
      if (messages.length > 0) {
        clearConversation()
      }
      setGroupId(newGroupId)
      setTimeframe(newTimeframe)
    }
  }

  const handleSubmit = () => {
    const text = input.trim()
    if (!text || isStreaming) return
    sendMessage(text)
    setInput('')
  }

  const handleHandoff = async () => {
    const title = `P2 Digest: ${scopeLabel.groupName} (${scopeLabel.timeframeLabel})`
    const contextSummary = scopedPosts
      .slice(0, 10)
      .map((p) => `- "${p.post.title}" on ${p.siteName} (${p.post.author.name})`)
      .join('\n')
    const pseudoContent = `<p>${scopedPosts.length} posts from ${scopeLabel.groupName}:</p><p>${contextSummary}</p>`

    const success = await handoffToLibreChat(libreChatUrl, title, pseudoContent, messages)
    if (success) {
      setCopiedToLibreChat(true)
      setTimeout(() => setCopiedToLibreChat(false), 2000)
    }
  }

  const showApiKeyForm = !isConfigured || showSettings

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <span className={styles.headerTitle}>✦ AI Chat</span>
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
            aria-label="Close AI chat"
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
          <div className={styles.scopeBar}>
            <select
              className={styles.scopeSelect}
              value={groupId ?? ''}
              onChange={(e) => handleScopeChange(e.target.value || null, timeframe)}
            >
              <option value="">All blogs</option>
              {groups
                .sort((a, b) => a.order - b.order)
                .map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
            </select>
            <select
              className={styles.scopeSelect}
              value={timeframe}
              onChange={(e) => handleScopeChange(groupId, e.target.value as Timeframe)}
            >
              <option value="today">Today</option>
              <option value="week">This week</option>
              <option value="month">This month</option>
              <option value="all">All time</option>
            </select>
            <span className={styles.scopeCount}>
              {scopedPosts.length} post{scopedPosts.length !== 1 ? 's' : ''}
            </span>
          </div>

          <div className={styles.messages}>
            {messages.length === 0 && (
              <div className={styles.emptyState}>
                <p className={styles.emptyTitle}>
                  Ask {provider === 'ollama' ? 'AI' : 'Claude'} about your feed
                </p>
                <p className={styles.emptyHint}>
                  Summarize activity, generate follow-ups, or ask questions across {scopeLabel.groupName.toLowerCase()}.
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

          <div className={styles.inputArea}>
            {messages.length === 0 && !isStreaming && scopedPosts.length > 0 && (
              <div className={styles.quickActions}>
                <button className={styles.quickAction} onClick={summarizeActivity}>
                  ✦ Summarize recent activity
                </button>
                <button className={styles.quickAction} onClick={generateFollowUps}>
                  ☐ Generate follow-up checklist
                </button>
              </div>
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
                placeholder={messages.length === 0 ? 'Ask about your feed...' : 'Follow up...'}
                rows={1}
                disabled={isStreaming}
              />
              {isStreaming ? (
                <button className={styles.stopButton} onClick={stopStreaming} title="Stop generating">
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
                    <path d="M2 8l12-6-4 14-3-5-5-3z" fill="currentColor" />
                  </svg>
                </button>
              )}
            </div>
            {messages.length > 0 && !isStreaming && (
              <button className={styles.handoffButton} onClick={handleHandoff}>
                Continue in LibreChat ↗
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}
