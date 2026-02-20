import { useAuthStore } from '../stores/authStore'

/**
 * All API requests are routed through the local CORS proxy at /api/wpcom.
 * In dev, Vite's server.proxy rewrites /api/wpcom/* → https://public-api.wordpress.com/*
 * In preview/production, the same proxy config is used.
 */
const API_BASE = '/api/wpcom/rest/v1.1'

export class AuthError extends Error {
  constructor() {
    super('Authentication required')
    this.name = 'AuthError'
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = useAuthStore.getState().token
  if (!token) {
    throw new AuthError()
  }

  let url: string
  if (path.startsWith('http')) {
    // Rewrite absolute WordPress.com API URLs through the proxy
    url = path.replace('https://public-api.wordpress.com', '/api/wpcom')
  } else {
    url = `${API_BASE}${path}`
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  })

  if (response.status === 401 || response.status === 403) {
    useAuthStore.getState().clearAuth()
    throw new AuthError()
  }

  if (!response.ok) {
    const errorBody = await response.text()
    throw new ApiError(
      `API error ${response.status}: ${errorBody}`,
      response.status
    )
  }

  return response.json() as Promise<T>
}
