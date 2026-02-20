import type { ClaudeMessage } from '../types/claude'

const CLAUDE_API_BASE = '/api/claude'

/**
 * Stream a response from the Claude Messages API.
 * Yields text chunks as they arrive via SSE.
 */
export async function* streamClaudeResponse(
  apiKey: string,
  messages: ClaudeMessage[],
  systemPrompt: string,
  model: string = 'claude-sonnet-4-20250514',
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const response = await fetch(`${CLAUDE_API_BASE}/v1/messages`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model,
      max_tokens: 4096,
      system: systemPrompt,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      stream: true,
    }),
    signal,
  })

  if (!response.ok) {
    let errorMessage: string
    try {
      const errorBody = await response.json()
      errorMessage = errorBody?.error?.message || `API error ${response.status}`
    } catch {
      errorMessage = `Claude API error ${response.status}`
    }
    throw new Error(errorMessage)
  }

  const reader = response.body!.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6).trim()
          if (data === '[DONE]') return
          try {
            const event = JSON.parse(data)
            if (
              event.type === 'content_block_delta' &&
              event.delta?.type === 'text_delta' &&
              event.delta?.text
            ) {
              yield event.delta.text
            }
          } catch {
            // Skip unparseable lines
          }
        }
      }
    }
  } finally {
    reader.releaseLock()
  }
}
