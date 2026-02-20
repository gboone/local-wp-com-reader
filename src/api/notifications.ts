import { apiFetch } from './client'
import type { WPNotificationsResponse } from '../types/wordpress'

export async function fetchNotifications(
  options: { before?: number; since?: number } = {}
): Promise<WPNotificationsResponse> {
  const params = new URLSearchParams()

  if (options.before) {
    params.set('before', String(options.before))
  }
  if (options.since) {
    params.set('since', String(options.since))
  }

  const qs = params.toString()
  return apiFetch<WPNotificationsResponse>(
    `/notifications${qs ? `?${qs}` : ''}`
  )
}

export async function markNotificationRead(
  noteId: number
): Promise<{ success: boolean }> {
  return apiFetch<{ success: boolean }>(
    `/notifications/read`,
    {
      method: 'POST',
      body: JSON.stringify({
        counts: { [noteId]: 9999 },
      }),
    }
  )
}
