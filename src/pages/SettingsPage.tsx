import { useState, useEffect, useRef } from 'react'
import { useAppStore } from '../stores'
import { initAIConfig } from '../services/aiService'
import Select from '../components/Select'
import type { Config } from '../types'

export default function SettingsPage() {
  const { config, setConfig, theme, setTheme, setShowUserManagementModal, setShowUserEditModal } = useAppStore()
  const [provider, setProvider] = useState<'anthropic' | 'openai'>('openai')
  const [apiKey, setApiKey] = useState('')
  const [baseUrl, setBaseUrl] = useState('')
  const [model, setModel] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null)
  const [saved, setSaved] = useState(false)
  const savedTimerRef = useRef<ReturnType<typeof setTimeout>>()

  const isDark = theme === 'dark'

  useEffect(() => {
    if (!saved) return
    savedTimerRef.current = setTimeout(() => setSaved(false), 2000)
    return () => { if (savedTimerRef.current) clearTimeout(savedTimerRef.current) }
  }, [saved])

  useEffect(() => {
    if (config) {
      setProvider(config.provider || 'openai')
      setApiKey(config.apiKey || '')
      setBaseUrl(config.baseUrl || '')
      setModel(config.model || '')
    }
  }, [config])

  async function handleTest() {
    setTesting(true)
    setTestResult(null)
    try {
      const result = await window.electronAPI.testConnection({ provider, apiKey, baseUrl, model })
      setTestResult(result)
    } catch (error: any) {
      setTestResult({ success: false, message: error.message })
    } finally {
      setTesting(false)
    }
  }

  async function handleSave() {
    const newConfig: Partial<Config> = { provider, apiKey, baseUrl, model }
    await window.electronAPI.saveConfig(newConfig)
    const updated = await window.electronAPI.getConfig()
    setConfig(updated)
    initAIConfig(updated)
    setSaved(true)
  }

  const cardStyle = {
    background: isDark
      ? 'linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)'
      : 'linear-gradient(145deg, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0.6) 100%)',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}`,
  }

  const inputStyle = {
    background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
    border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}`,
    color: isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.8)',
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <h1 className="text-xl font-extralight tracking-wide mb-6" style={{ color: isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.85)' }}>设置</h1>

      {/* 外观设置 */}
      <div className="rounded-xl p-5 mb-4" style={cardStyle}>
        <h2 className="text-sm font-medium mb-4" style={{ color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)' }}>外观</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-xs mb-1" style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}>主题模式</label>
            <Select isDark={isDark}
              value={theme}
              onChange={(v) => setTheme(v as 'dark' | 'light')}
              options={[
                { label: '深色模式', value: 'dark' },
                { label: '浅色模式', value: 'light' },
              ]}
              style={inputStyle}
            />
          </div>
        </div>
      </div>

      {/* AI 模型配置 */}
      <div className="rounded-xl p-5 mb-4" style={cardStyle}>
        <h2 className="text-sm font-medium mb-4" style={{ color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)' }}>AI 模型配置</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-xs mb-1" style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}>模型提供商</label>
            <Select isDark={isDark}
              value={provider}
              onChange={(v) => setProvider(v as 'anthropic' | 'openai')}
              options={[
                { label: 'OpenAI 兼容', value: 'openai' },
                { label: 'Anthropic', value: 'anthropic' },
              ]}
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}>API Key</label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="sk-..."
              className="w-full px-3 py-2 rounded-lg text-sm placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}>Base URL</label>
            <input
              type="text"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={provider === 'anthropic' ? 'https://api.anthropic.com' : 'https://api.openai.com'}
              className="w-full px-3 py-2 rounded-lg text-sm placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
              style={inputStyle}
            />
          </div>

          <div>
            <label className="block text-xs mb-1" style={{ color: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.45)' }}>模型名称</label>
            <input
              type="text"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder={provider === 'anthropic' ? 'claude-sonnet-4-20250514' : 'gpt-4o'}
              className="w-full px-3 py-2 rounded-lg text-sm placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
              style={inputStyle}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 mt-5">
          <button
            onClick={handleTest}
            disabled={testing || !apiKey}
            className="px-4 py-2 text-sm rounded-lg disabled:opacity-40"
            style={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}` }}
          >
            {testing ? '测试中...' : '测试连接'}
          </button>
          <button
            onClick={handleSave}
            className="px-4 py-2 text-sm rounded-lg text-white/80"
            style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
          >
            {saved ? '已保存 ✓' : '保存'}
          </button>
          {testResult && (
            <span className="text-sm" style={{ color: testResult.success ? 'rgba(74,222,128,0.8)' : 'rgba(239,68,68,0.8)' }}>
              {testResult.success ? '连接成功' : testResult.message}
            </span>
          )}
        </div>
      </div>

      {/* 用户管理 */}
      <div className="rounded-xl p-5 mb-4" style={cardStyle}>
        <h2 className="text-sm font-medium mb-4" style={{ color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)' }}>用户管理</h2>
        <div className="space-y-3">
          <button
            onClick={() => setShowUserEditModal(true)}
            className="w-full flex items-center gap-3 p-3 rounded-lg text-left text-sm transition-colors hover:bg-black/5"
            style={{ color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }}
          >
            <svg className="w-4 h-4" style={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            <div>
              <div>编辑个人信息</div>
              <div className="text-[10px] mt-0.5" style={{ color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.35)' }}>修改姓名、年级、学校</div>
            </div>
          </button>
          <button
            onClick={() => setShowUserManagementModal(true)}
            className="w-full flex items-center gap-3 p-3 rounded-lg text-left text-sm transition-colors hover:bg-black/5"
            style={{ color: isDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)', border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }}
          >
            <svg className="w-4 h-4" style={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
            </svg>
            <div>
              <div>管理所有用户</div>
              <div className="text-[10px] mt-0.5" style={{ color: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.35)' }}>创建、编辑、删除用户，管理密码</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  )
}
