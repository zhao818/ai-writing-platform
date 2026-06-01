import { useState, useCallback, useRef } from 'react'
import api from '../api'

export const OP_LABELS = {
  structural_edit: '结构架构',
  line_edit: '深度润色',
  copy_review: '终审核校',
  continue: '续写',
  generate_title: '标题建议',
}

export const OP_COLORS = {
  structural_edit: 'border-purple-500/50 bg-purple-500/10 text-purple-400',
  line_edit: 'border-blue-500/50 bg-blue-500/10 text-blue-400',
  copy_review: 'border-amber-500/50 bg-amber-500/10 text-amber-400',
  continue: 'border-green-500/50 bg-green-500/10 text-green-400',
  generate_title: 'border-rose-500/50 bg-rose-500/10 text-rose-400',
}

export function extractSection(text, heading) {
  const idx = text.indexOf(heading)
  if (idx === -1) return null
  const after = text.substring(idx + heading.length).trim()
  const nextHeading = after.search(/\n## /)
  if (nextHeading !== -1) return after.substring(0, nextHeading).trim()
  return after
}

export function getApplyContent(aiResult, currentContent) {
  const { operation, text, selectedText } = aiResult

  if (operation === 'structural_edit') {
    const rewritten = extractSection(text, '## 结构优化版')
    if (rewritten && !rewritten.includes('无需重写') && !rewritten.includes('仅需局部调整')) {
      return { content: rewritten, title: null }
    }
    return null
  }
  if (operation === 'line_edit') {
    const polished = extractSection(text, '## 润色后全文')
    if (polished) {
      if (selectedText) {
        return { content: currentContent.replace(selectedText, polished), title: null }
      }
      return { content: polished, title: null }
    }
    return null
  }
  if (operation === 'continue') {
    return { content: currentContent + '\n\n' + text, title: null }
  }
  if (operation === 'generate_title') {
    const first = text.split('\n').find((l) => l.trim())
    if (first) return { content: null, title: first.replace(/^[\d\.\-\s]+/, '').trim() }
    return null
  }
  return null
}

export function useAIOperations(contentRef, title, save, note) {
  const [aiLoading, setAiLoading] = useState(false)
  const [aiResult, setAiResult] = useState(null)
  const [pipelineLoading, setPipelineLoading] = useState(false)
  const [activeOp, setActiveOp] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const abortRef = useRef(null)

  const buildContext = useCallback((extraContext) => {
    const parts = []
    if (note.trim()) parts.push(`用户补充指令：${note.trim()}`)
    if (extraContext) parts.push(extraContext)
    return parts.join('\n\n') || undefined
  }, [note])

  const handleAIRun = useCallback(async (operation, opts = {}) => {
    const { context: extraContext, selectedText } = opts
    const text = selectedText || contentRef.current
    if (!text.trim()) return
    const controller = new AbortController()
    abortRef.current = controller
    setActiveOp(operation)
    setAiLoading(true)
    setAiResult(null)
    try {
      const body = { text, operation }
      const ctx = buildContext(extraContext)
      if (ctx) body.context = ctx
      const r = await api.post('/ai/operation', body, { signal: controller.signal })
      setAiResult({ operation, text: r.data.result, selectedText: selectedText || null })
    } catch (err) {
      if (err.code === 'ERR_CANCELED') {
        setAiResult({ operation, text: '操作已取消', error: true })
      } else {
        const detail = err.response?.data?.detail || 'AI 请求失败'
        setAiResult({ operation, text: `错误：${detail}`, error: true })
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setActiveOp(null)
      }
      setAiLoading(false)
    }
  }, [contentRef, buildContext])

  const doCancel = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
    }
    setCancelTarget(null)
  }, [])

  const handleCancelRequest = useCallback((operation) => {
    if (pipelineLoading) {
      setCancelTarget('pipeline')
    } else {
      setCancelTarget(operation)
    }
  }, [pipelineLoading])

  const handleSelectionAction = useCallback((operation, selection) => {
    if (!selection) return
    const text = selection.text
    handleAIRun(operation, { selectedText: text })
  }, [handleAIRun])

  const handleFeedbackTo = useCallback((targetOp) => {
    if (!aiResult || aiResult.error) return
    const reviewText = aiResult.text
    setAiResult(null)
    handleAIRun(targetOp, { context: `前序编辑意见：\n${reviewText}` })
  }, [aiResult, handleAIRun])

  const applyAIResult = useCallback((resultOverride, setContent) => {
    const result = resultOverride || aiResult
    if (!result || result.error) return
    const applied = getApplyContent(result, contentRef.current)
    if (!applied) {
      setAiResult(null)
      return
    }

    if (applied.content !== null) {
      setContent(applied.content)
      save(title, applied.content, result.operation)
    }
    if (applied.title !== null) {
      save(applied.title, contentRef.current, result.operation)
    }
    setAiResult(null)
  }, [aiResult, contentRef, title, save])

  const handlePipeline = useCallback(async (setContent) => {
    const content = contentRef.current
    if (!content.trim() || pipelineLoading) return
    const controller = new AbortController()
    abortRef.current = controller
    setActiveOp('pipeline')
    setPipelineLoading(true)
    setAiResult({ operation: 'pipeline', text: '🔄 全流程处理中... 结构架构 → 深度润色 → 终审核校 → 标题建议（预计 2-5 分钟）', pipelineStage: true })

    try {
      const body = { text: content }
      const ctx = buildContext()
      if (ctx) body.context = ctx
      const r = await api.post('/pipeline/run', body, {
        signal: controller.signal,
        timeout: 600000,  // 10 min for full pipeline
      })

      const { structural_edit, line_edit, copy_review, generate_title } = r.data

      // Apply polished text to editor
      let finalContent = content
      const rewritten = extractSection(structural_edit, '## 结构优化版')
      const polished = extractSection(line_edit, '## 润色后全文')
      if (polished && !polished.includes('无需重写')) {
        finalContent = polished
      } else if (rewritten && !rewritten.includes('无需重写') && !rewritten.includes('仅需局部调整')) {
        finalContent = rewritten
      }
      if (finalContent !== content) {
        setContent(finalContent)
        save(title, finalContent, 'pipeline')
      }

      setAiResult({
        operation: 'pipeline',
        text: `# 全流程处理报告\n\n` +
          `### 1. 结构架构 ✅\n${structural_edit}\n\n` +
          `---\n### 2. 深度润色 ✅\n${line_edit}\n\n` +
          `---\n### 3. 终审核校 ✅\n${copy_review}\n\n` +
          `---\n### 4. 标题建议\n${generate_title}`,
      })
    } catch (err) {
      if (err.code === 'ERR_CANCELED') {
        setAiResult({ operation: 'pipeline', text: '全流程已取消', error: true })
      } else {
        const detail = err.response?.data?.detail || '流水线执行失败'
        setAiResult({ operation: 'pipeline', text: `❌ 全流程失败：${detail}`, error: true })
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
        setActiveOp(null)
      }
      setPipelineLoading(false)
    }
  }, [contentRef, title, save, buildContext, pipelineLoading])

  return {
    aiLoading, aiResult, setAiResult, pipelineLoading, activeOp, cancelTarget, setCancelTarget,
    handleAIRun, handlePipeline, handleCancelRequest, doCancel,
    applyAIResult, handleSelectionAction, handleFeedbackTo,
  }
}
