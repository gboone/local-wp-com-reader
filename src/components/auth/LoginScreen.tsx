import { useAuth } from '../../hooks/useAuth'
import { isConfigured } from '../../api/auth'
import styles from './LoginScreen.module.css'

export function LoginScreen() {
  const { login } = useAuth()
  const configured = isConfigured()

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.logo}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect width="48" height="48" rx="12" fill="#1e3a5f" />
            <text x="50%" y="55%" dominantBaseline="middle" textAnchor="middle" fill="white" fontSize="24" fontWeight="bold">P2</text>
          </svg>
        </div>
        <h1 className={styles.title}>P2 Reader</h1>
        <p className={styles.subtitle}>
          A reader for your WordPress.com blogs
        </p>

        {configured ? (
          <button className={styles.loginButton} onClick={login}>
            Sign in with WordPress.com
          </button>
        ) : (
          <div className={styles.configWarning}>
            <p>
              <strong>Setup required:</strong> Create a{' '}
              <code>.env.local</code> file with your WordPress.com app
              credentials.
            </p>
            <pre className={styles.configExample}>
              {`VITE_WPCOM_CLIENT_ID=your_app_id
VITE_WPCOM_REDIRECT_URI=http://localhost:5173/callback`}
            </pre>
            <p>
              Register an app at{' '}
              <a
                href="https://developer.wordpress.com/apps/"
                target="_blank"
                rel="noopener noreferrer"
              >
                developer.wordpress.com/apps
              </a>
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
