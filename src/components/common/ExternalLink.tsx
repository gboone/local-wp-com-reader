import type { ReactNode, AnchorHTMLAttributes } from 'react'
import { getPostUrl } from '../../lib/urlUtils'

interface ExternalLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  post?: { URL: string; short_URL?: string }
  children: ReactNode
}

/**
 * External link component that always uses fully qualified URLs.
 * Never uses wp.me shortlinks or wordpress.com/read/ URLs.
 */
export function ExternalLink({ post, href, children, ...props }: ExternalLinkProps) {
  const url = post ? getPostUrl(post) : href || '#'

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      {...props}
    >
      {children}
    </a>
  )
}
