import { useState, useCallback, useEffect } from 'react'
import type { FeedPost } from '../types/app'

interface MultiSelectState {
  selectedKeys: Set<string>
  lastClickedIndex: number | null
}

function makeKey(item: FeedPost): string {
  return `${item.post.site_ID}-${item.post.ID}`
}

export function useMultiSelect(feed: FeedPost[]) {
  const [state, setState] = useState<MultiSelectState>({
    selectedKeys: new Set(),
    lastClickedIndex: null,
  })

  const isActive = state.selectedKeys.size > 0

  const clearSelection = useCallback(() => {
    setState({ selectedKeys: new Set(), lastClickedIndex: null })
  }, [])

  // Clear selection when feed changes significantly (e.g., filter change)
  useEffect(() => {
    // Only clear if selected items are no longer in the feed
    setState((prev) => {
      const feedKeys = new Set(feed.map(makeKey))
      const remaining = new Set<string>()
      for (const key of prev.selectedKeys) {
        if (feedKeys.has(key)) remaining.add(key)
      }
      if (remaining.size === prev.selectedKeys.size) return prev
      return { selectedKeys: remaining, lastClickedIndex: null }
    })
  }, [feed])

  /**
   * Handle a click on a feed item.
   * Returns true if the click was consumed by multi-select (don't open detail).
   * Returns false if it was a normal click (open detail as usual).
   */
  const handleItemClick = useCallback(
    (index: number, event: React.MouseEvent): boolean => {
      const metaKey = event.metaKey || event.ctrlKey
      const shiftKey = event.shiftKey

      if (!metaKey && !shiftKey) {
        // Normal click — if multi-select is active, clear it; otherwise pass through
        if (isActive) {
          clearSelection()
          return true // consumed — don't open detail
        }
        return false // normal click — open detail
      }

      if (metaKey && !shiftKey) {
        // Toggle individual item
        setState((prev) => {
          const key = makeKey(feed[index])
          const next = new Set(prev.selectedKeys)
          if (next.has(key)) {
            next.delete(key)
          } else {
            next.add(key)
          }
          return { selectedKeys: next, lastClickedIndex: index }
        })
        return true
      }

      if (shiftKey) {
        // Range select from last clicked index
        setState((prev) => {
          const anchor = prev.lastClickedIndex ?? 0
          const start = Math.min(anchor, index)
          const end = Math.max(anchor, index)
          const next = new Set(prev.selectedKeys)
          for (let i = start; i <= end; i++) {
            next.add(makeKey(feed[i]))
          }
          return { selectedKeys: next, lastClickedIndex: index }
        })
        return true
      }

      return false
    },
    [feed, isActive, clearSelection]
  )

  const isSelected = useCallback(
    (item: FeedPost): boolean => {
      return state.selectedKeys.has(makeKey(item))
    },
    [state.selectedKeys]
  )

  const selectAll = useCallback(() => {
    const allKeys = new Set(feed.map(makeKey))
    setState({ selectedKeys: allKeys, lastClickedIndex: null })
  }, [feed])

  const getSelectedItems = useCallback((): Array<{ siteId: number; postId: number }> => {
    return feed
      .filter((item) => state.selectedKeys.has(makeKey(item)))
      .map((item) => ({ siteId: item.post.site_ID, postId: item.post.ID }))
  }, [feed, state.selectedKeys])

  // Escape key clears selection
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isActive) {
        clearSelection()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isActive, clearSelection])

  return {
    isActive,
    selectedCount: state.selectedKeys.size,
    handleItemClick,
    isSelected,
    clearSelection,
    selectAll,
    getSelectedItems,
  }
}
