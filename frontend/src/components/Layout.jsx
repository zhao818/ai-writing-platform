import { useState, useEffect } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function detectPlatform() {
  const ua = navigator.userAgent
  const isIOS = /iPhone|iPad|iPod/.test(ua)
  const isAndroid = /Android/.test(ua)
  const isMac = /Macintosh/.test(ua)
  const isWindows = /Windows/.test(ua)

  let browser = 'chrome'
  if (/CriOS/.test(ua)) browser = 'chrome-ios'
  else if (/FxiOS/.test(ua)) browser = 'firefox-ios'
  else if (/EdgiOS/.test(ua)) browser = 'edge-ios'
  else if (/SamsungBrowser/.test(ua)) browser = 'samsung'
  else if (/UCBrowser/.test(ua)) browser = 'uc'
  else if (/Firefox/.test(ua)) browser = 'firefox'
  else if (/Edg/.test(ua)) browser = 'edge'
  else if (/Safari/.test(ua) && !/Chrome/.test(ua)) browser = 'safari'

  return { isIOS, isAndroid, isMac, isWindows, browser }
}

export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [installPrompt, setInstallPrompt] = useState(null)
  const [showInstall, setShowInstall] = useState(false)
  const [platform] = useState(detectPlatform)

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault()
      setInstallPrompt(e)
    }
    window.addEventListener('beforeinstallprompt', handler)
    // Also listen for appinstalled to know when they've installed
    const installed = () => setInstallPrompt(null)
    window.addEventListener('appinstalled', installed)
    return () => {
      window.removeEventListener('beforeinstallprompt', handler)
      window.removeEventListener('appinstalled', installed)
    }
  }, [])

  const handleInstall = async () => {
    // Chrome/Edge with native prompt
    if (installPrompt) {
      await installPrompt.prompt()
      const { outcome } = await installPrompt.userChoice
      if (outcome === 'accepted') {
        setInstallPrompt(null)
        return
      }
      // User declined native prompt, show manual guide
    }
    // All other cases: show platform-specific guide
    setShowInstall(true)
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const isStandalone = window.matchMedia('(display-mode: standalone)').matches

  // Render platform-specific install instructions
  const renderGuide = () => {
    if (platform.isIOS) {
      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1" />
            </svg>
            <span>Safari 浏览器</span>
          </div>
          <ol className="text-sm text-gray-300 space-y-2 ml-7">
            <li>点击底部 <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gray-700 text-xs">⎋</span> <strong>分享</strong></li>
            <li>滑动找到 <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-blue-600/20 text-blue-400 text-xs">＋</span> <strong>「添加到主屏幕」</strong></li>
            <li>点击右上角 <strong>「添加」</strong></li>
          </ol>
          <p className="text-xs text-gray-500 ml-7">添加到主屏幕后，可像普通 App 一样使用</p>
        </div>
      )
    }

    if (platform.isAndroid) {
      const browserName = {
        chrome: 'Chrome',
        samsung: 'Samsung Internet',
        firefox: 'Firefox',
        edge: 'Edge',
        uc: 'UC 浏览器',
      }[platform.browser] || '浏览器'

      return (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm text-gray-300">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
            </svg>
            <span>{browserName} 浏览器</span>
          </div>
          <ol className="text-sm text-gray-300 space-y-2 ml-7">
            <li>点击右上角 <strong>⋮</strong>（更多菜单）</li>
            <li>选择 <strong>「添加到主屏幕」</strong> 或 <strong>「安装应用」</strong></li>
            {platform.browser === 'firefox' && (
              <li>如找不到，可点击地址栏旁的 <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gray-700 text-xs">🏠</span> 小房子图标</li>
            )}
          </ol>
          <p className="text-xs text-gray-500 ml-7">安装后桌面会出现「AI 写作助手」图标</p>
        </div>
      )
    }

    // Desktop
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-2 text-sm text-gray-300">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          <span>桌面端安装</span>
        </div>
        <ol className="text-sm text-gray-300 space-y-2 ml-7">
          <li>点击地址栏右侧的 <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-gray-700 text-xs">⬇</span> 安装图标</li>
          <li>或在 Chrome 菜单中选择 <strong>「安装 AI 写作助手」</strong></li>
        </ol>
      </div>
    )
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <header className="bg-gray-900 border-b border-gray-800 px-3 md:px-6 py-2 md:py-3 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 md:gap-6">
          <Link to="/" className="text-lg md:text-xl font-bold text-blue-400">
            AI 写作助手
          </Link>
          <Link to="/" className="text-xs md:text-sm text-gray-400 hover:text-gray-200 hidden sm:inline">
            我的文档
          </Link>
        </div>
        <div className="flex items-center gap-2 md:gap-4">
          {!isStandalone && (
            <button
              onClick={handleInstall}
              className="flex items-center gap-1 md:gap-1.5 px-2 md:px-3 py-1.5 text-xs md:text-sm rounded-lg bg-blue-600/20 border border-blue-500/30 text-blue-400 hover:bg-blue-600/30 hover:border-blue-500/50 transition-all"
              title="安装到手机 / 桌面"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l-4-4m4 4l4-4M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1" />
              </svg>
              <span className="hidden sm:inline">安装应用</span>
            </button>
          )}
          <Link
            to="/settings"
            className="flex items-center gap-1 md:gap-1.5 px-2 md:px-3 py-1.5 text-xs md:text-sm rounded-lg bg-gray-800 border border-gray-600 text-gray-300 hover:bg-gray-700 hover:border-gray-500 hover:text-gray-100 transition-all"
            title="设置"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-3.5 w-3.5 md:h-4 md:w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="hidden sm:inline">设置</span>
          </Link>
          <span className="text-xs md:text-sm text-gray-400 hidden md:inline">{user?.username}</span>
          <button
            onClick={handleLogout}
            className="text-xs md:text-sm text-gray-400 hover:text-red-400 transition-colors"
          >
            退出
          </button>
        </div>
      </header>
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>

      {/* 安装引导弹窗 */}
      {showInstall && (
        <div className="fixed inset-0 bg-black/50 flex items-end sm:items-center justify-center z-50 p-4" onClick={() => setShowInstall(false)}>
          <div
            className="bg-gray-900 rounded-2xl shadow-xl border border-gray-700 p-6 max-w-sm w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-gray-100 mb-4">
              安装 AI 写作助手
            </h3>
            {renderGuide()}
            <button
              onClick={() => setShowInstall(false)}
              className="w-full mt-5 py-2.5 text-sm bg-gray-800 text-gray-300 rounded-lg hover:bg-gray-700 transition-colors"
            >
              知道了
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
