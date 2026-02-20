import { useQuery } from '@tanstack/react-query'
import { fetchNotifications } from '../api/notifications'
import { useAuthStore } from '../stores/authStore'
import { useNotificationStore } from '../stores/notificationStore'
import { useEffect } from 'react'

export function useNotifications() {
  const token = useAuthStore((s) => s.token)
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount)

  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: () => fetchNotifications(),
    enabled: Boolean(token),
    refetchInterval: 30 * 1000, // Poll every 30 seconds
    staleTime: 15 * 1000,
  })

  useEffect(() => {
    if (query.data?.notes) {
      const unread = query.data.notes.filter((n) => n.unread > 0).length
      setUnreadCount(unread)
    }
  }, [query.data, setUnreadCount])

  return query
}
