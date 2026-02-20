import { useState } from 'react'
import { useNotificationStore } from '../../stores/notificationStore'
import { validatePattern } from '../../lib/regexEngine'
import { requestNotificationPermission } from '../../lib/notificationTriggers'
import styles from './NotificationSettings.module.css'

export function NotificationSettings() {
  const {
    patterns,
    notificationsEnabled,
    setNotificationsEnabled,
    addPattern,
    removePattern,
    togglePattern,
  } = useNotificationStore()

  const [newPattern, setNewPattern] = useState('')
  const [newLabel, setNewLabel] = useState('')
  const [newFlags, setNewFlags] = useState('i')
  const [newAppliesTo, setNewAppliesTo] = useState<'posts' | 'comments' | 'both'>('both')
  const [error, setError] = useState<string | null>(null)

  const handleEnableNotifications = async () => {
    const granted = await requestNotificationPermission()
    setNotificationsEnabled(granted)
  }

  const handleAddPattern = () => {
    if (!newPattern.trim() || !newLabel.trim()) {
      setError('Pattern and label are required')
      return
    }

    const validationError = validatePattern(newPattern, newFlags)
    if (validationError) {
      setError(validationError)
      return
    }

    addPattern({
      pattern: newPattern,
      flags: newFlags,
      label: newLabel,
      enabled: true,
      appliesTo: newAppliesTo,
    })

    setNewPattern('')
    setNewLabel('')
    setNewFlags('i')
    setNewAppliesTo('both')
    setError(null)
  }

  return (
    <div className={styles.settings}>
      <div className={styles.section}>
        <div className={styles.toggle}>
          <label>
            <input
              type="checkbox"
              checked={notificationsEnabled}
              onChange={() =>
                notificationsEnabled
                  ? setNotificationsEnabled(false)
                  : handleEnableNotifications()
              }
            />
            <span>Browser notifications</span>
          </label>
          {!notificationsEnabled && (
            <p className={styles.hint}>
              Enable to receive notifications for new comments, likes, and pattern matches.
            </p>
          )}
        </div>
      </div>

      <div className={styles.section}>
        <h4 className={styles.sectionTitle}>Regex Pattern Alerts</h4>
        <p className={styles.hint}>
          Get notified when new posts or comments match a regex pattern on subscribed blogs.
        </p>

        <div className={styles.addForm}>
          <input
            type="text"
            className={styles.input}
            placeholder="Label (e.g., 'Deploy mentions')"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
          />
          <input
            type="text"
            className={styles.input}
            placeholder="Regex pattern (e.g., deploy|release)"
            value={newPattern}
            onChange={(e) => {
              setNewPattern(e.target.value)
              setError(null)
            }}
          />
          <div className={styles.formRow}>
            <input
              type="text"
              className={styles.flagsInput}
              placeholder="Flags"
              value={newFlags}
              onChange={(e) => setNewFlags(e.target.value)}
            />
            <select
              className={styles.select}
              value={newAppliesTo}
              onChange={(e) => setNewAppliesTo(e.target.value as 'posts' | 'comments' | 'both')}
            >
              <option value="both">Posts & Comments</option>
              <option value="posts">Posts only</option>
              <option value="comments">Comments only</option>
            </select>
            <button className={styles.addButton} onClick={handleAddPattern}>
              Add
            </button>
          </div>
          {error && <p className={styles.error}>{error}</p>}
        </div>

        {patterns.length > 0 && (
          <div className={styles.patternList}>
            {patterns.map((p) => (
              <div key={p.id} className={styles.patternItem}>
                <input
                  type="checkbox"
                  checked={p.enabled}
                  onChange={() => togglePattern(p.id)}
                />
                <div className={styles.patternInfo}>
                  <span className={styles.patternLabel}>{p.label}</span>
                  <code className={styles.patternRegex}>
                    /{p.pattern}/{p.flags}
                  </code>
                  <span className={styles.patternScope}>{p.appliesTo}</span>
                </div>
                <button
                  className={styles.removeButton}
                  onClick={() => removePattern(p.id)}
                  aria-label="Remove pattern"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
