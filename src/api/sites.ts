import { apiFetch } from './client'
import type { WPSitesResponse, WPMeResponse } from '../types/wordpress'

export async function fetchMySites(): Promise<WPSitesResponse> {
  return apiFetch<WPSitesResponse>('/me/sites?fields=ID,name,description,URL,icon,is_private,visible,options&options=updated_at&site_visibility=all')
}

export async function fetchMe(): Promise<WPMeResponse> {
  return apiFetch<WPMeResponse>('/me')
}
