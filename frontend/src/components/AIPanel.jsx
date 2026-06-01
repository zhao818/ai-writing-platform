import { useState } from 'react'

const THEMES = {
  structural_edit: {
    accent: 'purple',
    border: 'border-purple-500/30 hover:border-purple-500/60',
    bg: 'hover:bg-purple-500/5',
    text: 'group-hover:text-purple-400',
    quote: 'border-purple-500/40 group-hover:border-purple-500/60',
    dot: 'bg-purple-500',
    badge: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
  },
  line_edit: {
    accent: 'blue',
    border: 'border-blue-500/30 hover:border-blue-500/60',
    bg: 'hover:bg-blue-500/5',
    text: 'group-hover:text-blue-400',
    quote: 'border-blue-500/40 group-hover:border-blue-500/60',
    dot: 'bg-blue-500',
    badge: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
  },
  copy_review: {
    accent: 'amber',
    border: 'border-amber-500/30 hover:border-amber-500/60',
    bg: 'hover:bg-amber-500/5',
    text: 'group-hover:text-amber-400',
    quote: 'border-amber-500/40 group-hover:border-amber-500/60',
    dot: 'bg-amber-500',
    badge: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  },
  continue: {
    accent: 'green',
    border: 'border-green-500/30 hover:border-green-500/60',
    bg: 'hover:bg-green-500/5',
    text: 'group-hover:text-green-400',
    quote: 'border-green-500/40 group-hover:border-green-500/60',
    dot: 'bg-green-500',
    badge: 'bg-green-500/20 text-green-400 border-green-500/30',
  },
  generate_title: {
    accent: 'rose',
    border: 'border-rose-500/30 hover:border-rose-500/60',
    bg: 'hover:bg-rose-500/5',
    text: 'group-hover:text-rose-400',
    quote: 'border-rose-500/40 group-hover:border-rose-500/60',
    dot: 'bg-rose-500',
    badge: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  },
}

const SECTIONS = [
  {
    id: 'edit',
    label: '编辑团队',
    items: [
      {
        id: 'structural_edit',
        label: '结构架构',
        role: '林建业 · 架构编辑',
        badge: '25年',
        quote: '"结构是思想的骨架"',
        desc: '前商务印书馆副总编辑。审视核心论点、骨架逻辑、节奏密度、首尾力量。',
        action: '分析结构',
      },
      {
        id: 'line_edit',
        label: '深度润色',
        role: '周敏 · 文字编辑',
        badge: '18年',
        quote: '"每个字都该有它的位置"',
        desc: '前《收获》杂志资深编辑。逐句打磨语言，修正语法、优化节奏、替换平庸措辞。',
        action: '逐行润色',
      },
      {
        id: 'copy_review',
        label: '终审核校',
        role: '陈恪 · 终审编辑',
        badge: '32年',
        quote: '"出版无小事"',
        desc: '前人民文学出版社终审室主任。审查事实准确性、术语规范、风格一致、版权风险。',
        action: '全面审核',
      },
    ],
  },
  {
    id: 'tools',
    label: '辅助工具',
    items: [
      {
        id: 'continue',
        label: '续写',
        role: '苏雨 · 职业作家',
        badge: '4部长篇',
        quote: '"让读者看不出换人了"',
        desc: '快速适配原文风格、语调、叙事视角，从结尾处自然衔接续写。',
        action: '开始续写',
      },
      {
        id: 'generate_title',
        label: '标题建议',
        role: '方标题 · 标题编辑',
        badge: '800+期封面',
        quote: '"好标题三要素：准确、简洁、有钩子"',
        desc: '前《三联生活周刊》封面标题主笔。从不同角度构思 5 个标题，不标题党。',
        action: '生成标题',
      },
    ],
  },
]

export default function AIPanel({ onAIRun, onPipeline, loading, pipelineLoading, note, onNoteChange, activeOp, onCancelRequest, hideHeader }) {
  const [localActiveOp, setLocalActiveOp] = useState(null)

  const handleRun = (op) => {
    if (loading && activeOp === op.id) {
      onCancelRequest && onCancelRequest(op.id)
      return
    }
    if (pipelineLoading) {
      onCancelRequest && onCancelRequest('pipeline')
      return
    }
    setLocalActiveOp(op.id)
    onAIRun(op.id)
  }

  return (
    <div className="w-full bg-gray-900 flex flex-col">
      {!hideHeader && (
        <div className="px-5 py-4 border-b border-gray-800">
          <h2 className="text-sm font-bold text-gray-200 tracking-wide">编辑工作室</h2>
          <p className="text-xs text-gray-500 mt-0.5">每位编辑各司其职，按出版流程分工</p>
        </div>
      )}

      {/* 自定义指令 */}
      <div className="px-4 pt-3">
        <textarea
          value={note}
          onChange={(e) => onNoteChange && onNoteChange(e.target.value)}
          placeholder={'补充指令（可选）：如「重点优化第二段过渡」、「语气更正式些」...'}
          className="w-full h-14 text-xs resize-none rounded-lg border border-gray-700 bg-gray-800 text-gray-300 placeholder-gray-500 px-3 py-2 focus:outline-none focus:border-gray-600 transition-colors"
          spellCheck={false}
        />
      </div>

      {/* 一键全流程 */}
      <div className="px-4 pt-2">
        <button
          onClick={() => {
            if (pipelineLoading) {
              onCancelRequest && onCancelRequest('pipeline')
            } else {
              onPipeline()
            }
          }}
          disabled={loading && !pipelineLoading}
          className="w-full py-2 text-xs font-medium rounded-lg bg-gradient-to-r from-purple-600/30 via-blue-600/30 to-amber-600/30 border border-gray-600 text-gray-200 hover:border-gray-500 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {pipelineLoading ? (
            <span className="flex items-center justify-center gap-2">
              <span className="animate-pulse">处理中，点击取消...</span>
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              一键全流程：架构 → 润色 → 审核
            </span>
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {SECTIONS.map((section) => (
          <div key={section.id}>
            <div className="flex items-center gap-2 mb-2">
              <div className="h-px flex-1 bg-gray-800" />
              <span className="text-xs text-gray-500 font-medium tracking-wider">{section.label}</span>
              <div className="h-px flex-1 bg-gray-800" />
            </div>

            {section.items.map((op) => {
              const t = THEMES[op.id] || THEMES.structural_edit
              return (
                <button
                  key={op.id}
                  onClick={() => handleRun(op)}
                  disabled={(loading && activeOp !== op.id) || pipelineLoading}
                  className={`w-full text-left p-3 mb-2 rounded-lg border ${t.border} ${t.bg} transition-all disabled:opacity-40 group relative overflow-hidden`}
                >
                  {/* Left color bar */}
                  <div className={`absolute left-0 top-0 bottom-0 w-0.5 ${t.dot}`} />

                  <div className="flex items-start justify-between gap-2 pl-0.5">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`font-semibold text-sm text-gray-100 ${t.text} transition-colors`}>
                          {op.label}
                        </span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${t.badge}`}>
                          {op.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 mt-0.5">{op.role}</p>
                    </div>
                  </div>

                  <p className={`text-xs text-gray-500 italic mt-1.5 border-l-2 pl-2 transition-colors ${t.quote}`}>
                    {op.quote}
                  </p>

                  <p className="text-xs text-gray-600 mt-1.5 leading-relaxed pl-0.5">
                    {op.desc}
                  </p>

                  <div className="flex items-center justify-between mt-2 pl-0.5">
                    <span className="text-xs text-gray-600">点击执行</span>
                    {loading && activeOp === op.id && (
                      <span className={`text-xs ${t.text.replace('group-hover:', '')} animate-pulse`}>
                        处理中，点击取消
                      </span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
