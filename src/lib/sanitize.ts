import DOMPurify from 'dompurify'
import { rewriteContentUrls } from './urlUtils'

// Configure DOMPurify to allow media embeds
const ALLOWED_TAGS = [
  'a', 'abbr', 'b', 'blockquote', 'br', 'code', 'dd', 'div', 'dl', 'dt',
  'em', 'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'hr', 'i', 'iframe', 'img', 'li', 'ol', 'p', 'pre', 'q', 's',
  'small', 'span', 'strong', 'sub', 'sup', 'table', 'tbody', 'td',
  'tfoot', 'th', 'thead', 'tr', 'u', 'ul', 'video', 'source', 'audio',
  'picture', 'details', 'summary',
]

const ALLOWED_ATTR = [
  'href', 'src', 'alt', 'title', 'class', 'id', 'width', 'height',
  'style', 'target', 'rel', 'type', 'controls', 'autoplay', 'loop',
  'muted', 'poster', 'preload', 'loading', 'decoding', 'srcset', 'sizes',
  'allowfullscreen', 'frameborder', 'allow', 'sandbox',
  'open', 'datetime', 'cite', 'start', 'reversed',
  'colspan', 'rowspan', 'scope', 'headers',
]

const ALLOWED_URI_REGEXP = /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.\-:]|$))/i

export function sanitizeHtml(html: string, siteUrl?: string): string {
  // First rewrite shortlinks and reader URLs
  const rewritten = rewriteContentUrls(html, siteUrl)

  return DOMPurify.sanitize(rewritten, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOWED_URI_REGEXP,
    ADD_ATTR: ['target'],
    ALLOW_DATA_ATTR: false,
  })
}
