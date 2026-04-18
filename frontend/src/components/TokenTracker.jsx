import { useChatStore } from '../store/chatStore'
import { Zap } from 'lucide-react'

export default function TokenTracker() {
  const { totalTokens, totalCost } = useChatStore()
  const total = totalTokens.input + totalTokens.output

  if (total === 0) return null

  return (
    <div className="flex items-center gap-3 px-4 py-2 border-t border-slate-800 text-xs text-slate-500">
      <Zap size={12} className="text-amber-400" />
      <span>{total.toLocaleString()} tokens</span>
      <span className="text-slate-700">·</span>
      <span>In: {totalTokens.input.toLocaleString()}</span>
      <span className="text-slate-700">·</span>
      <span>Out: {totalTokens.output.toLocaleString()}</span>
      <span className="text-slate-700">·</span>
      <span className="text-amber-400 font-medium">${totalCost.toFixed(4)}</span>
    </div>
  )
}