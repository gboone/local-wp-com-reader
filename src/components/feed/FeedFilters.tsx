import type { Timeframe } from '../../hooks/useFeedFilters'
import styles from './FeedFilters.module.css'

interface AuthorOption {
  login: string
  name: string
}

interface FeedFiltersProps {
  authorFilter: string | null
  setAuthorFilter: (value: string | null) => void
  tagFilter: string | null
  setTagFilter: (value: string | null) => void
  timeframe: Timeframe
  setTimeframe: (value: Timeframe) => void
  availableAuthors: AuthorOption[]
  availableTags: string[]
  hasActiveFilters: boolean
  clearFilters: () => void
}

export function FeedFilters({
  authorFilter,
  setAuthorFilter,
  tagFilter,
  setTagFilter,
  timeframe,
  setTimeframe,
  availableAuthors,
  availableTags,
  hasActiveFilters,
  clearFilters,
}: FeedFiltersProps) {
  return (
    <div className={styles.filterBar}>
      <select
        className={`${styles.filterSelect} ${authorFilter ? styles.active : ''}`}
        value={authorFilter ?? ''}
        onChange={(e) => setAuthorFilter(e.target.value || null)}
        aria-label="Filter by author"
      >
        <option value="">All authors</option>
        {availableAuthors.map((a) => (
          <option key={a.login} value={a.login}>
            {a.name}
          </option>
        ))}
      </select>

      {availableTags.length > 0 && (
        <select
          className={`${styles.filterSelect} ${tagFilter ? styles.active : ''}`}
          value={tagFilter ?? ''}
          onChange={(e) => setTagFilter(e.target.value || null)}
          aria-label="Filter by tag"
        >
          <option value="">All tags</option>
          {availableTags.map((tag) => (
            <option key={tag} value={tag}>
              {tag}
            </option>
          ))}
        </select>
      )}

      <select
        className={`${styles.filterSelect} ${timeframe !== 'all' ? styles.active : ''}`}
        value={timeframe}
        onChange={(e) => setTimeframe(e.target.value as Timeframe)}
        aria-label="Filter by timeframe"
      >
        <option value="all">All time</option>
        <option value="today">Today</option>
        <option value="week">This week</option>
        <option value="month">This month</option>
      </select>

      {hasActiveFilters && (
        <button className={styles.clearButton} onClick={clearFilters}>
          Clear
        </button>
      )}
    </div>
  )
}
