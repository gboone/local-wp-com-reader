import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles/index.css'

// Register service worker
async function registerSW() {
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
        type: 'module',
      })
      console.log('SW registered:', registration.scope)

      // Register periodic sync if supported
      if ('periodicSync' in registration) {
        try {
          await (registration as unknown as { periodicSync: { register: (tag: string, options: { minInterval: number }) => Promise<void> } }).periodicSync.register('check-new-content', {
            minInterval: 15 * 60 * 1000, // 15 minutes
          })
          console.log('Periodic sync registered')
        } catch {
          console.log('Periodic sync not available')
        }
      }
    } catch (error) {
      console.log('SW registration failed:', error)
    }
  }
}

registerSW()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
