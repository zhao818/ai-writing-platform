import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import api from '../api'
import Editor from '../components/Editor'
import Preview from '../components/Preview'
import AIPanel from '../components/AIPanel'
import ExportMenu from '../components/ExportMenu'
import VersionHistory from '../components/VersionHistory'
import ShareDialog from '../components/ShareDialog'
import DiffPreview from '../components/DiffPreview'
import { useAIOperations, getApplyContent, OP_LABELS, OP_COLORS } from '../hooks/useAIOperations'

export default function EditorPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [doc, setDoc] = useState(null)
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(true)
  const [showHistory, setShowHistory] = useState(false)
  const [showShare, setShowShare] = useState(false)
  const [selection, setSelection] = useState(null)
  const [note, setNote] = useState('')
  const [showPreview, setShowPreview] = useState(true)
  const [showDiff, setShowDiff] = useState(false)
  const [diffData, setDiffData] = useState(null)
  const [showAIPanel, setShowAIPanel] = useState(false)
  const contentRef = useRef(content)
  contentRef.current = content

  const save = useCallback(async (newTitle, newContent, editorRole = null) => {
    setSaved(false)
    setSaving(true)
    try {
      const body = { title: newTitle, content: newContent }
      if (editorRole) body.editor_role = editorRole
      await api.put(`/documents/${id}`, body)
      setSaved(true)
    } catch (err) {
      console.error('保存失败:', err)
    } finally {
      setSaving(false)
    }
  }, [id])

  const {
    aiLoading, aiResult, setAiResult, pipelineLoading, activeOp, cancelTarget, setCancelTarget,
    handleAIRun, handlePipeline: doPipeline, handleCancelRequest, doCancel,
    applyAIResult: doApply, handleSelectionAction, handleFeedbackTo,
  } = useAIOperations(contentRef, title, save, note)

  useEffect(() => {
    api.get(`/documents/${id}`)
      .then((r) => {
        setDoc(r.data)
        setTitle(r.data.title)
        setContent(r.data.content)
      })
      .catch(() => navigate('/'))
  }, [id, navigate])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (doc) save(title, content)
    }, 1500)
    return () => clearTimeout(timer)
  }, [title, content])

  const handlePipeline = () => doPipeline(setContent)

  const applyAIResult = (resultOverride) => {
    doApply(resultOverride, setContent)
    setSelection(null)
    setShowDiff(false)
    setDiffData(null)
  }

  const openDiffPreview = () => {
    if (!aiResult || aiResult.error) return
    const applied = getApplyContent(aiResult, contentRef.current)
    if (!applied || applied.content === null) return
    setDiffData({ oldText: content, newText: applied.content })
    setShowDiff(true)
  }

  const onSelectionAction = (operation) => {
    handleSelectionAction(operation, selection)
    setSelection(null)
  }

  return (
    <div className="flex h-full relative">
      {/* ====== 主编辑区 ====== */}
      <div className="flex-1 flex flex-col min-h-0 min-w-0">
        {/* 标题栏 */}
        <div className="flex items-center gap-2 md:gap-3 px-2 md:px-6 py-2 md:py-3 border-b border-gray-800 bg-gray-900 shrink-0">
          <button
            onClick={() => navigate('/')}
            className="text-gray-500 hover:text-gray-300 shrink-0"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" />
            </svg>
          </button>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="flex-1 min-w-0 text-sm md:text-lg font-semibold border-0 outline-none focus:ring-0 bg-transparent text-gray-100 placeholder-gray-600"
            placeholder="输入文档标题..."
          />
          <span className="text-[10px] md:text-xs text-gray-500 hidden sm:inline shrink-0">
            {saving ? '保存中...' : saved ? '已保存' : '未保存'}
          </span>

          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className={`flex items-center gap-1 px-2 md:px-3 py-1.5 text-xs md:text-sm rounded-lg transition-colors ${
                showPreview ? 'bg-blue-500/20 text-blue-400' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={showPreview ? 'M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M15 12a3 3 0 01-6 0 3 3 0 016 0z' : 'M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z'} />
              </svg>
              <span className="hidden sm:inline">预览</span>
            </button>

            <button
              onClick={() => setShowShare(true)}
              className="flex items-center gap-1 px-2 md:px-3 py-1.5 text-xs md:text-sm rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-800 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
              </svg>
              <span className="hidden sm:inline">协作</span>
            </button>

            <button
              onClick={() => setShowHistory(!showHistory)}
              className={`flex items-center gap-1 px-2 md:px-3 py-1.5 text-xs md:text-sm rounded-lg transition-colors ${
                showHistory ? 'bg-blue-500/20 text-blue-400' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="hidden sm:inline">历史</span>
            </button>

            <div className="hidden md:block">
              <ExportMenu title={title} content={content} docId={id} />
            </div>

            {/* 移动端 AI 面板切换 */}
            <button
              onClick={() => setShowAIPanel(!showAIPanel)}
              className={`md:hidden flex items-center gap-1 px-2 py-1.5 text-xs rounded-lg transition-colors ${
                showAIPanel ? 'bg-purple-500/20 text-purple-400' : 'text-gray-400 hover:text-gray-200 hover:bg-gray-800'
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 00-2.455 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
              </svg>
              AI
            </button>
          </div>
        </div>

        {/* 编辑器 + 预览 */}
        <div className="flex-1 flex min-h-0 relative">
          <Editor content={content} onChange={setContent} onSelectionChange={setSelection} />
          {showPreview && <Preview content={content} />}

          {/* 选区浮动工具栏 */}
          {selection && (
            <div
              className="absolute bottom-4 left-2 md:bottom-6 md:left-1/2 md:-translate-x-1/2 bg-gray-800 border border-gray-600 rounded-xl shadow-2xl px-2 py-1.5 flex items-center gap-1 z-30 flex-wrap justify-center"
              onMouseDown={(e) => e.preventDefault()}
            >
              <span className="text-[10px] md:text-xs text-gray-400 px-1 md:px-2">{selection.text.length} 字已选</span>
              <div className="w-px h-4 md:h-5 bg-gray-600 hidden sm:block" />
              <button
                onClick={() => onSelectionAction('line_edit')}
                disabled={aiLoading}
                className="px-2 md:px-3 py-1 text-[10px] md:text-xs rounded-lg text-blue-400 hover:bg-blue-500/20 transition-colors disabled:opacity-40"
              >
                润色
              </button>
              <button
                onClick={() => onSelectionAction('structural_edit')}
                disabled={aiLoading}
                className="px-2 md:px-3 py-1 text-[10px] md:text-xs rounded-lg text-purple-400 hover:bg-purple-500/20 transition-colors disabled:opacity-40"
              >
                结构
              </button>
              <button
                onClick={() => onSelectionAction('continue')}
                disabled={aiLoading}
                className="px-2 md:px-3 py-1 text-[10px] md:text-xs rounded-lg text-green-400 hover:bg-green-500/20 transition-colors disabled:opacity-40"
              >
                续写
              </button>
              <div className="w-px h-4 md:h-5 bg-gray-600" />
              <button
                onClick={() => setSelection(null)}
                className="px-1 md:px-2 py-1 text-[10px] md:text-xs text-gray-500 hover:text-gray-300"
              >
                ✕
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ====== 桌面端侧边栏：版本历史 ====== */}
      {showHistory && (
        <div className="hidden md:block w-80 border-l border-gray-800 bg-gray-900 shrink-0">
          <VersionHistory
            docId={id}
            currentContent={content}
            onRestore={(oldContent) => {
              setContent(oldContent)
              save(title, oldContent, 'manual')
            }}
          />
        </div>
      )}

      {/* 移动端：历史面板 overlay */}
      {showHistory && (
        <div className="md:hidden fixed inset-0 z-40 flex" onClick={() => setShowHistory(false)}>
          <div className="flex-1 bg-black/40" />
          <div className="w-80 max-w-[85vw] bg-gray-900 border-l border-gray-800 h-full overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <h3 className="text-sm font-semibold text-gray-200">版本历史</h3>
              <button onClick={() => setShowHistory(false)} className="text-gray-500 hover:text-gray-300">&times;</button>
            </div>
            <VersionHistory
              docId={id}
              currentContent={content}
              onRestore={(oldContent) => {
                setContent(oldContent)
                save(title, oldContent, 'manual')
                setShowHistory(false)
              }}
            />
          </div>
        </div>
      )}

      {/* ====== 桌面端侧边栏：AI 面板 ====== */}
      <div className="hidden md:flex shrink-0 w-80 border-l border-gray-800">
        <AIPanel
          onAIRun={handleAIRun}
          onPipeline={handlePipeline}
          loading={aiLoading}
          pipelineLoading={pipelineLoading}
          note={note}
          onNoteChange={setNote}
          activeOp={activeOp}
          onCancelRequest={handleCancelRequest}
        />
      </div>

      {/* 移动端：AI 面板 overlay */}
      {showAIPanel && (
        <div className="md:hidden fixed inset-0 z-40 flex" onClick={() => setShowAIPanel(false)}>
          <div className="flex-1 bg-black/40" />
          <div className="w-80 max-w-[85vw] bg-gray-900 border-l border-gray-800 h-full overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-800">
              <h3 className="text-sm font-semibold text-gray-200">编辑工作室</h3>
              <button onClick={() => setShowAIPanel(false)} className="text-gray-500 hover:text-gray-300 text-lg leading-none">&times;</button>
            </div>
            <AIPanel
              onAIRun={handleAIRun}
              onPipeline={handlePipeline}
              loading={aiLoading}
              pipelineLoading={pipelineLoading}
              note={note}
              onNoteChange={setNote}
              activeOp={activeOp}
              onCancelRequest={handleCancelRequest}
              hideHeader
            />
          </div>
        </div>
      )}

      {/* ====== 弹窗类组件 ====== */}
      {showShare && (
        <ShareDialog docId={parseInt(id, 10) || 0} onClose={() => setShowShare(false)} />
      )}

      {showDiff && diffData && (
        <DiffPreview
          oldText={diffData.oldText}
          newText={diffData.newText}
          onClose={() => { setShowDiff(false); setDiffData(null) }}
          onApply={() => applyAIResult()}
        />
      )}

      {/* AI 结果弹窗 */}
      {aiResult && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-2 md:p-0" onClick={() => setAiResult(null)}>
          <div
            className="bg-gray-900 rounded-xl shadow-xl border border-gray-700 w-full max-w-2xl max-h-[85vh] md:max-h-[70vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`flex items-center justify-between px-4 md:px-6 py-3 md:py-4 border-b rounded-t-xl ${aiResult.error ? 'border-red-500/50 bg-red-500/10' : aiResult.operation === 'pipeline' ? 'bg-gradient-to-r from-purple-500/10 via-blue-500/10 to-amber-500/10 border-gray-600' : OP_COLORS[aiResult.operation] || 'border-gray-700'}`}>
              <h3 className="font-semibold text-sm md:text-base text-gray-100">
                {aiResult.error ? '错误' : aiResult.operation === 'pipeline' ? '全流程报告' : OP_LABELS[aiResult.operation] || aiResult.operation}
                {aiResult.selectedText && <span className="ml-2 text-xs font-normal text-gray-400">（选区 {aiResult.selectedText.length} 字）</span>}
              </h3>
              <button onClick={() => setAiResult(null)} className="text-gray-500 hover:text-gray-300 text-xl leading-none">&times;</button>
            </div>
            <div className="p-4 md:p-6 overflow-y-auto flex-1">
              <div className="whitespace-pre-wrap font-sans text-xs md:text-sm leading-relaxed text-gray-300">
                {aiResult.text}
              </div>
            </div>
            {!aiResult.error && !aiResult.pipelineStage && (
              <div className="flex gap-2 md:gap-3 px-4 md:px-6 py-3 md:py-4 border-t border-gray-700 justify-between flex-wrap">
                <div className="flex gap-1 md:gap-2 flex-wrap">
                  {aiResult.operation === 'copy_review' && (
                    <>
                      <button onClick={() => handleFeedbackTo('structural_edit')}
                        className="px-2 md:px-3 py-1.5 md:py-2 text-[10px] md:text-xs rounded-lg text-purple-400 hover:bg-purple-500/20 border border-purple-500/30 transition-colors">
                        发给结构编辑
                      </button>
                      <button onClick={() => handleFeedbackTo('line_edit')}
                        className="px-2 md:px-3 py-1.5 md:py-2 text-[10px] md:text-xs rounded-lg text-blue-400 hover:bg-blue-500/20 border border-blue-500/30 transition-colors">
                        发给润色编辑
                      </button>
                    </>
                  )}
                  {aiResult.operation === 'structural_edit' && (
                    <button onClick={() => handleFeedbackTo('line_edit')}
                      className="px-2 md:px-3 py-1.5 md:py-2 text-[10px] md:text-xs rounded-lg text-blue-400 hover:bg-blue-500/20 border border-blue-500/30 transition-colors">
                      发给润色编辑
                    </button>
                  )}
                  {aiResult.operation === 'line_edit' && (
                    <button onClick={() => handleFeedbackTo('copy_review')}
                      className="px-2 md:px-3 py-1.5 md:py-2 text-[10px] md:text-xs rounded-lg text-amber-400 hover:bg-amber-500/20 border border-amber-500/30 transition-colors">
                      发给终审核校
                    </button>
                  )}
                </div>
                <div className="flex gap-2 md:gap-3">
                  <button onClick={() => setAiResult(null)}
                    className="px-3 md:px-4 py-1.5 md:py-2 text-xs md:text-sm text-gray-400 hover:text-gray-200 transition-colors">
                    {aiResult.operation === 'copy_review' || aiResult.operation === 'pipeline' ? '关闭' : '取消'}
                  </button>
                  {aiResult.operation !== 'copy_review' && aiResult.operation !== 'pipeline' && (
                    <>
                      <button onClick={openDiffPreview}
                        className="px-3 md:px-4 py-1.5 md:py-2 text-xs md:text-sm text-gray-300 border border-gray-600 rounded-lg hover:bg-gray-800 transition-colors">
                        预览对比
                      </button>
                      <button onClick={() => applyAIResult()}
                        className="px-3 md:px-4 py-1.5 md:py-2 text-xs md:text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
                        {aiResult.operation === 'structural_edit' ? '应用结构' :
                         aiResult.operation === 'line_edit' ? '应用润色' :
                         aiResult.operation === 'continue' ? '追加到文末' :
                         aiResult.operation === 'generate_title' ? '应用标题' : '应用'}
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 取消确认弹窗 */}
      {cancelTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60] p-4" onClick={() => setCancelTarget(null)}>
          <div
            className="bg-gray-900 rounded-xl shadow-xl border border-gray-700 p-6 max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold text-gray-100 mb-2">确认取消</h3>
            <p className="text-sm text-gray-400 mb-6">
              {cancelTarget === 'pipeline'
                ? '确定要取消正在运行的全流程处理吗？'
                : `确定要取消正在执行的「${OP_LABELS[cancelTarget] || cancelTarget}」操作吗？`}
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setCancelTarget(null)}
                className="px-4 py-2 text-sm text-gray-400 hover:text-gray-200 transition-colors"
              >
                继续等待
              </button>
              <button
                onClick={doCancel}
                className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                取消操作
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
