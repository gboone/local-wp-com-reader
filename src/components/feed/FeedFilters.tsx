import type { Timeframe, TitleFilterMode } from '../../hooks/useFeedFilters'
import { useFeedSettingsStore } from '../../stores/feedSettingsStore'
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
  titleFilter: string | null
  setTitleFilter: (value: string | null) => void
  titleFilterMode: TitleFilterMode
  setTitleFilterMode: (value: TitleFilterMode) => void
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
  titleFilter,
  setTitleFilter,
  titleFilterMode,
  setTitleFilterMode,
  availableAuthors,
  availableTags,
  hasActiveFilters,
  clearFilters,
}: FeedFiltersProps) {
  const mutedPatterns = useFeedSettingsStore((s) => s.mutedPatterns)
  const addMutedPattern = useFeedSettingsStore((s) => s.addMutedPattern)
  const removeMutedPattern = useFeedSettingsStore((s) => s.removeMutedPattern)

  const handleMuteCurrentFilter = () => {
    const pattern = titleFilter?.trim()
    if (!pattern) return
    addMutedPattern(pattern, titleFilterMode === 'regex')
    setTitleFilter(null)
  }

  return (
    <div className={styles.filterBar}>
      <div className={styles.filterRow}>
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

      <div className={styles.titleFilterRow}>
        <div className={styles.titleFilterInput}>
          <input
            type="text"
            className={styles.titleInput}
            placeholder={titleFilterMode === 'regex' ? 'Filter by title (regex)…' : 'Filter by title…'}
            value={titleFilter ?? ''}
            onChange={(e) => setTitleFilter(e.target.value || null)}
            aria-label="Filter by title"
          />
          <button
            className={`${styles.regexToggle} ${titleFilterMode === 'regex' ? styles.regexActive : ''}`}
            onClick={() => setTitleFilterMode(titleFilterMode === 'regex' ? 'contains' : 'regex')}
            title={titleFilterMode === 'regex' ? 'Switch to text match' : 'Switch to regex'}
            aria-label="Toggle regex mode"
          >
            .*
          </button>
        </div>
        {titleFilter && titleFilter.trim() && (
          <button
            className={styles.muteButton}
            onClick={handleMuteCurrentFilter}
            title="Save as persistent mute rule"
          >
            Mute
          </button>
        )}
      </div>

      {mutedPatterns.length > 0 && (
        <div className={styles.mutedPatterns}>
          {mutedPatterns.map((rule) => (
            <span key={rule.id} className={styles.muteChip}>
              <span className={styles.muteChipText}>
                {rule.isRegex ? '/' : ''}{rule.pattern}{rule.isRegex ? '/i' : ''}
              </span>
              <button
                className={styles.muteChipRemove}
                onClick={() => removeMutedPattern(rule.id)}
                aria-label={`Remove mute rule: ${rule.pattern}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
