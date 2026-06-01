import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import DocumentList from '../components/DocumentList'

export default function Home() {
  const [documents, setDocuments] = useState([])
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  const fetchDocs = useCallback(async () => {
    try {
      const r = await api.get('/documents/')
      setDocuments(r.data)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchDocs()
  }, [fetchDocs])

  const createDocument = async () => {
    try {
      const r = await api.post('/documents/', { title: '未命名', content: '' })
      navigate(`/documents/${r.data.id}`)
    } catch (err) {
      console.error(err)
    }
  }

  const deleteDocument = async (id) => {
    try {
      await api.delete(`/documents/${id}`)
      setDocuments((prev) => prev.filter((d) => d.id !== id))
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-100">我的文档</h1>
        <button
          onClick={createDocument}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + 新建文档
        </button>
      </div>
      {loading ? (
        <p className="text-gray-500 text-center py-12">加载中...</p>
      ) : (
        <DocumentList documents={documents} onDelete={deleteDocument} />
      )}
    </div>
  )
}
