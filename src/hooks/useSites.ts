import { useQuery } from '@tanstack/react-query'
import { fetchMySites } from '../api/sites'
import { useAuthStore } from '../stores/authStore'

export function useSites() {
  const token = useAuthStore((s) => s.token)

  return useQuery({
    queryKey: ['sites'],
    queryFn: fetchMySites,
    enabled: Boolean(token),
    staleTime: 5 * 60 * 1000, // 5 minutes
    select: (data) => data.sites,
  })
}
