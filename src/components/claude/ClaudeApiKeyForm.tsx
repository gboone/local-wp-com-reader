import { useState, useEffect } from 'react'
import { useClaudeStore, type AIProvider } from '../../stores/claudeStore'
import { fetchOllamaModels } from '../../api/ollama'
import styles from './ClaudeApiKeyForm.module.css'

interface ClaudeApiKeyFormProps {
  onDone?: () => void
}

export function ClaudeApiKeyForm({ onDone }: ClaudeApiKeyFormProps) {
  const apiKey = useClaudeStore((s) => s.apiKey)
  const model = useClaudeStore((s) => s.model)
  const provider = useClaudeStore((s) => s.provider)
  const ollamaModel = useClaudeStore((s) => s.ollamaModel)
  const libreChatUrl = useClaudeStore((s) => s.libreChatUrl)
  const setApiKey = useClaudeStore((s) => s.setApiKey)
  const setModel = useClaudeStore((s) => s.setModel)
  const setProvider = useClaudeStore((s) => s.setProvider)
  const setOllamaModel = useClaudeStore((s) => s.setOllamaModel)
  const setLibreChatUrl = useClaudeStore((s) => s.setLibreChatUrl)

  const [keyInput, setKeyInput] = useState(apiKey || '')
  const [libreChatInput, setLibreChatInput] = useState(libreChatUrl)
  const [saved, setSaved] = useState(false)
  const [ollamaModels, setOllamaModels] = useState<string[]>([])
  const [ollamaAvailable, setOllamaAvailable] = useState<boolean | null>(null)

  // Fetch Ollama models on mount
  useEffect(() => {
    fetchOllamaModels().then((models) => {
      setOllamaModels(models)
      setOllamaAvailable(models.length > 0)
    })
  }, [])

  const handleSave = () => {
    const trimmed = keyInput.trim()
    if (trimmed) {
      setApiKey(trimmed)
      setSaved(true)
      setTimeout(() => {
        setSaved(false)
        onDone?.()
      }, 800)
    }
  }

  const handleClear = () => {
    setApiKey(null)
    setKeyInput('')
  }

  const handleProviderChange = (newProvider: AIProvider) => {
    setProvider(newProvider)
    // If switching to Ollama and it's configured, close settings
    if (newProvider === 'ollama' && ollamaAvailable) {
      setTimeout(() => onDone?.(), 300)
    }
  }

  return (
    <div className={styles.form}>
      <label className={styles.label}>AI Provider</label>
      <div className={styles.providerToggle}>
        <button
          className={`${styles.providerOption} ${provider === 'ollama' ? styles.providerActive : ''}`}
          onClick={() => handleProviderChange('ollama')}
        >
          Ollama (local)
        </button>
        <button
          className={`${styles.providerOption} ${provider === 'claude' ? styles.providerActive : ''}`}
          onClick={() => handleProviderChange('claude')}
        >
          Claude API
        </button>
      </div>

      {provider === 'ollama' ? (
        <>
          {ollamaAvailable === false && (
            <p className={styles.warning}>
              Ollama doesn't appear to be running. Start it with <code>ollama serve</code> and make sure you have a model pulled.
            </p>
          )}
          {ollamaModels.length > 0 && (
            <>
              <label className={styles.label}>Model</label>
              <select
                className={styles.select}
                value={ollamaModel}
                onChange={(e) => setOllamaModel(e.target.value)}
              >
                {ollamaModels.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </>
          )}
          <p className={styles.hint}>
            Runs entirely on your machine — no API key needed, no data leaves your computer.
          </p>
        </>
      ) : (
        <>
          <label className={styles.label}>Anthropic API Key</label>
          <div className={styles.inputRow}>
            <input
              type="password"
              className={styles.input}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave()
              }}
              placeholder="sk-ant-…"
              autoComplete="off"
            />
            <button
              className={styles.saveButton}
              onClick={handleSave}
              disabled={!keyInput.trim() || saved}
            >
              {saved ? '✓' : 'Save'}
            </button>
          </div>
          {apiKey && (
            <button className={styles.clearButton} onClick={handleClear}>
              Remove key
            </button>
          )}

          <label className={styles.label}>Model</label>
          <select
            className={styles.select}
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            <option value="claude-sonnet-4-20250514">Claude Sonnet 4</option>
            <option value="claude-haiku-4-20250414">Claude Haiku 4</option>
            <option value="claude-opus-4-20250514">Claude Opus 4</option>
          </select>

          <p className={styles.hint}>
            Your API key is stored locally in your browser and only sent to Anthropic's API through the local proxy.
          </p>
        </>
      )}

      <label className={styles.label}>LibreChat URL</label>
      <input
        type="url"
        className={styles.input}
        value={libreChatInput}
        onChange={(e) => setLibreChatInput(e.target.value)}
        onBlur={() => {
          const trimmed = libreChatInput.trim()
          if (trimmed) setLibreChatUrl(trimmed)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            const trimmed = libreChatInput.trim()
            if (trimmed) setLibreChatUrl(trimmed)
          }
        }}
        placeholder="https://chat.a8c.com"
      />
      <p className={styles.hint}>
        Use "Continue in LibreChat" to hand off a conversation with its full context.
      </p>
    </div>
  )
}
