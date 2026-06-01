import ReactMarkdown from 'react-markdown'

export default function Preview({ content }) {
  if (!content || content.trim() === '') {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-600">
        预览将显示在这里...
      </div>
    )
  }

  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-6 preview bg-gray-900 border-l border-gray-800 text-gray-300">
      <ReactMarkdown>{content}</ReactMarkdown>
    </div>
  )
}
