import { create } from 'zustand'
import { v4 as uuidv4 } from 'uuid'

export const useChatStore = create((set, get) => ({
  sessionId: uuidv4(),
  messages: [],
  documents: [],
  isStreaming: false,
  totalCost: 0,
  totalTokens: { input: 0, output: 0 },

  addMessage: (msg) => set(state => ({
    messages: [...state.messages, { id: uuidv4(), ...msg }]
  })),

  updateLastMessage: (content) => set(state => {
    const msgs = [...state.messages]
    if (msgs.length > 0 && msgs[msgs.length - 1].role === 'assistant') {
      msgs[msgs.length - 1] = { ...msgs[msgs.length - 1], content }
    }
    return { messages: msgs }
  }),

  appendToLastMessage: (token) => set(state => {
    const msgs = [...state.messages]
    if (msgs.length > 0 && msgs[msgs.length - 1].role === 'assistant') {
      msgs[msgs.length - 1] = {
        ...msgs[msgs.length - 1],
        content: msgs[msgs.length - 1].content + token
      }
    }
    return { messages: msgs }
  }),

  addDocument: (doc) => set(state => ({
    documents: [...state.documents, doc]
  })),

  removeDocument: (docId) => set(state => ({
    documents: state.documents.filter(d => d.doc_id !== docId)
  })),

  setStreaming: (val) => set({ isStreaming: val }),

  addCost: (inputT, outputT, cost) => set(state => ({
    totalCost: state.totalCost + cost,
    totalTokens: {
      input: state.totalTokens.input + inputT,
      output: state.totalTokens.output + outputT
    }
  })),

  clearChat: () => set({ messages: [], sessionId: uuidv4() })
}))