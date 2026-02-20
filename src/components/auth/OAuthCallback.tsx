import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { parseOAuthCallback } from '../../api/auth'
import { useAuthStore } from '../../stores/authStore'
import styles from './LoginScreen.module.css'

export function OAuthCallback() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const hash = window.location.hash
    if (!hash) {
      setError('No authentication data received')
      return
    }

    const result = parseOAuthCallback(hash)
    if (!result) {
      setError('Failed to parse authentication response. State mismatch or missing token.')
      return
    }

    setAuth(result.token, result.expiresIn)

    // Clean up the hash
    window.history.replaceState(null, '', '/callback')

    // Navigate to the main app
    navigate('/', { replace: true })
  }, [navigate, setAuth])

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.card}>
          <h1 className={styles.title}>Authentication Error</h1>
          <p className={styles.subtitle}>{error}</p>
          <button className={styles.loginButton} onClick={() => navigate('/')}>
            Try Again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Signing in…</h1>
        <p className={styles.subtitle}>Please wait while we complete authentication.</p>
      </div>
    </div>
  )
}
