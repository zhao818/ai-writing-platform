import { Link } from 'react-router-dom'

export default function DocumentList({ documents, onDelete }) {
  if (documents.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg mb-2">暂无文档</p>
        <p className="text-sm">点击「新建文档」开始写作</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {documents.map((doc) => (
        <div
          key={doc.id}
          className="flex items-center justify-between bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 hover:border-blue-500 transition-colors group"
        >
          <Link to={`/documents/${doc.id}`} className="flex-1 min-w-0">
            <h3 className="font-medium text-gray-200 truncate">{doc.title || '未命名'}</h3>
            <p className="text-xs text-gray-500 mt-1">
              {new Date(doc.updated_at).toLocaleString()}
            </p>
          </Link>
          <button
            onClick={(e) => {
              e.preventDefault()
              if (confirm('确定删除这个文档吗？')) onDelete(doc.id)
            }}
            className="text-gray-600 hover:text-red-400 transition-colors ml-4 opacity-0 group-hover:opacity-100"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      ))}
    </div>
  )
}
