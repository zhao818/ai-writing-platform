import { useState, useRef, useEffect } from 'react'
import api from '../api'

function toSlug(title) {
  return title.replace(/[^a-zA-Z0-9一-鿿]+/g, '-').replace(/^-|-$/g, '') || 'document'
}

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function buildColophon(contributions) {
  if (!contributions) return ''
  const { title, total_chars, total_revisions, contributors, created_at, updated_at } = contributions
  const now = new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })
  const created = created_at ? new Date(created_at).toLocaleDateString('zh-CN') : '-'
  const updated = updated_at ? new Date(updated_at).toLocaleDateString('zh-CN') : '-'

  const contribList = contributors.map((c, i) =>
    `<tr><td>${c.username}</td><td>${c.roles.join(' / ')}</td><td>${c.revisions} 次编辑</td></tr>`
  ).join('\n')

  return `
<div class="colophon">
  <h1>版权与署名</h1>

  <h2>文档信息</h2>
  <table>
    <tr><td>标题</td><td>${title || 'Untitled'}</td></tr>
    <tr><td>创建时间</td><td>${created}</td></tr>
    <tr><td>最后更新</td><td>${updated}</td></tr>
    <tr><td>导出时间</td><td>${now}</td></tr>
    <tr><td>总字数</td><td>${total_chars.toLocaleString()}</td></tr>
    <tr><td>编辑次数</td><td>${total_revisions}</td></tr>
  </table>

  <h2>贡献者</h2>
  <table>
    <thead><tr><th>用户</th><th>角色</th><th>修改</th></tr></thead>
    ${contribList}
  </table>

  <h2>版权声明</h2>
  <p>本文档由上述贡献者共同创作。各贡献者对其创作部分保留著作权。</p>
  <p>AI 编辑（结构架构 / 深度润色 / 终审核校 / 续写）作为辅助工具参与创作过程，其输出内容经人类编辑审核并采纳后，著作权归属于采纳该输出的自然人贡献者。</p>
  <p>未经贡献者授权，不得将本文档整体或部分用于商业用途。</p>
</div>`
}

function buildCSS(includeColophon) {
  const base = `
  body {
    max-width: 720px;
    margin: 60px auto;
    padding: 0 24px;
    font-family: "Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", Georgia, serif;
    font-size: 17px;
    line-height: 1.85;
    color: #1a1a1a;
    background: #fff;
  }
  h1 { font-size: 1.8em; margin: 1.2em 0 0.6em; font-weight: 700; }
  h2 { font-size: 1.4em; margin: 1em 0 0.5em; font-weight: 600; }
  h3 { font-size: 1.15em; margin: 0.8em 0 0.4em; font-weight: 600; }
  p { margin: 0.6em 0; }
  blockquote {
    border-left: 3px solid #d0d0d0;
    padding-left: 16px;
    margin: 1em 0;
    color: #555;
    font-style: italic;
  }
  code {
    background: #f5f5f5;
    padding: 2px 6px;
    border-radius: 4px;
    font-family: "SF Mono", "Fira Code", monospace;
    font-size: 0.9em;
  }
  pre {
    background: #f5f5f5;
    padding: 20px;
    border-radius: 8px;
    overflow-x: auto;
    font-size: 0.9em;
    line-height: 1.5;
  }
  pre code { background: none; padding: 0; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; }
  th, td { border: 1px solid #d0d0d0; padding: 8px 12px; text-align: left; }
  th { background: #f5f5f5; font-weight: 600; }
  hr { border: none; border-top: 1px solid #d0d0d0; margin: 2em 0; }
  ul, ol { padding-left: 1.5em; margin: 0.6em 0; }
  li { margin: 0.3em 0; }
  a { color: #2563eb; }
  @media print {
    body { margin: 0; padding: 0 40px; }
    @page { margin: 2cm; }
  }`

  if (!includeColophon) return base

  return base + `
  .colophon {
    margin-top: 3em;
    padding-top: 2em;
    border-top: 3px double #999;
    page-break-before: always;
  }
  .colophon h1 {
    font-size: 1.4em;
    color: #555;
    letter-spacing: 0.05em;
  }
  .colophon h2 {
    font-size: 1em;
    color: #777;
    margin-top: 1.5em;
  }
  .colophon table {
    font-size: 14px;
  }
  .colophon p {
    font-size: 14px;
    color: #555;
  }`
}

export default function ExportMenu({ title, content, docId }) {
  const [open, setOpen] = useState(false)
  const [contributions, setContributions] = useState(null)
  const [fetchingAttrib, setFetchingAttrib] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const handler = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const slug = toSlug(title)

  const downloadMD = () => {
    downloadBlob(content, `${slug}.md`, 'text/markdown;charset=utf-8')
    setOpen(false)
  }

  const downloadHTML = () => {
    const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title || 'Untitled'}</title>
<style>${buildCSS(false)}</style>
</head>
<body>
${renderMD(content)}
</body>
</html>`
    downloadBlob(html, `${slug}.html`, 'text/html;charset=utf-8')
    setOpen(false)
  }

  const downloadHTMLWithAttrib = async () => {
    setOpen(false)
    setFetchingAttrib(true)
    try {
      let data = contributions
      if (!data && docId) {
        const r = await api.get(`/documents/${docId}/contributions`)
        data = r.data
        setContributions(data)
      }

      const colophon = buildColophon(data)

      const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${title || 'Untitled'}</title>
<style>${buildCSS(true)}</style>
</head>
<body>
${renderMD(content)}
${colophon}
</body>
</html>`
      downloadBlob(html, `${slug}-署名版.html`, 'text/html;charset=utf-8')
    } catch (err) {
      console.error('获取贡献数据失败，导出无署名版本:', err)
      downloadHTML()
    } finally {
      setFetchingAttrib(false)
    }
  }

  const printPDF = () => {
    const w = window.open('', '_blank')
    if (!w) return
    w.document.write(`<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8">
<title>${title || 'Document'}</title>
<style>
  body {
    max-width: 720px;
    margin: 60px auto;
    padding: 0 24px;
    font-family: "Noto Serif CJK SC", "Source Han Serif SC", "Songti SC", Georgia, serif;
    font-size: 16px;
    line-height: 1.85;
    color: #111;
  }
  h1 { font-size: 1.8em; margin: 1.2em 0 0.6em; font-weight: 700; page-break-after: avoid; }
  h2 { font-size: 1.4em; margin: 1em 0 0.5em; font-weight: 600; page-break-after: avoid; }
  h3 { font-size: 1.15em; margin: 0.8em 0 0.4em; font-weight: 600; page-break-after: avoid; }
  p { margin: 0.6em 0; orphans: 3; widows: 3; }
  blockquote { border-left: 3px solid #ccc; padding-left: 16px; margin: 1em 0; color: #555; }
  code { background: #f0f0f0; padding: 2px 6px; border-radius: 4px; font-size: 0.9em; }
  pre { background: #f5f5f5; padding: 16px; border-radius: 8px; overflow-x: auto; font-size: 0.85em; line-height: 1.5; }
  pre code { background: none; padding: 0; }
  table { border-collapse: collapse; width: 100%; margin: 1em 0; }
  th, td { border: 1px solid #ccc; padding: 8px 12px; text-align: left; }
  th { background: #f0f0f0; font-weight: 600; }
  hr { border: none; border-top: 1px solid #ccc; margin: 2em 0; }
  ul, ol { padding-left: 1.5em; margin: 0.6em 0; }
  li { margin: 0.3em 0; }
  a { color: #2563eb; }
  @page { margin: 2cm; size: A4; }
  @media print { body { margin: 0; padding: 0; max-width: none; } }
</style>
</head>
<body>
<h1>${title || ''}</h1>
${renderMD(content)}
</body>
</html>`)
    w.document.close()
    w.focus()
    setTimeout(() => { w.print(); w.close() }, 500)
    setOpen(false)
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-300 hover:text-gray-100 bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
        导出
        {fetchingAttrib && <span className="text-xs text-blue-400 animate-pulse">...</span>}
        <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 mt-1 w-52 bg-gray-800 border border-gray-700 rounded-lg shadow-xl py-1 z-50">
          <button
            onClick={downloadMD}
            className="w-full text-left px-4 py-2.5 text-sm text-gray-200 hover:bg-gray-700 flex items-center gap-2 transition-colors"
          >
            <span className="text-gray-400 text-xs font-mono">.md</span>
            Markdown
          </button>
          <button
            onClick={downloadHTML}
            className="w-full text-left px-4 py-2.5 text-sm text-gray-200 hover:bg-gray-700 flex items-center gap-2 transition-colors"
          >
            <span className="text-gray-400 text-xs font-mono">.html</span>
            网页 (HTML)
          </button>
          <button
            onClick={downloadHTMLWithAttrib}
            className="w-full text-left px-4 py-2.5 text-sm text-gray-200 hover:bg-gray-700 flex items-center gap-2 transition-colors"
          >
            <span className="text-gray-400 text-xs font-mono">.html</span>
            署名版 HTML
            <span className="text-[10px] text-amber-500 ml-auto">含版权</span>
          </button>
          <div className="border-t border-gray-700 my-1" />
          <button
            onClick={printPDF}
            className="w-full text-left px-4 py-2.5 text-sm text-gray-200 hover:bg-gray-700 flex items-center gap-2 transition-colors"
          >
            <span className="text-gray-400 text-xs font-mono">.pdf</span>
            打印 → PDF
          </button>
        </div>
      )}
    </div>
  )
}

function renderMD(text) {
  let html = text
    .replace(/^#### (.+)$/gm, '<h4>$1</h4>')
    .replace(/^### (.+)$/gm, '<h3>$1</h3>')
    .replace(/^## (.+)$/gm, '<h2>$1</h2>')
    .replace(/^# (.+)$/gm, '<h1>$1</h1>')
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1">')
    .replace(/^---+$/gm, '<hr>')
    .replace(/^> (.+)$/gm, '<blockquote>$1</blockquote>')
    .replace(/^[\-\*] (.+)$/gm, '<li>$1</li>')

  html = html.replace(/((?:<li>.*<\/li>\n?)+)/g, '<ul>$1</ul>')

  const lines = html.split('\n')
  const out = []
  for (let line of lines) {
    const trimmed = line.trim()
    if (!trimmed) continue
    if (trimmed.startsWith('<h') || trimmed.startsWith('<ul') || trimmed.startsWith('<li') ||
        trimmed.startsWith('</ul') || trimmed.startsWith('<hr') || trimmed.startsWith('<blockquote') ||
        trimmed.startsWith('<pre') || trimmed.startsWith('<table') || trimmed.startsWith('<img')) {
      out.push(line)
    } else {
      out.push(`<p>${trimmed}</p>`)
    }
  }
  return out.join('\n')
}
