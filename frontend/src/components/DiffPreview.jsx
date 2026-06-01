import { useMemo } from 'react'

function lineDiff(oldText, newText) {
  const oldLines = oldText.split('\n')
  const newLines = newText.split('\n')
  const result = []

  // Simple LCS-based diff
  const m = oldLines.length
  const n = newLines.length
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0))

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (oldLines[i - 1] === newLines[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1])
      }
    }
  }

  // Backtrack
  let i = m, j = n
  const chunks = []
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && oldLines[i - 1] === newLines[j - 1]) {
      chunks.unshift({ type: 'same', oldLine: oldLines[i - 1], newLine: newLines[j - 1], oldNum: i, newNum: j })
      i--; j--
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      chunks.unshift({ type: 'added', oldLine: null, newLine: newLines[j - 1], oldNum: null, newNum: j })
      j--
    } else {
      chunks.unshift({ type: 'removed', oldLine: oldLines[i - 1], newLine: null, oldNum: i, newNum: null })
      i--
    }
  }

  // Merge consecutive same-type chunks for cleaner display
  for (const c of chunks) {
    if (result.length > 0 && result[result.length - 1].type === c.type && c.type === 'same') {
      const last = result[result.length - 1]
      last.oldLines = last.oldLines || [last.oldLine]
      last.newLines = last.newLines || [last.newLine]
      last.oldLines.push(c.oldLine)
      last.newLines.push(c.newLine)
      last.oldEnd = c.oldNum
      last.newEnd = c.newNum
    } else if (result.length > 1) {
      const prev = result[result.length - 1]
      const prevPrev = result[result.length - 2]
      if (prev.type === 'same' && prevPrev.type === c.type) {
        // Merge across a small same block (context lines)
      }
      result.push(c)
    } else {
      result.push(c)
    }
  }

  // Collapse: show context around changes, hide long unchanged runs
  const collapsed = []
  const CTX = 3
  for (let i = 0; i < result.length; i++) {
    const c = result[i]
    if (c.type === 'same') {
      const lines = c.oldLines || [c.oldLine]
      if (lines.length > CTX * 2 + 1) {
        // Show first CTX lines
        if (i === 0 || result[i - 1].type !== 'same') {
          collapsed.push({ type: 'same', oldLine: lines.slice(0, CTX).join('\n'), newLine: lines.slice(0, CTX).join('\n'), oldNum: c.oldNum || c.oldLines?.[0] && c.oldNum, newNum: c.newNum || c.newLines?.[0] && c.newNum })
        }
        collapsed.push({ type: 'skip', count: lines.length - CTX * 2 })
        // Show last CTX lines
        const lastCtx = lines.slice(-CTX)
        collapsed.push({ type: 'same', oldLine: lastCtx.join('\n'), newLine: lastCtx.join('\n') })
        continue
      }
    }
    collapsed.push(c)
  }

  return collapsed
}

export default function DiffPreview({ oldText, newText, onClose, onApply }) {
  const chunks = useMemo(() => lineDiff(oldText, newText), [oldText, newText])

  const totalAdded = chunks.filter((c) => c.type === 'added').reduce((s, c) => s + (c.newLine ? c.newLine.split('\n').length : 0), 0)
  const totalRemoved = chunks.filter((c) => c.type === 'removed').reduce((s, c) => s + (c.oldLine ? c.oldLine.split('\n').length : 0), 0)

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-gray-900 rounded-xl shadow-xl border border-gray-700 w-full max-w-5xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-700">
          <div className="flex items-center gap-4">
            <h3 className="font-semibold text-gray-100">预览更改</h3>
            <span className="text-xs text-green-400">+{totalAdded}</span>
            <span className="text-xs text-red-400">-{totalRemoved}</span>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-300 text-xl leading-none">&times;</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 font-mono text-xs leading-relaxed">
          {chunks.map((chunk, i) => {
            if (chunk.type === 'skip') {
              return (
                <div key={i} className="text-center py-2 text-gray-600 border-b border-gray-800">
                  ⋯ 省略 {chunk.count} 行未改动内容 ⋯
                </div>
              )
            }

            const oldLines = (chunk.oldLine || '').split('\n')
            const newLines = (chunk.newLine || '').split('\n')
            const maxLines = Math.max(oldLines.length, newLines.length)

            return Array.from({ length: maxLines }).map((_, j) => {
              const oldL = oldLines[j]
              const newL = newLines[j]
              let bg = ''
              let oldBg = ''
              let newBg = ''
              let prefix = '  '

              if (chunk.type === 'added') {
                bg = 'bg-green-500/10'
                newBg = 'bg-green-500/20'
                prefix = '+ '
              } else if (chunk.type === 'removed') {
                bg = 'bg-red-500/10'
                oldBg = 'bg-red-500/20'
                prefix = '- '
              }

              return (
                <div key={`${i}-${j}`} className={`flex ${bg} border-b border-gray-800/50 min-h-[22px]`}>
                  <div className={`w-1/2 px-3 py-0.5 border-r border-gray-700/50 ${oldBg} ${!oldL ? 'text-gray-600' : chunk.type === 'removed' ? 'text-red-300' : 'text-gray-400'}`}>
                    {oldL !== undefined ? oldL : ' '}
                  </div>
                  <div className={`w-1/2 px-3 py-0.5 ${newBg} ${!newL ? 'text-gray-600' : chunk.type === 'added' ? 'text-green-300' : 'text-gray-300'}`}>
                    {newL !== undefined ? newL : ' '}
                  </div>
                </div>
              )
            })
          })}
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-gray-700 justify-end">
          <button onClick={onClose} className="px-4 py-2 text-sm text-gray-400 hover:text-gray-200 transition-colors">
            取消
          </button>
          <button onClick={onApply} className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            确认应用
          </button>
        </div>
      </div>
    </div>
  )
}
