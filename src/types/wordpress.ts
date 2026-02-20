export interface WPSite {
  ID: number
  name: string
  description: string
  URL: string
  icon: { img: string; ico: string } | null
  is_private: boolean
  subscribers_count: number
  lang: string
  visible: boolean
  is_multisite: boolean
  options?: {
    updated_at?: string
    [key: string]: unknown
  }
}

export interface WPAuthor {
  ID: number
  login: string
  name: string
  nice_name: string
  URL: string
  avatar_URL: string
  profile_URL: string
}

export interface WPTag {
  ID: number
  name: string
  slug: string
  description: string
  post_count: number
}

export interface WPCategory {
  ID: number
  name: string
  slug: string
  description: string
  post_count: number
  parent: number
}

export interface WPAttachment {
  ID: number
  URL: string
  guid: string
  mime_type: string
  width: number
  height: number
}

export interface WPPost {
  ID: number
  site_ID: number
  author: WPAuthor
  date: string
  modified: string
  title: string
  URL: string
  short_URL: string
  content: string
  excerpt: string
  slug: string
  status: string
  like_count: number
  i_like: boolean
  comment_count: number
  tags: Record<string, WPTag>
  categories: Record<string, WPCategory>
  attachments: Record<string, WPAttachment>
  featured_image: string
  metadata?: Array<{ key: string; value: string }>
}

export interface WPComment {
  ID: number
  post: { ID: number; title: string; type: string; link: string }
  author: WPAuthor
  date: string
  content: string
  status: string
  parent: { ID: number } | false
  like_count: number
  i_like: boolean
}

export interface WPNotification {
  id: number
  type: string
  unread: number
  timestamp: number
  subject: Array<{ text: string; icon?: string; noticon?: string }>
  body: Array<{ text: string; ranges?: unknown[] }>
  snippet: string
  url?: string
}

export interface WPSitesResponse {
  sites: WPSite[]
}

export interface WPPostsResponse {
  found: number
  posts: WPPost[]
}

export interface WPCommentsResponse {
  found: number
  comments: WPComment[]
}

export interface WPNotificationsResponse {
  notes: WPNotification[]
  last_seen_time: number
}

export interface WPMeResponse {
  ID: number
  display_name: string
  username: string
  avatar_URL: string
  primary_blog: number
}

export interface WPLikeResponse {
  success: boolean
  i_like: boolean
  like_count: number
}
