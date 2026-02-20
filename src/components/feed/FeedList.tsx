import { useEffect, useCallback } from 'react'
import { useSubscribedFeed } from '../../hooks/useSubscriptions'
import { useFeedFilters } from '../../hooks/useFeedFilters'
import { useMarkAsRead } from '../../hooks/useMarkAsRead'
import { useMultiSelect } from '../../hooks/useMultiSelect'
import { useSubscriptionStore } from '../../stores/subscriptionStore'
import { FeedItem } from './FeedItem'
import { FeedFilters } from './FeedFilters'
import { SelectionToolbar } from './SelectionToolbar'
import type { WPPost } from '../../types/wordpress'
import type { FeedPost } from '../../types/app'
import styles from './FeedList.module.css'

interface FeedListProps {
  onSelectPost: (
    post: WPPost,
    siteId: number,
    siteName: string,
    siteURL: string,
    crossPostedTo?: Array<{ siteName: string; siteIcon: string | null }>,
    originalUrl?: string | null,
    originalBlogDomain?: string | null,
    originalTitle?: string | null
  ) => void
  selectedPostId: number | null
}

export function FeedList({ onSelectPost, selectedPostId }: FeedListProps) {
  const subscriptions = useSubscriptionStore((s) => s.subscriptions)
  const { feed, isLoading, isError, refetchAll } = useSubscribedFeed()
  const { markAllRead, markBatchRead } = useMarkAsRead()
  const {
    filteredFeed,
    authorFilter,
    setAuthorFilter,
    tagFilter,
    setTagFilter,
    timeframe,
    setTimeframe,
    titleFilter,
    setTitleFilter,
    titleFilterMode,
    setTitleFilterMode,
    availableAuthors,
    availableTags,
    hasActiveFilters,
    clearFilters,
  } = useFeedFilters(feed)

  const {
    isActive: multiSelectActive,
    selectedCount,
    handleItemClick: handleMultiSelectClick,
    isSelected: isMultiSelected,
    clearSelection,
    selectAll,
    getSelectedItems,
  } = useMultiSelect(filteredFeed)

  const selectFeedItem = useCallback(
    (item: FeedPost) => {
      const cp = item.crossPost
      if (cp?.originalPost && cp.originalSiteId && cp.originalSiteName && cp.originalSiteURL) {
        // Original already resolved in feed cache — use it directly
        onSelectPost(cp.originalPost, cp.originalSiteId, cp.originalSiteName, cp.originalSiteURL, cp.crossPostedTo)
      } else {
        // Pass the cross-post stub with originalUrl + blog domain + title for lazy resolution
        onSelectPost(
          item.post, item.post.site_ID, item.siteName, item.siteURL,
          cp?.crossPostedTo, cp?.originalUrl, cp?.originalBlogDomain, cp?.originalTitle
        )
      }
    },
    [onSelectPost]
  )

  const handleItemClickWrapper = useCallback(
    (index: number, item: FeedPost, event: React.MouseEvent) => {
      const consumed = handleMultiSelectClick(index, event)
      if (!consumed) {
        selectFeedItem(item)
      }
    },
    [handleMultiSelectClick, selectFeedItem]
  )

  const handleMarkSelectedRead = useCallback(async () => {
    const items = getSelectedItems()
    if (items.length > 0) {
      await markBatchRead(items)
      clearSelection()
    }
  }, [getSelectedItems, markBatchRead, clearSelection])

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (filteredFeed.length === 0) return
      if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA' || document.activeElement?.tagName === 'SELECT') return

      const currentIndex = filteredFeed.findIndex((f) => f.post.ID === selectedPostId)

      if (e.key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault()
        const next = Math.min(currentIndex + 1, filteredFeed.length - 1)
        const item = filteredFeed[next]
        selectFeedItem(item)
      } else if (e.key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault()
        const prev = Math.max(currentIndex - 1, 0)
        const item = filteredFeed[prev]
        selectFeedItem(item)
      }
    },
    [filteredFeed, selectedPostId, selectFeedItem]
  )

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleKeyDown])

  if (subscriptions.length === 0) {
    return (
      <div className={styles.empty}>
        <div className={styles.emptyIcon}>📰</div>
        <h3>Your feed is empty</h3>
        <p>Subscribe to blogs from the sidebar to see their posts here.</p>
      </div>
    )
  }

  if (isLoading && feed.length === 0) {
    return (
      <div className={styles.loading}>
        <div className={styles.skeleton} />
        <div className={styles.skeleton} />
        <div className={styles.skeleton} />
      </div>
    )
  }

  if (isError) {
    return (
      <div className={styles.error}>
        <p>Failed to load posts.</p>
        <button onClick={refetchAll} className={styles.retryButton}>
          Retry
        </button>
      </div>
    )
  }

  return (
    <div className={styles.feedList}>
      <div className={styles.header}>
        <h2 className={styles.title}>Feed</h2>
        <div className={styles.headerActions}>
          <button
            className={styles.markReadButton}
            onClick={() => markAllRead()}
            title="Mark all as read"
          >
            ✓ Read
          </button>
          <button
            className={styles.refreshButton}
            onClick={refetchAll}
            title="Refresh feed"
          >
            ↻
          </button>
        </div>
      </div>
      <FeedFilters
        authorFilter={authorFilter}
        setAuthorFilter={setAuthorFilter}
        tagFilter={tagFilter}
        setTagFilter={setTagFilter}
        timeframe={timeframe}
        setTimeframe={setTimeframe}
        titleFilter={titleFilter}
        setTitleFilter={setTitleFilter}
        titleFilterMode={titleFilterMode}
        setTitleFilterMode={setTitleFilterMode}
        availableAuthors={availableAuthors}
        availableTags={availableTags}
        hasActiveFilters={hasActiveFilters}
        clearFilters={clearFilters}
      />
      {multiSelectActive && (
        <SelectionToolbar
          selectedCount={selectedCount}
          onMarkAsRead={handleMarkSelectedRead}
          onSelectAll={selectAll}
          onClear={clearSelection}
        />
      )}
      {filteredFeed.length === 0 && hasActiveFilters ? (
        <div className={styles.noResults}>No posts match the current filters.</div>
      ) : (
        filteredFeed.map((item, index) => (
          <FeedItem
            key={`${item.post.site_ID}-${item.post.ID}`}
            post={item.post}
            siteName={item.siteName}
            siteURL={item.siteURL}
            isSelected={item.post.ID === selectedPostId}
            isRead={item.isRead}
            isMultiSelected={isMultiSelected(item)}
            multiSelectActive={multiSelectActive}
            crossPost={item.crossPost}
            onClick={(e) => handleItemClickWrapper(index, item, e)}
          />
        ))
      )}
    </div>
  )
}
