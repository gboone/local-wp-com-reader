import { useEffect, useRef } from 'react'
import { sanitizeHtml } from '../../lib/sanitize'
import styles from './MediaEmbed.module.css'

interface MediaEmbedProps {
  html: string
  siteUrl?: string
}

/**
 * Renders WordPress post/comment HTML with sanitization and
 * ensures all links open in a new tab with fully qualified URLs.
 */
export function MediaEmbed({ html, siteUrl }: MediaEmbedProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!ref.current) return

    // Ensure all links open in new tab
    const links = ref.current.querySelectorAll('a')
    links.forEach((link) => {
      link.setAttribute('target', '_blank')
      link.setAttribute('rel', 'noopener noreferrer')
    })

    // Ensure iframes have reasonable dimensions
    const iframes = ref.current.querySelectorAll('iframe')
    iframes.forEach((iframe) => {
      if (!iframe.style.maxWidth) {
        iframe.style.maxWidth = '100%'
      }
      if (!iframe.getAttribute('loading')) {
        iframe.setAttribute('loading', 'lazy')
      }
    })

    // Lazy load images
    const images = ref.current.querySelectorAll('img')
    images.forEach((img) => {
      if (!img.getAttribute('loading')) {
        img.setAttribute('loading', 'lazy')
      }
    })
  }, [html])

  const sanitized = sanitizeHtml(html, siteUrl)

  return (
    <div
      ref={ref}
      className={styles.postContent}
      dangerouslySetInnerHTML={{ __html: sanitized }}
    />
  )
}
