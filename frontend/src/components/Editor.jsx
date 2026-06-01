import { useRef, useCallback, useEffect } from 'react'

export default function Editor({ content, onChange, onSelectionChange }) {
  const ref = useRef(null)

  const readSelection = useCallback(() => {
    if (!onSelectionChange) return
    const el = ref.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    if (start === end) {
      onSelectionChange(null)
    } else {
      onSelectionChange({ start, end, text: el.value.substring(start, end) })
    }
  }, [onSelectionChange])

  const handleSelect = useCallback(() => {
    readSelection()
  }, [readSelection])

  const handleMouseUp = useCallback(() => {
    requestAnimationFrame(() => {
      readSelection()
    })
  }, [readSelection])

  useEffect(() => {
    const handler = () => {
      if (document.activeElement === ref.current) {
        readSelection()
      }
    }
    document.addEventListener('selectionchange', handler)
    return () => document.removeEventListener('selectionchange', handler)
  }, [readSelection])

  return (
    <div className="flex-1 flex flex-col min-h-0 relative">
      <textarea
        ref={ref}
        value={content}
        onChange={(e) => onChange(e.target.value)}
        onSelect={handleSelect}
        onMouseUp={handleMouseUp}
        className="flex-1 w-full resize-none border-0 p-6 font-mono text-sm leading-relaxed focus:ring-0 focus:outline-none bg-gray-950 text-gray-200 placeholder-gray-600"
        placeholder="在此输入 Markdown 内容..."
        spellCheck={false}
      />
    </div>
  )
}
