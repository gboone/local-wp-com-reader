/**
 * Strips HTML tags and returns plain text content.
 * Used to prepare post content for the Claude system prompt.
 */
export function htmlToText(html: string): string {
  const div = document.createElement('div')
  div.innerHTML = html
  return (div.textContent || div.innerText || '').trim()
}
