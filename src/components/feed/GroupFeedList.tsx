import { useEffect, useCallback } from 'react'
import { useGroupFeed } from '../../hooks/useGroupFeed'
import { useFeedFilters } from '../../hooks/useFeedFilters'
import { useMarkAsRead } from '../../hooks/useMarkAsRead'
import { useMultiSelect } from '../../hooks/useMultiSelect'
import { FeedItem } from './FeedItem'
import { FeedFilters } from './FeedFilters'
import { SelectionToolbar } from './SelectionToolbar'
import type { WPPost } from '../../types/wordpress'
import type { FeedPost } from '../../types/app'
import styles from './GroupFeedList.module.css'

interface GroupFeedListProps {
  groupId: string
  groupName: string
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

export function GroupFeedList({ groupId, groupName, onSelectPost, selectedPostId }: GroupFeedListProps) {
  const { feed, isLoading, isError, refetchAll } = useGroupFeed(groupId)
  const { markGroupRead, markBatchRead } = useMarkAsRead()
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

  if (feed.length === 0) {
    return (
      <div className={styles.empty}>
        <h3>No posts in {groupName}</h3>
        <p>Add blogs to this group to see their posts here.</p>
      </div>
    )
  }

  return (
    <div className={styles.groupFeedList}>
      <div className={styles.header}>
        <h2 className={styles.title}>{groupName}</h2>
        <div className={styles.headerActions}>
          <button
            className={styles.markReadButton}
            onClick={() => markGroupRead(groupId)}
            title="Mark all as read"
          >
            ✓ Read
          </button>
          <button
            className={styles.refreshButton}
            onClick={refetchAll}
            title="Refresh"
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
