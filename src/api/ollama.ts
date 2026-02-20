import type { ClaudeMessage } from '../types/claude'

const OLLAMA_API_BASE = '/api/ollama'

/**
 * Stream a response from Ollama's chat API.
 * Uses the /api/chat endpoint with streaming.
 * Yields text chunks as they arrive.
 */
export async function* streamOllamaResponse(
  messages: ClaudeMessage[],
  systemPrompt: string,
  model: string = 'llama3.2',
  signal?: AbortSignal
): AsyncGenerator<string, void, unknown> {
  const ollamaMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...messages.map((m) => ({ role: m.role as 'user' | 'assistant', content: m.content })),
  ]

  const response = await fetch(`${OLLAMA_API_BASE}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: ollamaMessages,
      stream: true,
    }),
    signal,
  })

  if (!response.ok) {
    let errorMessage: string
    try {
      const errorBody = await response.json()
      errorMessage = errorBody?.error || `Ollama error ${response.status}`
    } catch {
      errorMessage = `Ollama error ${response.status}`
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
        const trimmed = line.trim()
        if (!trimmed) continue
        try {
          const data = JSON.parse(trimmed)
          // Ollama streams JSON objects with { message: { content: "..." }, done: false }
          if (data.message?.content) {
            yield data.message.content
          }
        } catch {
          // Skip unparseable lines
        }
      }
    }

    // Process remaining buffer
    if (buffer.trim()) {
      try {
        const data = JSON.parse(buffer.trim())
        if (data.message?.content) {
          yield data.message.content
        }
      } catch {
        // Skip
      }
    }
  } finally {
    reader.releaseLock()
  }
}

/**
 * Fetch available models from Ollama.
 */
export async function fetchOllamaModels(): Promise<string[]> {
  try {
    const response = await fetch(`${OLLAMA_API_BASE}/api/tags`)
    if (!response.ok) return []
    const data = await response.json()
    return (data.models || []).map((m: { name: string }) => m.name)
  } catch {
    return []
  }
}
