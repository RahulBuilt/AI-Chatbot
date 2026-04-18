import { useState, useRef } from 'react'
import { Send, Square } from 'lucide-react'
import { useChatStore } from '../store/chatStore'
import { streamChat } from '../utils/api'

export default function ChatInput() {
  const [input, setInput] = useState('')
  const abortRef = useRef(null)
  const {
    sessionId, documents, isStreaming,
    addMessage, appendToLastMessage, setStreaming, addCost
  } = useChatStore()

  const submit = async () => {
    if (!input.trim() || isStreaming) return
    const question = input.trim()
    setInput('')
    setStreaming(true)

    addMessage({ role: 'user', content: question })
    addMessage({ role: 'assistant', content: '' })

    await streamChat({
      sessionId,
      message: question,
      documentIds: documents.map(d => d.doc_id),
      onToken: (token) => appendToLastMessage(token),
      onDone: ({ input_tokens, output_tokens, cost_usd, sources }) => {
        addCost(input_tokens, output_tokens, cost_usd)
        // Attach sources to last message
        useChatStore.setState(state => {
          const msgs = [...state.messages]
          if (msgs.length > 0) {
            msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], sources }
          }
          return { messages: msgs }
        })
        setStreaming(false)
      }
    })
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="p-4 border-t border-slate-800">
      <div className="flex gap-2 items-end bg-slate-800 rounded-2xl px-4 py-3">
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask about your documents..."
          rows={1}
          className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-500
            resize-none outline-none leading-relaxed max-h-32"
          style={{ scrollbarWidth: 'none' }}
        />
        <button
          onClick={submit}
          disabled={!input.trim() || isStreaming}
          className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center
            bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500
            text-white transition-colors"
        >
          {isStreaming ? <Square size={14} /> : <Send size={14} />}
        </button>
      </div>
      <p className="text-xs text-slate-600 text-center mt-2">
        Enter to send · Shift+Enter for newline
      </p>
    </div>
  )
}