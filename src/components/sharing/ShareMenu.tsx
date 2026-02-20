import { useState, useCallback } from 'react'
import { CopyWithComment } from './CopyWithComment'
import styles from './ShareMenu.module.css'

interface ShareMenuProps {
  url: string
  title: string
}

type MenuView = 'main' | 'copyComment'

export function ShareMenu({ url, title }: ShareMenuProps) {
  const [showMenu, setShowMenu] = useState(false)
  const [menuView, setMenuView] = useState<MenuView>('main')
  const [copied, setCopied] = useState(false)

  const handleCopyUrl = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback
      const input = document.createElement('input')
      input.value = url
      document.body.appendChild(input)
      input.select()
      document.execCommand('copy')
      document.body.removeChild(input)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
    setShowMenu(false)
  }, [url])

  const handleSystemShare = useCallback(async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url })
      } catch {
        // User cancelled or error
      }
    }
    setShowMenu(false)
  }, [url, title])

  const handleClose = useCallback(() => {
    setShowMenu(false)
    setMenuView('main')
  }, [])

  const handleToggle = useCallback(() => {
    if (showMenu) {
      handleClose()
    } else {
      setShowMenu(true)
      setMenuView('main')
    }
  }, [showMenu, handleClose])

  return (
    <div className={styles.container}>
      <button
        className={styles.shareButton}
        onClick={handleToggle}
        aria-label="Share"
        title="Share"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
          <path
            d="M4 10a2 2 0 100-4 2 2 0 000 4zM12 6a2 2 0 100-4 2 2 0 000 4zM12 14a2 2 0 100-4 2 2 0 000 4zM5.7 7.2l4.6-2.4M5.7 8.8l4.6 2.4"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {showMenu && (
        <>
          <div className={styles.overlay} onClick={handleClose} />
          <div className={styles.menu}>
            {menuView === 'main' && (
              <>
                <button className={styles.menuItem} onClick={handleCopyUrl}>
                  {copied ? '✓ Copied!' : 'Copy URL'}
                </button>
                <button className={styles.menuItem} onClick={() => setMenuView('copyComment')}>
                  Copy with comment…
                </button>
                {typeof navigator.share === 'function' && (
                  <button className={styles.menuItem} onClick={handleSystemShare}>
                    Share…
                  </button>
                )}
              </>
            )}
            {menuView === 'copyComment' && (
              <CopyWithComment url={url} onClose={handleClose} />
            )}
          </div>
        </>
      )}
    </div>
  )
}
