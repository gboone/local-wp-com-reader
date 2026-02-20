import { htmlToText } from './htmlToText'
import type { ClaudeMessage } from '../types/claude'

const MAX_CONTENT_CHARS = 2000

export function formatHandoffContext(
  postTitle: string,
  postContent: string,
  messages: ClaudeMessage[]
): string {
  const plainText = htmlToText(postContent)
  const truncated =
    plainText.length > MAX_CONTENT_CHARS
      ? plainText.slice(0, MAX_CONTENT_CHARS) + '...'
      : plainText

  const parts: string[] = [
    `# Context: ${postTitle || '(Untitled)'}`,
    ``,
    `## Post Content`,
    truncated,
    ``,
  ]

  if (messages.length > 0) {
    parts.push(`## Conversation History`)
    for (const msg of messages) {
      const label = msg.role === 'user' ? '**User**' : '**Assistant**'
      parts.push(`${label}: ${msg.content}`)
      parts.push(``)
    }
  }

  parts.push(`---`)
  parts.push(`Continue this conversation. The above is context from a P2 post and a local AI conversation about it.`)

  return parts.join('\n')
}

export async function handoffToLibreChat(
  libreChatUrl: string,
  postTitle: string,
  postContent: string,
  messages: ClaudeMessage[]
): Promise<boolean> {
  const text = formatHandoffContext(postTitle, postContent, messages)

  try {
    await navigator.clipboard.writeText(text)
    window.open(libreChatUrl, '_blank')
    return true
  } catch {
    // Clipboard write failed (e.g. no permission)
    // Still open the URL but signal failure
    window.open(libreChatUrl, '_blank')
    return false
  }
}
