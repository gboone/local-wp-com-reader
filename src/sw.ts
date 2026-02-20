/// <reference lib="webworker" />
import { precacheAndRoute, cleanupOutdatedCaches } from 'workbox-precaching'
import { registerRoute } from 'workbox-routing'
import { StaleWhileRevalidate, NetworkFirst } from 'workbox-strategies'
import { ExpirationPlugin } from 'workbox-expiration'

declare const self: ServiceWorkerGlobalScope

// Precache app shell
cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)

// All API requests go through the /api/wpcom CORS proxy.
// Workbox route matchers match on the proxied path.

// Cache posts (stale-while-revalidate for speed)
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin &&
    url.pathname.startsWith('/api/wpcom/') &&
    url.pathname.includes('/posts'),
  new StaleWhileRevalidate({
    cacheName: 'wpcom-posts',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 200,
        maxAgeSeconds: 24 * 60 * 60,
      }),
    ],
  })
)

// Cache sites (stale-while-revalidate)
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin &&
    url.pathname.startsWith('/api/wpcom/') &&
    url.pathname.includes('/me/sites'),
  new StaleWhileRevalidate({
    cacheName: 'wpcom-sites',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 10,
        maxAgeSeconds: 60 * 60,
      }),
    ],
  })
)

// Cache notifications (network-first for freshness)
registerRoute(
  ({ url }) =>
    url.origin === self.location.origin &&
    url.pathname.startsWith('/api/wpcom/') &&
    url.pathname.includes('/notifications'),
  new NetworkFirst({
    cacheName: 'wpcom-notifications',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 50,
        maxAgeSeconds: 60 * 60,
      }),
    ],
  })
)

// Cache avatars and site icons (these are external, no proxy needed)
registerRoute(
  ({ url }) =>
    url.origin.includes('gravatar.com') ||
    url.origin.includes('wp.com') ||
    url.origin.includes('wordpress.com'),
  new StaleWhileRevalidate({
    cacheName: 'wpcom-images',
    plugins: [
      new ExpirationPlugin({
        maxEntries: 100,
        maxAgeSeconds: 7 * 24 * 60 * 60,
      }),
    ],
  }),
  'GET'
)

// Push notification handler
self.addEventListener('push', (event) => {
  const data = event.data?.json() ?? {}
  event.waitUntil(
    self.registration.showNotification(data.title || 'P2 Reader', {
      body: data.body || 'New activity on your blogs',
      icon: '/icons/icon-192.png',
      badge: '/icons/icon-192.png',
      data: data.payload,
    })
  )
})

// Notification click handler
self.addEventListener('notificationclick', (event) => {
  event.notification.close()

  const payload = event.notification.data
  const targetUrl = payload?.url || '/'

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((clients) => {
        const existingClient = clients.find((c) =>
          c.url.includes(self.location.origin)
        )
        if (existingClient) {
          existingClient.focus()
          existingClient.navigate(targetUrl)
        } else {
          self.clients.openWindow(targetUrl)
        }
      })
  )
})

// Periodic background sync for checking new content
self.addEventListener('periodicsync', ((event: ExtendableEvent & { tag?: string }) => {
  if (event.tag === 'check-new-content') {
    event.waitUntil(performBackgroundCheck())
  }
}) as EventListener)

async function performBackgroundCheck(): Promise<void> {
  try {
    const cache = await caches.open('p2-reader-state')
    const tokenResponse = await cache.match('auth-token')
    if (!tokenResponse) return

    const token = await tokenResponse.text()
    if (!token) return

    // Background fetch goes through the CORS proxy
    const response = await fetch(
      '/api/wpcom/rest/v1.1/notifications',
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    )

    if (!response.ok) return

    const data = await response.json()
    const unreadNotes = data.notes?.filter(
      (n: { unread: number }) => n.unread > 0
    )

    if (unreadNotes && unreadNotes.length > 0) {
      const latestNote = unreadNotes[0]
      await self.registration.showNotification(
        latestNote.subject?.[0]?.text || 'New notification',
        {
          body: latestNote.snippet || 'You have new activity on your blogs',
          icon: '/icons/icon-192.png',
          tag: `wpcom-notif-${latestNote.id}`,
          data: { type: 'wpcom-notification', id: latestNote.id },
        }
      )
    }
  } catch (error) {
    console.error('Background check failed:', error)
  }
}
