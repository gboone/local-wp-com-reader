import { useState, useMemo, useRef, useEffect, useCallback } from 'react'
import { useSites } from '../../hooks/useSites'
import { useSubscriptionStore } from '../../stores/subscriptionStore'
import { useUnreadCounts } from '../../hooks/useUnreadCounts'
import { useMarkAsRead } from '../../hooks/useMarkAsRead'
import { matchesSiteQuery } from '../../lib/siteUtils'
import type { WPSite } from '../../types/wordpress'
import type { SubscriptionGroup } from '../../types/app'
import styles from './Sidebar.module.css'

interface SidebarProps {
  onSelectBlog: (siteId: number, siteName: string) => void
  onSelectGroup: (groupId: string, groupName: string) => void
  onShowFeed: () => void
  activeView: 'feed' | 'blog' | 'group'
  activeBlogId: number | null
  activeGroupId: string | null
}

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000

function isSiteInactive(site: WPSite): boolean {
  const updatedAt = site.options?.updated_at
  if (!updatedAt) return false
  const lastUpdate = new Date(updatedAt).getTime()
  return Date.now() - lastUpdate > ONE_YEAR_MS
}

export function Sidebar({ onSelectBlog, onSelectGroup, onShowFeed, activeView, activeBlogId, activeGroupId }: SidebarProps) {
  const { data: sites, isLoading, isError } = useSites()
  const { unreadCounts, groupUnreadCount } = useUnreadCounts()
  const { markSiteRead, markGroupRead } = useMarkAsRead()
  const {
    subscriptions,
    groups,
    isSubscribed,
    subscribe,
    unsubscribe,
    createGroup,
    renameGroup,
    deleteGroup,
    toggleGroupCollapsed,
    assignToGroup,
  } = useSubscriptionStore()
  const [searchQuery, setSearchQuery] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const [showNewGroup, setShowNewGroup] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const newGroupRef = useRef<HTMLInputElement>(null)
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null)
  const [editingGroupName, setEditingGroupName] = useState('')
  const [groupMenuOpen, setGroupMenuOpen] = useState<string | null>(null)
  const [siteMenuOpen, setSiteMenuOpen] = useState<number | null>(null)

  // Keyboard shortcut: / to focus search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault()
        searchRef.current?.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Focus new group input when shown
  useEffect(() => {
    if (showNewGroup) {
      newGroupRef.current?.focus()
    }
  }, [showNewGroup])

  const sortedGroups = useMemo(
    () => [...groups].sort((a, b) => a.order - b.order),
    [groups]
  )

  const filteredSites = useMemo(() => {
    if (!sites) return { subscribed: [], unsubscribed: [], inactive: [] }
    const query = searchQuery.trim()
    const filtered = query ? sites.filter((s) => matchesSiteQuery(s, query)) : sites
    const unsubscribed = filtered.filter((s) => !isSubscribed(s.ID))
    return {
      subscribed: filtered.filter((s) => isSubscribed(s.ID)),
      unsubscribed: unsubscribed.filter((s) => !isSiteInactive(s)),
      inactive: unsubscribed.filter((s) => isSiteInactive(s)),
    }
  }, [sites, searchQuery, isSubscribed])

  // Group subscribed sites by groupId
  const groupedSubscribed = useMemo(() => {
    const ungrouped = filteredSites.subscribed.filter((site) => {
      const sub = subscriptions.find((s) => s.siteId === site.ID)
      return !sub?.groupId
    })

    const byGroup = new Map<string, WPSite[]>()
    for (const group of sortedGroups) {
      byGroup.set(group.id, [])
    }
    for (const site of filteredSites.subscribed) {
      const sub = subscriptions.find((s) => s.siteId === site.ID)
      if (sub?.groupId && byGroup.has(sub.groupId)) {
        byGroup.get(sub.groupId)!.push(site)
      }
    }

    return { ungrouped, byGroup }
  }, [filteredSites.subscribed, subscriptions, sortedGroups])

  const handleToggleSubscription = (site: WPSite, e: React.MouseEvent) => {
    e.stopPropagation()
    if (isSubscribed(site.ID)) {
      unsubscribe(site.ID)
    } else {
      subscribe(site)
    }
  }

  const handleCreateGroup = useCallback(() => {
    const name = newGroupName.trim()
    if (!name) return
    createGroup(name)
    setNewGroupName('')
    setShowNewGroup(false)
  }, [newGroupName, createGroup])

  const handleStartRename = useCallback((group: SubscriptionGroup) => {
    setEditingGroupId(group.id)
    setEditingGroupName(group.name)
    setGroupMenuOpen(null)
  }, [])

  const handleFinishRename = useCallback(() => {
    if (editingGroupId && editingGroupName.trim()) {
      renameGroup(editingGroupId, editingGroupName.trim())
    }
    setEditingGroupId(null)
    setEditingGroupName('')
  }, [editingGroupId, editingGroupName, renameGroup])

  const handleDeleteGroup = useCallback((groupId: string) => {
    deleteGroup(groupId)
    setGroupMenuOpen(null)
  }, [deleteGroup])

  const handleAssignToGroup = useCallback((siteId: number, groupId: string | null) => {
    assignToGroup(siteId, groupId)
    setSiteMenuOpen(null)
  }, [assignToGroup])

  const totalResults = filteredSites.subscribed.length + filteredSites.unsubscribed.length + filteredSites.inactive.length
  const hasQuery = searchQuery.trim().length > 0
  const hasSubscribed = filteredSites.subscribed.length > 0

  return (
    <nav className={styles.sidebar}>
      <button
        className={`${styles.feedButton} ${activeView === 'feed' ? styles.active : ''}`}
        onClick={onShowFeed}
      >
        <span className={styles.feedIcon}>📰</span>
        <span>Your Feed</span>
        {subscriptions.length > 0 && (
          <span className={styles.badge}>{subscriptions.length}</span>
        )}
      </button>

      <div className={styles.searchWrapper}>
        <svg className={styles.searchIcon} width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="6" cy="6" r="4.5" stroke="currentColor" strokeWidth="1.3" />
          <path d="M9.5 9.5L12.5 12.5" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
        <input
          ref={searchRef}
          type="text"
          className={styles.searchInput}
          placeholder="Search blogs…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Search blogs by name or URL"
        />
        {hasQuery && (
          <button
            className={styles.searchClear}
            onClick={() => setSearchQuery('')}
            aria-label="Clear search"
          >
            ×
          </button>
        )}
      </div>

      {isLoading && (
        <div className={styles.loading}>Loading blogs…</div>
      )}

      {isError && (
        <div className={styles.error}>Failed to load blogs</div>
      )}

      {hasQuery && totalResults === 0 && !isLoading && (
        <div className={styles.noResults}>No blogs matching "{searchQuery}"</div>
      )}

      {/* Subscribed section with groups */}
      {hasSubscribed && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Subscribed</h3>
            <button
              className={styles.addGroupButton}
              onClick={() => setShowNewGroup(true)}
              title="New group"
              aria-label="Create new group"
            >
              +
            </button>
          </div>

          {/* New group input */}
          {showNewGroup && (
            <div className={styles.newGroupForm}>
              <input
                ref={newGroupRef}
                type="text"
                className={styles.newGroupInput}
                placeholder="Group name…"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleCreateGroup()
                  if (e.key === 'Escape') { setShowNewGroup(false); setNewGroupName('') }
                }}
                onBlur={() => {
                  if (!newGroupName.trim()) setShowNewGroup(false)
                }}
              />
              <button
                className={styles.newGroupSave}
                onClick={handleCreateGroup}
                disabled={!newGroupName.trim()}
              >
                Add
              </button>
            </div>
          )}

          {/* Render each group */}
          {sortedGroups.map((group) => {
            const groupSites = groupedSubscribed.byGroup.get(group.id) || []
            // In search mode, skip empty groups
            if (hasQuery && groupSites.length === 0) return null

            return (
              <div key={group.id} className={styles.group}>
                <div className={styles.groupHeader}>
                  <button
                    className={styles.groupToggle}
                    onClick={() => toggleGroupCollapsed(group.id)}
                    aria-label={group.collapsed ? 'Expand group' : 'Collapse group'}
                  >
                    <span className={`${styles.groupChevron} ${group.collapsed ? styles.collapsed : ''}`}>
                      ›
                    </span>
                  </button>
                  {editingGroupId === group.id ? (
                    <input
                      type="text"
                      className={styles.groupRenameInput}
                      value={editingGroupName}
                      onChange={(e) => setEditingGroupName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleFinishRename()
                        if (e.key === 'Escape') { setEditingGroupId(null); setEditingGroupName('') }
                      }}
                      onBlur={handleFinishRename}
                      autoFocus
                    />
                  ) : (
                    <button
                      className={`${styles.groupNameButton} ${activeGroupId === group.id ? styles.groupNameActive : ''}`}
                      onClick={() => onSelectGroup(group.id, group.name)}
                    >
                      {group.name}
                    </button>
                  )}
                  {(() => {
                    const unread = groupUnreadCount(group.id)
                    return unread > 0 ? (
                      <span className={styles.unreadBadge}>{unread}</span>
                    ) : null
                  })()}
                  <div className={styles.groupMenuWrapper}>
                    <button
                      className={styles.groupMenuButton}
                      onClick={(e) => { e.stopPropagation(); setGroupMenuOpen(groupMenuOpen === group.id ? null : group.id) }}
                      aria-label="Group options"
                    >
                      ···
                    </button>
                    {groupMenuOpen === group.id && (
                      <>
                        <div className={styles.menuOverlay} onClick={() => setGroupMenuOpen(null)} />
                        <div className={styles.contextMenu}>
                          <button className={styles.contextMenuItem} onClick={() => { markGroupRead(group.id); setGroupMenuOpen(null) }}>
                            Mark as read
                          </button>
                          <button className={styles.contextMenuItem} onClick={() => handleStartRename(group)}>
                            Rename
                          </button>
                          <button className={`${styles.contextMenuItem} ${styles.contextMenuDanger}`} onClick={() => handleDeleteGroup(group.id)}>
                            Delete group
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
                {!group.collapsed && groupSites.map((site) => (
                  <SiteItem
                    key={site.ID}
                    site={site}
                    isActive={activeBlogId === site.ID}
                    isSubscribed={true}
                    unreadCount={unreadCounts.get(site.ID) ?? 0}
                    onClick={() => onSelectBlog(site.ID, site.name)}
                    onToggle={(e) => handleToggleSubscription(site, e)}
                    onMarkAsRead={() => markSiteRead(site.ID)}
                    groups={sortedGroups}
                    currentGroupId={group.id}
                    onAssignToGroup={(groupId) => handleAssignToGroup(site.ID, groupId)}
                    siteMenuOpen={siteMenuOpen === site.ID}
                    onToggleSiteMenu={(open) => setSiteMenuOpen(open ? site.ID : null)}
                    indented
                  />
                ))}
              </div>
            )
          })}

          {/* Ungrouped subscribed sites */}
          {groupedSubscribed.ungrouped.map((site) => (
            <SiteItem
              key={site.ID}
              site={site}
              isActive={activeBlogId === site.ID}
              isSubscribed={true}
              unreadCount={unreadCounts.get(site.ID) ?? 0}
              onClick={() => onSelectBlog(site.ID, site.name)}
              onToggle={(e) => handleToggleSubscription(site, e)}
              onMarkAsRead={() => markSiteRead(site.ID)}
              groups={sortedGroups}
              currentGroupId={null}
              onAssignToGroup={(groupId) => handleAssignToGroup(site.ID, groupId)}
              siteMenuOpen={siteMenuOpen === site.ID}
              onToggleSiteMenu={(open) => setSiteMenuOpen(open ? site.ID : null)}
            />
          ))}
        </div>
      )}

      {filteredSites.unsubscribed.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>All Blogs</h3>
          </div>
          {filteredSites.unsubscribed.map((site) => (
            <SiteItem
              key={site.ID}
              site={site}
              isActive={activeBlogId === site.ID}
              isSubscribed={false}
              onClick={() => onSelectBlog(site.ID, site.name)}
              onToggle={(e) => handleToggleSubscription(site, e)}
            />
          ))}
        </div>
      )}

      {filteredSites.inactive.length > 0 && (
        <div className={styles.section}>
          <div className={styles.sectionHeader}>
            <h3 className={styles.sectionTitle}>Inactive (1+ year)</h3>
          </div>
          {filteredSites.inactive.map((site) => (
            <SiteItem
              key={site.ID}
              site={site}
              isActive={activeBlogId === site.ID}
              isSubscribed={false}
              inactive
              onClick={() => onSelectBlog(site.ID, site.name)}
              onToggle={(e) => handleToggleSubscription(site, e)}
            />
          ))}
        </div>
      )}
    </nav>
  )
}

function formatLastUpdated(dateStr: string): string {
  const date = new Date(dateStr)
  const now = Date.now()
  const diffMs = now - date.getTime()
  const years = Math.floor(diffMs / (365 * 24 * 60 * 60 * 1000))
  if (years >= 2) return `${years}y ago`
  const months = Math.floor(diffMs / (30 * 24 * 60 * 60 * 1000))
  if (months >= 1) return `${months}mo ago`
  return 'recently'
}

function SiteItem({
  site,
  isActive,
  isSubscribed,
  unreadCount,
  onClick,
  onToggle,
  onMarkAsRead,
  groups,
  currentGroupId,
  onAssignToGroup,
  siteMenuOpen,
  onToggleSiteMenu,
  indented,
  inactive,
}: {
  site: WPSite
  isActive: boolean
  isSubscribed: boolean
  unreadCount?: number
  onClick: () => void
  onToggle: (e: React.MouseEvent) => void
  onMarkAsRead?: () => void
  groups?: SubscriptionGroup[]
  currentGroupId?: string | null
  onAssignToGroup?: (groupId: string | null) => void
  siteMenuOpen?: boolean
  onToggleSiteMenu?: (open: boolean) => void
  indented?: boolean
  inactive?: boolean
}) {
  const showGroupMenu = isSubscribed && groups && onAssignToGroup && onToggleSiteMenu

  return (
    <div
      className={`${styles.siteItem} ${isActive ? styles.active : ''} ${indented ? styles.indented : ''} ${inactive ? styles.inactive : ''}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
    >
      {site.icon?.img ? (
        <img
          src={site.icon.img}
          alt=""
          className={styles.siteIcon}
          width={20}
          height={20}
        />
      ) : (
        <span className={styles.siteIconPlaceholder}>
          {site.name.charAt(0).toUpperCase()}
        </span>
      )}
      <span className={styles.siteName}>{site.name}</span>
      {inactive && site.options?.updated_at && (
        <span className={styles.inactiveBadge} title={`Last post: ${new Date(site.options.updated_at).toLocaleDateString()}`}>
          {formatLastUpdated(site.options.updated_at)}
        </span>
      )}

      {showGroupMenu && (
        <div className={styles.groupMenuWrapper}>
          <button
            className={styles.siteContextButton}
            onClick={(e) => { e.stopPropagation(); onToggleSiteMenu!(!siteMenuOpen) }}
            title="Move to group"
            aria-label={`Move ${site.name} to a group`}
          >
            ⋮
          </button>
          {siteMenuOpen && (
            <>
              <div className={styles.menuOverlay} onClick={(e) => { e.stopPropagation(); onToggleSiteMenu!(false) }} />
              <div className={styles.contextMenu}>
                {onMarkAsRead && (
                  <button className={styles.contextMenuItem} onClick={(e) => { e.stopPropagation(); onMarkAsRead(); onToggleSiteMenu!(false) }}>
                    Mark as read
                  </button>
                )}
                <div className={styles.contextMenuLabel}>Move to group</div>
                {currentGroupId !== null && (
                  <button className={styles.contextMenuItem} onClick={(e) => { e.stopPropagation(); onAssignToGroup!(null) }}>
                    — No group
                  </button>
                )}
                {groups!.filter((g) => g.id !== currentGroupId).map((g) => (
                  <button
                    key={g.id}
                    className={styles.contextMenuItem}
                    onClick={(e) => { e.stopPropagation(); onAssignToGroup!(g.id) }}
                  >
                    {g.name}
                  </button>
                ))}
                {groups!.length === 0 && (
                  <div className={styles.contextMenuHint}>Create a group first</div>
                )}
              </div>
            </>
          )}
        </div>
      )}

      {isSubscribed && unreadCount && unreadCount > 0 ? (
        <span className={styles.siteUnreadBadge}>{unreadCount}</span>
      ) : (
        <button
          className={`${styles.subscribeToggle} ${isSubscribed ? styles.subscribed : ''}`}
          onClick={onToggle}
          title={isSubscribed ? 'Unsubscribe' : 'Subscribe'}
          aria-label={isSubscribed ? `Unsubscribe from ${site.name}` : `Subscribe to ${site.name}`}
        >
          {isSubscribed ? '✓' : '+'}
        </button>
      )}
    </div>
  )
}
