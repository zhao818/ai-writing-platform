import { useState, useEffect, useRef, useCallback } from 'react'
import api from '../api'

const ROLE_BADGES = {
  owner: 'bg-amber-500/20 text-amber-400',
  editor: 'bg-blue-500/20 text-blue-400',
  viewer: 'bg-gray-500/20 text-gray-400',
}

const ROLE_LABELS = {
  owner: '拥有者',
  editor: '编辑',
  viewer: '只读',
}

const ROLE_DESC = {
  editor: '可编辑文档内容，查看历史版本',
  viewer: '仅可查看，不可修改',
}

export default function ShareDialog({ docId, onClose }) {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [username, setUsername] = useState('')
  const [role, setRole] = useState('editor')
  const [adding, setAdding] = useState(false)
  const [error, setError] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const inputRef = useRef(null)
  const debounceRef = useRef(null)

  const fetchMembers = async () => {
    try {
      const r = await api.get(`/documents/${docId}/members`)
      setMembers(r.data)
    } catch (err) {
      setError('加载成员失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMembers()
  }, [docId])

  const searchUsers = useCallback(async (q) => {
    if (q.length < 1) {
      setSuggestions([])
      setShowSuggestions(false)
      return
    }
    try {
      const r = await api.get(`/auth/users/search`, { params: { q } })
      setSuggestions(r.data)
      setShowSuggestions(r.data.length > 0)
    } catch {
      setSuggestions([])
      setShowSuggestions(false)
    }
  }, [])

  const handleInputChange = (e) => {
    const val = e.target.value
    setUsername(val)
    setSelectedIndex(-1)

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => searchUsers(val), 200)
  }

  const handleKeyDown = (e) => {
    if (!showSuggestions || suggestions.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1))
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault()
      selectUser(suggestions[selectedIndex])
    } else if (e.key === 'Escape') {
      setShowSuggestions(false)
      setSelectedIndex(-1)
    }
  }

  const selectUser = (user) => {
    setUsername(user.username)
    setShowSuggestions(false)
    setSelectedIndex(-1)
    inputRef.current?.focus()
  }

  const handleAdd = async (e) => {
    e.preventDefault()
    if (!username.trim()) return
    setAdding(true)
    setError('')
    try {
      const r = await api.post(`/documents/${docId}/members`, {
        username: username.trim(),
        role,
      })
      setMembers((prev) => [...prev, r.data])
      setUsername('')
      setSuggestions([])
      setShowSuggestions(false)
    } catch (err) {
      setError(err.response?.data?.detail || '添加失败')
    } finally {
      setAdding(false)
    }
  }

  const handleRemove = async (memberId) => {
    try {
      await api.delete(`/documents/${docId}/members/${memberId}`)
      setMembers((prev) => prev.filter((m) => m.id !== memberId))
    } catch (err) {
      setError(err.response?.data?.detail || '移除失败')
    }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-gray-900 rounded-xl shadow-xl border border-gray-700 w-full max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800">
          <h3 className="font-semibold text-gray-100">协作管理</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-xl leading-none">&times;</button>
        </div>

        <div className="p-5 space-y-4">
          {/* Members list */}
          <div>
            <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">
              成员 ({members.length})
            </h4>
            {loading ? (
              <p className="text-xs text-gray-500">加载中...</p>
            ) : members.length === 0 ? (
              <p className="text-xs text-gray-600">暂无成员</p>
            ) : (
              <div className="space-y-1 max-h-48 overflow-y-auto">
                {members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-gray-800/50"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center text-xs text-gray-300 font-medium">
                        {m.username.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <span className="text-sm text-gray-200">{m.username}</span>
                        <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded font-medium ${ROLE_BADGES[m.role] || ROLE_BADGES.viewer}`}>
                          {ROLE_LABELS[m.role] || m.role}
                        </span>
                      </div>
                    </div>
                    {m.role !== 'owner' && (
                      <button
                        onClick={() => handleRemove(m.id)}
                        className="text-xs text-gray-600 hover:text-red-400 transition-colors"
                      >
                        移除
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add member form */}
          <form onSubmit={handleAdd} className="border-t border-gray-800 pt-4">
            <h4 className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2">添加成员</h4>
            {error && (
              <p className="text-xs text-red-400 mb-2">{error}</p>
            )}
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <input
                  ref={inputRef}
                  type="text"
                  value={username}
                  onChange={handleInputChange}
                  onKeyDown={handleKeyDown}
                  onFocus={() => { if (suggestions.length > 0) setShowSuggestions(true) }}
                  onBlur={() => setTimeout(() => setShowSuggestions(false), 150)}
                  placeholder="搜索用户名..."
                  autoComplete="off"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-gray-100 placeholder-gray-500 outline-none focus:ring-2 focus:ring-blue-500"
                />
                {/* Autocomplete dropdown */}
                {showSuggestions && (
                  <div className="absolute left-0 right-0 top-full mt-1 bg-gray-800 border border-gray-600 rounded-lg shadow-xl overflow-hidden z-10">
                    {suggestions.map((user, i) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => selectUser(user)}
                        onMouseDown={(e) => e.preventDefault()}
                        className={`w-full text-left px-3 py-2 text-sm text-gray-200 hover:bg-gray-700 transition-colors flex items-center gap-2 ${
                          i === selectedIndex ? 'bg-gray-700' : ''
                        }`}
                      >
                        <div className="w-6 h-6 rounded-full bg-gray-600 flex items-center justify-center text-xs font-medium">
                          {user.username.charAt(0).toUpperCase()}
                        </div>
                        {user.username}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-2 text-sm text-gray-200 outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="editor">编辑</option>
                <option value="viewer">只读</option>
              </select>
              <button
                type="submit"
                disabled={adding || !username.trim()}
                className="px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {adding ? '...' : '添加'}
              </button>
            </div>
            <p className="text-[11px] text-gray-500 mt-1.5">
              {ROLE_DESC[role]}
            </p>
          </form>
        </div>
      </div>
    </div>
  )
}
