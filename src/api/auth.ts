const WPCOM_AUTH_URL = 'https://public-api.wordpress.com/oauth2/authorize'
const CLIENT_ID = import.meta.env.VITE_WPCOM_CLIENT_ID as string
const REDIRECT_URI = import.meta.env.VITE_WPCOM_REDIRECT_URI as string || `${window.location.origin}/callback`

export function getAuthUrl(): string {
  const state = crypto.randomUUID()
  sessionStorage.setItem('oauth_state', state)

  const params = new URLSearchParams({
    client_id: CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: 'token',
    scope: 'global',
    state,
  })

  return `${WPCOM_AUTH_URL}?${params}`
}

export interface OAuthResult {
  token: string
  expiresIn: number
}

export function parseOAuthCallback(hash: string): OAuthResult | null {
  const params = new URLSearchParams(hash.replace('#', ''))
  const token = params.get('access_token')
  const expiresIn = Number(params.get('expires_in'))
  const state = params.get('state')

  if (!token) return null

  const storedState = sessionStorage.getItem('oauth_state')
  if (state !== storedState) {
    console.warn('OAuth state mismatch')
    return null
  }

  sessionStorage.removeItem('oauth_state')
  return { token, expiresIn }
}

export function isConfigured(): boolean {
  return Boolean(CLIENT_ID)
}
