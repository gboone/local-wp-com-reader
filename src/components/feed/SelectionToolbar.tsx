import styles from './SelectionToolbar.module.css'

interface SelectionToolbarProps {
  selectedCount: number
  onMarkAsRead: () => void
  onSelectAll: () => void
  onClear: () => void
}

export function SelectionToolbar({
  selectedCount,
  onMarkAsRead,
  onSelectAll,
  onClear,
}: SelectionToolbarProps) {
  return (
    <div className={styles.toolbar}>
      <span className={styles.count}>{selectedCount} selected</span>
      <button className={styles.action} onClick={onMarkAsRead}>
        ✓ Mark as read
      </button>
      <button className={styles.action} onClick={onSelectAll}>
        Select all
      </button>
      <button className={styles.clearAction} onClick={onClear}>
        Clear
      </button>
    </div>
  )
}
