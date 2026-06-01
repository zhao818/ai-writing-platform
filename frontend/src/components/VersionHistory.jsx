import { useState, useEffect, useCallback } from 'react'
import api from '../api'

const ROLE_BADGES = {
  manual: '手动',
  structural_edit: '架构',
  line_edit: '润色',
  copy_review: '审核',
  continue: '续写',
}

const ROLE_COLORS = {
  manual: 'bg-gray-700 text-gray-300',
  structural_edit: 'bg-purple-500/20 text-purple-400',
  line_edit: 'bg-blue-500/20 text-blue-400',
  copy_review: 'bg-amber-500/20 text-amber-400',
  continue: 'bg-green-500/20 text-green-400',
}

export default function VersionHistory({ docId, currentContent, onRestore }) {
  const [revisions, setRevisions] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedRev, setSelectedRev] = useState(null)
  const [revContent, setRevContent] = useState(null)
  const [diffMode, setDiffMode] = useState(false)

  const fetchRevisions = useCallback(async () => {
    try {
      const r = await api.get(`/documents/${docId}/revisions`)
      setRevisions(r.data)
    } catch (err) {
      console.error('加载版本历史失败:', err)
    } finally {
      setLoading(false)
    }
  }, [docId])

  useEffect(() => {
    fetchRevisions()
  }, [fetchRevisions])

  const loadRevision = async (rev) => {
    setSelectedRev(rev.id)
    try {
      const r = await api.get(`/documents/${docId}/revisions/${rev.id}`)
      setRevContent(r.data.content)
    } catch (err) {
      console.error('加载版本内容失败:', err)
    }
  }

  const formatTime = (ts) => {
    const d = new Date(ts)
    const now = new Date()
    const diffMs = now - d
    const diffMin = Math.floor(diffMs / 60000)
    if (diffMin < 1) return '刚刚'
    if (diffMin < 60) return `${diffMin} 分钟前`
    const diffHour = Math.floor(diffMin / 60)
    if (diffHour < 24) return `${diffHour} 小时前`
    return d.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const simpleDiff = (oldText, newText) => {
    const oldLines = oldText.split('\n')
    const newLines = newText.split('\n')
    const result = []
    let i = 0, j = 0
    while (i < oldLines.length || j < newLines.length) {
      if (i >= oldLines.length) {
        result.push({ type: 'add', text: newLines[j] }); j++; continue
      }
      if (j >= newLines.length) {
        result.push({ type: 'del', text: oldLines[i] }); i++; continue
      }
      if (oldLines[i] === newLines[j]) {
        result.push({ type: 'same', text: oldLines[i] }); i++; j++
      } else {
        result.push({ type: 'del', text: oldLines[i] }); i++
        result.push({ type: 'add', text: newLines[j] }); j++
      }
    }
    return result
  }

  return (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-200 tracking-wide">版本历史</h2>
          <button
            onClick={() => setDiffMode(!diffMode)}
            className={`text-xs px-2 py-1 rounded transition-colors ${
              diffMode ? 'bg-blue-500/20 text-blue-400' : 'text-gray-500 hover:text-gray-300'
            }`}
          >
            {diffMode ? '差异视图' : '纯文本'}
          </button>
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{revisions.length} 个版本</p>
      </div>

      <div className="flex-1 flex">
        {/* Timeline */}
        <div className="w-56 border-r border-gray-800 overflow-y-auto">
          {loading ? (
            <p className="text-xs text-gray-500 text-center py-8">加载中...</p>
          ) : revisions.length === 0 ? (
            <p className="text-xs text-gray-500 text-center py-8">暂无版本记录</p>
          ) : (
            <div className="py-2">
              {revisions.map((rev, idx) => (
                <button
                  key={rev.id}
                  onClick={() => loadRevision(rev)}
                  className={`w-full text-left px-4 py-3 border-l-2 transition-colors ${
                    selectedRev === rev.id
                      ? 'border-blue-500 bg-blue-500/5'
                      : 'border-transparent hover:border-gray-700 hover:bg-gray-800/50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${ROLE_COLORS[rev.editor_role] || ROLE_COLORS.manual}`}>
                      {ROLE_BADGES[rev.editor_role] || rev.editor_role}
                    </span>
                    {idx === 0 && (
                      <span className="text-[10px] px-1 py-0.5 rounded bg-green-500/20 text-green-400 font-medium">最新</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1">{rev.username || `用户 ${rev.user_id}`}</p>
                  <p className="text-[11px] text-gray-600 mt-0.5">{formatTime(rev.created_at)}</p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-y-auto p-4">
          {!selectedRev ? (
            <div className="flex items-center justify-center h-full text-gray-600 text-sm">
              选择一个版本查看内容
            </div>
          ) : revContent === null ? (
            <div className="flex items-center justify-center h-full text-gray-500 text-sm">
              加载中...
            </div>
          ) : diffMode ? (
            <div className="font-mono text-xs leading-relaxed">
              {simpleDiff(revContent, currentContent).map((line, i) => (
                <div
                  key={i}
                  className={`px-2 py-0.5 ${
                    line.type === 'add' ? 'bg-green-500/10 text-green-400' :
                    line.type === 'del' ? 'bg-red-500/10 text-red-400' :
                    'text-gray-500'
                  }`}
                >
                  <span className="w-4 inline-block text-gray-600">
                    {line.type === 'add' ? '+' : line.type === 'del' ? '-' : ' '}
                  </span>
                  {line.text}
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                    ROLE_COLORS[revisions.find(r => r.id === selectedRev)?.editor_role] || ROLE_COLORS.manual
                  }`}>
                    {ROLE_BADGES[revisions.find(r => r.id === selectedRev)?.editor_role] || '?'}
                  </span>
                  <span className="text-xs text-gray-500">
                    {revisions.find(r => r.id === selectedRev)?.username || '?'}
                  </span>
                </div>
                <button
                  onClick={() => {
                    if (revContent !== null && onRestore) onRestore(revContent)
                  }}
                  className="text-xs px-2 py-1 rounded bg-gray-800 text-gray-400 hover:text-gray-200 hover:bg-gray-700 transition-colors"
                >
                  恢复此版本
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed text-gray-400">
                {revContent}
              </pre>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
