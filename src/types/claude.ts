export interface ClaudeMessage {
  role: 'user' | 'assistant'
  content: string
}

export interface ClaudeStreamDelta {
  type: 'content_block_delta'
  index: number
  delta: { type: 'text_delta'; text: string }
}

export interface ClaudeStreamStart {
  type: 'message_start'
  message: {
    id: string
    model: string
    usage: { input_tokens: number }
  }
}

export interface ClaudeStreamStop {
  type: 'message_stop'
}

export type ClaudeStreamEvent =
  | ClaudeStreamDelta
  | ClaudeStreamStart
  | ClaudeStreamStop
  | { type: string }
