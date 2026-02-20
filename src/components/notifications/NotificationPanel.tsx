import { useState } from 'react'
import { useNotifications } from '../../hooks/useNotifications'
import { NotificationItem } from './NotificationItem'
import { NotificationSettings } from './NotificationSettings'
import styles from './NotificationPanel.module.css'

interface NotificationPanelProps {
  onClose: () => void
}

export function NotificationPanel({ onClose }: NotificationPanelProps) {
  const { data, isLoading } = useNotifications()
  const [showSettings, setShowSettings] = useState(false)

  return (
    <>
      <div className={styles.overlay} onClick={onClose} />
      <div className={styles.panel}>
        <div className={styles.header}>
          <h3 className={styles.title}>
            {showSettings ? 'Notification Settings' : 'Notifications'}
          </h3>
          <div className={styles.headerActions}>
            <button
              className={styles.settingsButton}
              onClick={() => setShowSettings(!showSettings)}
              title={showSettings ? 'Show notifications' : 'Settings'}
            >
              {showSettings ? '← Back' : '⚙'}
            </button>
          </div>
        </div>

        {showSettings ? (
          <NotificationSettings />
        ) : (
          <div className={styles.list}>
            {isLoading && (
              <div className={styles.loading}>Loading notifications…</div>
            )}

            {data?.notes && data.notes.length > 0 ? (
              data.notes.map((note) => (
                <NotificationItem key={note.id} notification={note} />
              ))
            ) : (
              !isLoading && (
                <div className={styles.empty}>No notifications</div>
              )
            )}
          </div>
        )}
      </div>
    </>
  )
}
