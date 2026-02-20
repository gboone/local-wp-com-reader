import { useState } from 'react'
import { useAuth } from '../../hooks/useAuth'
import { useNotificationStore } from '../../stores/notificationStore'
import { useClaudeStore } from '../../stores/claudeStore'
import { NotificationPanel } from '../notifications/NotificationPanel'
import styles from './Header.module.css'

interface HeaderProps {
  onToggleSidebar: () => void
}

export function Header({ onToggleSidebar }: HeaderProps) {
  const { user, logout } = useAuth()
  const unreadCount = useNotificationStore((s) => s.unreadCount)
  const globalPanelOpen = useClaudeStore((s) => s.globalPanelOpen)
  const toggleGlobalPanel = useClaudeStore((s) => s.toggleGlobalPanel)
  const [showNotifications, setShowNotifications] = useState(false)
  const [showUserMenu, setShowUserMenu] = useState(false)

  return (
    <header className={styles.header}>
      <div className={styles.left}>
        <button
          className={styles.menuButton}
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M2 4h14M2 9h14M2 14h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
        <span className={styles.title}>P2 Reader</span>
      </div>

      <div className={styles.right}>
        <button
          className={`${styles.aiButton} ${globalPanelOpen ? styles.aiButtonActive : ''}`}
          onClick={toggleGlobalPanel}
          aria-label="AI Chat"
          title="AI Chat"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M9 1.5l2.1 4.9L16 9l-4.9 2.1L9 16l-2.1-4.9L2 9l4.9-2.1L9 1.5z"
              stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"
              fill={globalPanelOpen ? 'currentColor' : 'none'} />
          </svg>
        </button>
        <button
          className={styles.notifButton}
          onClick={() => setShowNotifications(!showNotifications)}
          aria-label="Notifications"
        >
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path d="M13.5 6.75a4.5 4.5 0 10-9 0c0 4.5-2.25 5.625-2.25 5.625h13.5S13.5 11.25 13.5 6.75z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10.3 14.625a1.5 1.5 0 01-2.6 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {unreadCount > 0 && (
            <span className={styles.notifBadge}>{unreadCount > 9 ? '9+' : unreadCount}</span>
          )}
        </button>

        {user && (
          <div className={styles.userMenu}>
            <button
              className={styles.avatar}
              onClick={() => setShowUserMenu(!showUserMenu)}
              aria-label="User menu"
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" width={28} height={28} />
              ) : (
                <span>{user.displayName?.charAt(0) || '?'}</span>
              )}
            </button>
            {showUserMenu && (
              <div className={styles.dropdown}>
                <div className={styles.dropdownHeader}>
                  <strong>{user.displayName}</strong>
                  <span>@{user.username}</span>
                </div>
                <button className={styles.dropdownItem} onClick={logout}>
                  Sign out
                </button>
              </div>
            )}
          </div>
        )}

        {showNotifications && (
          <NotificationPanel onClose={() => setShowNotifications(false)} />
        )}
      </div>
    </header>
  )
}
