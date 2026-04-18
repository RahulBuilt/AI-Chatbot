import { useEffect, useRef } from 'react'
import FileUpload from './components/FileUpload'
import MessageBubble from './components/MessageBubble'
import ChatInput from './components/ChatInput'
import TokenTracker from './components/TokenTracker'
import { useChatStore } from './store/chatStore'
import { Sparkles, Trash2 } from 'lucide-react'

export default function App() {
  const { messages, clearChat, isStreaming } = useChatStore()
  const bottomRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  return (
    <div className="flex h-screen bg-[#0f1117] text-slate-200">
      {/* Sidebar */}
      <div className="w-72 shrink-0 border-r border-slate-800 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-purple-600
              flex items-center justify-center">
              <Sparkles size={16} />
            </div>
            <div>
              <h1 className="text-sm font-semibold text-white">Qapita AI</h1>
              <p className="text-xs text-slate-500">Document Intelligence</p>
            </div>
          </div>
        </div>

        {/* File upload */}
        <FileUpload />

        {/* Info */}
        <div className="flex-1 p-4">
          <div className="text-xs text-slate-600 space-y-1">
            <p className="font-medium text-slate-500">Capabilities</p>
            <p>· Document Q&A with citations</p>
            <p>· Multi-document reasoning</p>
            <p>· Semantic search across PDFs</p>
            <p>· Summarization</p>
            <p>· Real-time token cost tracking</p>
          </div>
        </div>

        {/* Token tracker */}
        <TokenTracker />
      </div>

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {/* Top bar */}
        <div className="h-14 border-b border-slate-800 flex items-center
          justify-between px-6">
          <h2 className="text-sm font-medium text-slate-300">Chat</h2>
          <button
            onClick={clearChat}
            className="flex items-center gap-1.5 text-xs text-slate-500
              hover:text-slate-300 transition-colors"
          >
            <Trash2 size={13} />
            Clear
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full
              text-center gap-4 text-slate-600">
              <Sparkles size={40} className="text-slate-700" />
              <div>
                <p className="font-medium text-slate-400">Upload a PDF to get started</p>
                <p className="text-sm mt-1">Ask questions about cap tables, ESOPs,
                  board consents, or any equity document</p>
              </div>
            </div>
          ) : (
            messages.map(msg => (
              <MessageBubble key={msg.id} message={msg} />
            ))
          )}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <ChatInput />
      </div>
    </div>
  )
}