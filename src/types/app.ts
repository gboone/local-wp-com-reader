export interface Subscription {
  siteId: number
  siteName: string
  siteURL: string
  siteIcon: string | null
  subscribedAt: number
  groupId: string | null
}

export interface SubscriptionGroup {
  id: string
  name: string
  order: number
  collapsed: boolean
}

export interface RegexNotificationPattern {
  id: string
  pattern: string
  flags: string
  label: string
  enabled: boolean
  appliesTo: 'posts' | 'comments' | 'both'
}

export interface ReadState {
  postId: number
  siteId: number
  readAt: number
}

export interface CommentNode {
  ID: number
  post: { ID: number; title: string; type: string; link: string }
  author: {
    ID: number
    login: string
    name: string
    nice_name: string
    URL: string
    avatar_URL: string
    profile_URL: string
  }
  date: string
  content: string
  status: string
  parent: { ID: number } | false
  like_count: number
  i_like: boolean
  children: CommentNode[]
}

export interface FeedPost {
  post: import('./wordpress').WPPost
  siteName: string
  siteURL: string
  siteIcon: string | null
  isRead: boolean
  crossPost?: {
    originalTitle: string
    originalUrl: string | null
    originalBlogDomain: string | null
    originalPost?: import('./wordpress').WPPost
    originalSiteId?: number
    originalSiteName?: string
    originalSiteURL?: string
    type: 'x-post' | 'x-comment'
    crossPostedTo: Array<{ siteName: string; siteIcon: string | null }>
  }
}
