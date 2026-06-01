import { useState, useEffect } from 'react'
import api from '../api'

export default function SettingsPage() {
  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  useEffect(() => {
    api.get('/settings/')
      .then((r) => setSettings(r.data))
      .catch(() => setMessage('加载设置失败'))
      .finally(() => setLoading(false))
  }, [])

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')
    try {
      const r = await api.put('/settings/', settings)
      setSettings(r.data)
      setMessage('保存成功')
    } catch (err) {
      setMessage('保存失败: ' + (err.response?.data?.detail || err.message))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <p className="text-gray-500 text-center py-12">加载中...</p>
  }

  const inputClass = "w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-gray-100 focus:ring-2 focus:ring-blue-500 outline-none font-mono text-sm placeholder-gray-500"

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      <h1 className="text-2xl font-bold mb-6 text-gray-100">AI 接口设置</h1>

      {message && (
        <div className={`rounded-lg px-4 py-3 mb-4 text-sm ${
          message.includes('失败') ? 'bg-red-900/40 text-red-400 border border-red-800' : 'bg-green-900/40 text-green-400 border border-green-800'
        }`}>
          {message}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">接口类型</label>
          <select
            value={settings?.ai_provider || 'openai'}
            onChange={(e) => setSettings({ ...settings, ai_provider: e.target.value })}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-gray-100 focus:ring-2 focus:ring-blue-500 outline-none"
          >
            <option value="openai">OpenAI 兼容 (本地模型 / OpenAI / DeepSeek等)</option>
            <option value="anthropic">Anthropic 兼容 (Claude API / DeepSeek Anthropic等)</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">API 地址</label>
          <input
            type="text"
            value={settings?.ai_base_url || ''}
            onChange={(e) => setSettings({ ...settings, ai_base_url: e.target.value })}
            className={inputClass}
            placeholder="http://127.0.0.1:8080"
          />
          <p className="text-xs text-gray-500 mt-1">
            OpenAI: 含 /v1 如 https://api.openai.com/v1 或不含如 http://127.0.0.1:8080（自动补全）<br/>
            Anthropic: 到 .../anthropic 为止，如 https://api.deepseek.com/anthropic
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">API Key</label>
          <input
            type="password"
            value={settings?.ai_api_key || ''}
            onChange={(e) => setSettings({ ...settings, ai_api_key: e.target.value })}
            className={inputClass}
            placeholder="sk-... 或本地模型填任意值"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-1">模型名称</label>
          <input
            type="text"
            value={settings?.ai_model || ''}
            onChange={(e) => setSettings({ ...settings, ai_model: e.target.value })}
            className={inputClass}
            placeholder="qwen3.5-2b-q8_0.gguf"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {saving ? '保存中...' : '保存设置'}
        </button>
      </form>

      <div className="mt-8 p-4 bg-gray-900 border border-gray-800 rounded-lg text-sm text-gray-400">
        <h3 className="font-medium text-gray-300 mb-2">常用配置参考</h3>
        <table className="w-full">
          <thead>
            <tr className="text-left text-xs uppercase text-gray-500">
              <th className="py-1">来源</th>
              <th className="py-1">类型</th>
              <th className="py-1">地址</th>
            </tr>
          </thead>
          <tbody className="text-xs">
            <tr>
              <td className="py-1">本地 llama-cpp</td>
              <td className="py-1">OpenAI</td>
              <td className="py-1 font-mono">http://127.0.0.1:8080</td>
            </tr>
            <tr>
              <td className="py-1">DeepSeek Anthropic</td>
              <td className="py-1">Anthropic</td>
              <td className="py-1 font-mono">https://api.deepseek.com/anthropic</td>
            </tr>
            <tr>
              <td className="py-1">阿里云 DashScope</td>
              <td className="py-1">OpenAI</td>
              <td className="py-1 font-mono">https://dashscope.aliyuncs.com/compatible-mode/v1</td>
            </tr>
            <tr>
              <td className="py-1">OpenAI 官方</td>
              <td className="py-1">OpenAI</td>
              <td className="py-1 font-mono">https://api.openai.com/v1</td>
            </tr>
            <tr>
              <td className="py-1">Anthropic 官方</td>
              <td className="py-1">Anthropic</td>
              <td className="py-1 font-mono">https://api.anthropic.com</td>
            </tr>
            <tr>
              <td className="py-1">Ollama 本地</td>
              <td className="py-1">OpenAI</td>
              <td className="py-1 font-mono">http://127.0.0.1:11434</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
