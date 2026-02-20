import { useState, useCallback } from 'react'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { FeedList } from '../feed/FeedList'
import { GroupFeedList } from '../feed/GroupFeedList'
import { PostDetail } from '../feed/PostDetail'
import { BlogView } from '../blogs/BlogView'
import { ClaudePanel } from '../claude/ClaudePanel'
import { GlobalChatPanel } from '../claude/GlobalChatPanel'
import { ErrorBoundary } from '../common/ErrorBoundary'
import { useClaudeStore } from '../../stores/claudeStore'
import type { WPPost } from '../../types/wordpress'
import styles from './AppShell.module.css'

interface SelectedPost {
  post: WPPost
  siteId: number
  siteName: string
  siteURL: string
  crossPostedTo?: Array<{ siteName: string; siteIcon: string | null }>
  originalUrl?: string | null
  originalBlogDomain?: string | null
  originalTitle?: string | null
}

type View = 'feed' | 'blog' | 'group'

export function AppShell() {
  const [view, setView] = useState<View>('feed')
  const [selectedBlogId, setSelectedBlogId] = useState<number | null>(null)
  const [selectedBlogName, setSelectedBlogName] = useState<string>('')
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null)
  const [selectedGroupName, setSelectedGroupName] = useState<string>('')
  const [selectedPost, setSelectedPost] = useState<SelectedPost | null>(null)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const claudePanelOpen = useClaudeStore((s) => s.panelOpen)
  const globalPanelOpen = useClaudeStore((s) => s.globalPanelOpen)

  const handleSelectBlog = useCallback((siteId: number, siteName: string) => {
    setSelectedBlogId(siteId)
    setSelectedBlogName(siteName)
    setSelectedGroupId(null)
    setView('blog')
    setSelectedPost(null)
  }, [])

  const handleSelectGroup = useCallback((groupId: string, groupName: string) => {
    setSelectedGroupId(groupId)
    setSelectedGroupName(groupName)
    setSelectedBlogId(null)
    setView('group')
    setSelectedPost(null)
  }, [])

  const handleShowFeed = useCallback(() => {
    setView('feed')
    setSelectedBlogId(null)
    setSelectedGroupId(null)
    setSelectedPost(null)
  }, [])

  const handleSelectPost = useCallback((
    post: WPPost,
    siteId: number,
    siteName: string,
    siteURL: string,
    crossPostedTo?: Array<{ siteName: string; siteIcon: string | null }>,
    originalUrl?: string | null,
    originalBlogDomain?: string | null,
    originalTitle?: string | null
  ) => {
    setSelectedPost({ post, siteId, siteName, siteURL, crossPostedTo, originalUrl, originalBlogDomain, originalTitle })
  }, [])

  const handleClosePost = useCallback(() => {
    setSelectedPost(null)
  }, [])

  return (
    <div className={styles.shell}>
      <Header onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)} />
      <div className={styles.main}>
        <aside className={`${styles.sidebar} ${sidebarCollapsed ? styles.collapsed : ''}`}>
          <Sidebar
            onSelectBlog={handleSelectBlog}
            onSelectGroup={handleSelectGroup}
            onShowFeed={handleShowFeed}
            activeView={view}
            activeBlogId={selectedBlogId}
            activeGroupId={selectedGroupId}
          />
        </aside>
        <main className={styles.content}>
          <ErrorBoundary>
            <div className={`${styles.list} ${selectedPost ? styles.listNarrow : ''}`}>
              {view === 'feed' ? (
                <FeedList
                  onSelectPost={handleSelectPost}
                  selectedPostId={selectedPost?.post.ID ?? null}
                />
              ) : view === 'group' && selectedGroupId ? (
                <GroupFeedList
                  groupId={selectedGroupId}
                  groupName={selectedGroupName}
                  onSelectPost={handleSelectPost}
                  selectedPostId={selectedPost?.post.ID ?? null}
                />
              ) : view === 'blog' && selectedBlogId ? (
                <BlogView
                  siteId={selectedBlogId}
                  siteName={selectedBlogName}
                  onSelectPost={handleSelectPost}
                  selectedPostId={selectedPost?.post.ID ?? null}
                />
              ) : null}
            </div>
          </ErrorBoundary>
          {selectedPost && (
            <div className={styles.detail}>
              <ErrorBoundary>
                <PostDetail
                  post={selectedPost.post}
                  siteId={selectedPost.siteId}
                  siteName={selectedPost.siteName}
                  siteURL={selectedPost.siteURL}
                  crossPostedTo={selectedPost.crossPostedTo}
                  originalUrl={selectedPost.originalUrl}
                  originalBlogDomain={selectedPost.originalBlogDomain}
                  originalTitle={selectedPost.originalTitle}
                  onClose={handleClosePost}
                />
                {claudePanelOpen && (
                  <ClaudePanel
                    siteId={selectedPost.siteId}
                    postId={selectedPost.post.ID}
                    post={selectedPost.post}
                    siteName={selectedPost.siteName}
                  />
                )}
              </ErrorBoundary>
            </div>
          )}
        </main>
        {globalPanelOpen && <GlobalChatPanel />}
      </div>
    </div>
  )
}
