import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Bot, User, ChevronDown, ChevronUp } from 'lucide-react'
import { useState } from 'react'

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user'
  const [showSources, setShowSources] = useState(false)

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
      <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center
        ${isUser ? 'bg-sky-600' : 'bg-purple-600'}`}>
        {isUser ? <User size={15} /> : <Bot size={15} />}
      </div>

      <div className={`max-w-[80%] ${isUser ? 'items-end' : 'items-start'} flex flex-col gap-1`}>
        <div className={`px-4 py-3 rounded-2xl text-sm leading-relaxed
          ${isUser
            ? 'bg-sky-600 text-white rounded-tr-sm'
            : 'bg-slate-800 text-slate-200 rounded-tl-sm'}`}>
          {isUser ? (
            <p>{message.content}</p>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code: ({ children, className }) => (
                  <code className={`${className} font-mono text-xs bg-slate-900 px-1.5 py-0.5 rounded`}>
                    {children}
                  </code>
                ),
                pre: ({ children }) => (
                  <pre className="bg-slate-900 rounded-lg p-3 my-2 overflow-x-auto text-xs font-mono">
                    {children}
                  </pre>
                ),
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                ul: ({ children }) => <ul className="list-disc ml-4 space-y-1">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal ml-4 space-y-1">{children}</ol>,
              }}
            >
              {message.content || '▊'}
            </ReactMarkdown>
          )}
        </div>

        {message.sources?.length > 0 && (
          <div className="w-full">
            <button
              onClick={() => setShowSources(s => !s)}
              className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 transition-colors"
            >
              {showSources ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              {message.sources.length} source{message.sources.length > 1 ? 's' : ''}
            </button>
            {showSources && (
              <div className="mt-1 space-y-1">
                {message.sources.map((s, i) => (
                  <div key={i}
                    className="text-xs p-2 bg-slate-900/60 border border-slate-700 rounded-lg">
                    <p className="text-sky-400 font-medium">{s.filename} · p.{s.page}</p>
                    <p className="text-slate-500 mt-0.5 line-clamp-2">{s.snippet}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}