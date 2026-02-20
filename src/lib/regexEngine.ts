import type { RegexNotificationPattern } from '../types/app'

export interface CompiledPattern {
  id: string
  label: string
  regex: RegExp
  appliesTo: 'posts' | 'comments' | 'both'
}

export interface MatchResult {
  patternId: string
  patternLabel: string
  matchedText: string
}

/**
 * Strip HTML tags from content for plain-text regex matching.
 */
function stripHtml(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  return doc.body.textContent || ''
}

/**
 * Compile user-configured regex patterns into RegExp objects.
 * Silently skips invalid patterns.
 */
export function compilePatterns(
  patterns: RegexNotificationPattern[]
): CompiledPattern[] {
  return patterns
    .filter((p) => p.enabled)
    .map((p) => {
      try {
        return {
          id: p.id,
          label: p.label,
          regex: new RegExp(p.pattern, p.flags),
          appliesTo: p.appliesTo,
        }
      } catch {
        console.warn(`Invalid regex pattern: ${p.pattern}`)
        return null
      }
    })
    .filter((p): p is CompiledPattern => p !== null)
}

/**
 * Match content against compiled patterns. Returns all matching patterns.
 */
export function matchContent(
  content: string,
  title: string,
  compiledPatterns: CompiledPattern[],
  contentType: 'posts' | 'comments'
): MatchResult[] {
  const textContent = stripHtml(content)

  return compiledPatterns
    .filter(
      (p) => p.appliesTo === 'both' || p.appliesTo === contentType
    )
    .map((p) => {
      // Reset lastIndex for global regexes
      p.regex.lastIndex = 0
      const titleMatch = p.regex.test(title)
      p.regex.lastIndex = 0
      const contentMatch = p.regex.test(textContent)

      if (titleMatch || contentMatch) {
        p.regex.lastIndex = 0
        const match = textContent.match(p.regex) || title.match(p.regex)
        return {
          patternId: p.id,
          patternLabel: p.label,
          matchedText: match?.[0] || '',
        }
      }
      return null
    })
    .filter((r): r is MatchResult => r !== null)
}

/**
 * Validate a regex pattern string. Returns error message or null if valid.
 */
export function validatePattern(pattern: string, flags: string): string | null {
  try {
    new RegExp(pattern, flags)
    return null
  } catch (e) {
    return e instanceof Error ? e.message : 'Invalid regex pattern'
  }
}
