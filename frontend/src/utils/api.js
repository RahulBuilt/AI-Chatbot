import axios from 'axios'

const BASE = 'http://localhost:8000/api/v1'

export const uploadDocument = async (file, onProgress) => {
  const form = new FormData()
  form.append('file', file)
  const res = await axios.post(`${BASE}/documents/upload`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
    onUploadProgress: e => onProgress && onProgress(Math.round(e.loaded * 100 / e.total))
  })
  return res.data
}

export const listDocuments = async () => {
  const res = await axios.get(`${BASE}/documents/list`)
  return res.data
}

export const deleteDocument = async (docId) => {
  await axios.delete(`${BASE}/documents/${docId}`)
}

export const streamChat = async ({ sessionId, message, documentIds, onToken, onDone }) => {
  const res = await fetch(`${BASE}/chat/stream`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      session_id: sessionId,
      message,
      document_ids: documentIds
    })
  })

  const reader = res.body.getReader()
  const decoder = new TextDecoder()

  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    const text = decoder.decode(value)
    const lines = text.split('\n\n').filter(l => l.startsWith('data: '))
    for (const line of lines) {
      const data = line.replace('data: ', '')
      try {
        const json = JSON.parse(data)
        if (json.event === 'done') {
          onDone && onDone(json)
        }
      } catch {
        onToken && onToken(data)
      }
    }
  }
}