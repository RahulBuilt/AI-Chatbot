import { useCallback, useState } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, File, X, CheckCircle, Loader2 } from 'lucide-react'
import { uploadDocument, deleteDocument } from '../utils/api'
import { useChatStore } from '../store/chatStore'

export default function FileUpload() {
  const { documents, addDocument, removeDocument } = useChatStore()
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  const onDrop = useCallback(async (acceptedFiles) => {
    for (const file of acceptedFiles) {
      setUploading(true)
      setError('')
      setProgress(0)
      try {
        const result = await uploadDocument(file, setProgress)
        addDocument(result)
      } catch (e) {
        setError(e.response?.data?.detail || 'Upload failed')
      } finally {
        setUploading(false)
        setProgress(0)
      }
    }
  }, [addDocument])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: { 'application/pdf': ['.pdf'] },
    maxFiles: 5,
    disabled: uploading
  })

  const handleDelete = async (docId) => {
    try {
      await deleteDocument(docId)
      removeDocument(docId)
    } catch (e) {
      console.error(e)
    }
  }

  return (
    <div className="p-4 border-b border-slate-800">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all
          ${isDragActive ? 'border-sky-400 bg-sky-950/30' : 'border-slate-700 hover:border-slate-500'}
          ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <input {...getInputProps()} />
        <Upload className="mx-auto mb-2 text-slate-400" size={22} />
        <p className="text-sm text-slate-400">
          {isDragActive ? 'Drop PDFs here...' : 'Upload PDF documents'}
        </p>
        <p className="text-xs text-slate-600 mt-1">Max 20MB per file</p>
      </div>

      {uploading && (
        <div className="mt-3">
          <div className="flex items-center gap-2 text-xs text-sky-400 mb-1">
            <Loader2 size={12} className="animate-spin" />
            Processing... {progress}%
          </div>
          <div className="h-1 bg-slate-800 rounded-full overflow-hidden">
            <div className="h-full bg-sky-500 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      {error && <p className="text-xs text-red-400 mt-2">{error}</p>}

      {documents.length > 0 && (
        <div className="mt-3 space-y-2">
          {documents.map(doc => (
            <div key={doc.doc_id}
              className="flex items-center gap-2 p-2 bg-slate-800/60 rounded-lg text-xs">
              <CheckCircle size={14} className="text-emerald-400 shrink-0" />
              <span className="text-slate-300 truncate flex-1">{doc.filename}</span>
              <span className="text-slate-500">{doc.chunk_count} chunks</span>
              <button onClick={() => handleDelete(doc.doc_id)}
                className="text-slate-600 hover:text-red-400 transition-colors">
                <X size={13} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}