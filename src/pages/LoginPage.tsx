import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../stores'
import type { User } from '../types'

export default function LoginPage() {
  const navigate = useNavigate()
  const { setCurrentUser, setConfig } = useAppStore()
  const [users, setUsers] = useState<User[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newGrade, setNewGrade] = useState('高一')
  const [newSchool, setNewSchool] = useState('')
  const [isTransitioning, setIsTransitioning] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [password, setPassword] = useState('')
  const [needSetPassword, setNeedSetPassword] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loginError, setLoginError] = useState('')

  useEffect(() => { loadUsers() }, [])

  async function loadUsers() {
    setUsers(await window.electronAPI.getUsers())
  }

  async function handleLogin() {
    if (!selectedId) return
    const user = users.find(u => u.id === selectedId)
    if (!user) return

    // 用户未设置密码，先要求设置密码
    if (!user.password) {
      setNeedSetPassword(true)
      setShowPassword(true)
      return
    }

    // 用户已设置密码，验证密码
    if (!password) {
      setShowPassword(true)
      return
    }

    try {
      const verifyResult = await window.electronAPI.verifyUserPassword(user.id, password)
      if (!verifyResult.success) {
        setLoginError(verifyResult.error || '密码错误')
        setPassword('')
        return
      }

      setIsTransitioning(true)
      await window.electronAPI.setCurrentUser(user.id)
      const config = await window.electronAPI.getConfig()
      setCurrentUser(user)
      if (config) setConfig(config)
      setTimeout(() => navigate('/'), 600)
    } catch (e: any) {
      setLoginError('登录失败: ' + (e.message || e))
      setPassword('')
    }
  }

  async function handleSetPassword() {
    if (!selectedId || !newPassword) return
    if (newPassword.length < 4) {
      alert('密码至少需要4位')
      return
    }
    if (newPassword !== confirmPassword) {
      alert('两次输入的密码不一致')
      return
    }
    try {
      const result = await window.electronAPI.updateUserPassword(selectedId, newPassword)
      if (result.success) {
        setNeedSetPassword(false)
        setPassword('')
        setNewPassword('')
        setConfirmPassword('')
        const updatedUsers = await window.electronAPI.getUsers()
        setUsers(updatedUsers)
        const user = updatedUsers.find((u: User) => u.id === selectedId)
        if (user) {
          setIsTransitioning(true)
          await window.electronAPI.setCurrentUser(user.id)
          const config = await window.electronAPI.getConfig()
          setCurrentUser({ ...user, password: newPassword })
          if (config) setConfig(config)
          setTimeout(() => navigate('/'), 600)
        }
      }
    } catch (e: any) {
      alert('设置密码失败: ' + (e.message || e))
    }
  }

  async function handleCreate() {
    if (!newName.trim()) return
    const result = await window.electronAPI.createUser({ name: newName.trim(), grade: newGrade, school: newSchool.trim() })
    if (result.success) { await loadUsers(); setShowCreate(false); setNewName(''); setNewSchool('') }
  }

  return (
    <div
      className={`h-screen flex items-center justify-center relative overflow-hidden transition-all duration-600 ${isTransitioning ? 'opacity-0 scale-95' : 'opacity-100 scale-100'}`}
      style={{ background: 'linear-gradient(145deg, #0a0a0f 0%, #0d0d14 40%, #08080d 100%)' }}
    >
      {/* 动态背景 */}
      <div className="absolute inset-0" style={{
        background: 'radial-gradient(ellipse at 50% 0%, rgba(59,130,246,0.08) 0%, transparent 60%)',
      }} />

      {/* 网格背景 */}
      <div className="absolute inset-0 opacity-[0.02]" style={{
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)',
        backgroundSize: '60px 60px',
      }} />

      {/* 角标装饰 */}
      <div className="absolute top-8 left-8 w-12 h-12 border-t border-l border-white/5" />
      <div className="absolute top-8 right-8 w-12 h-12 border-t border-r border-white/5" />
      <div className="absolute bottom-8 left-8 w-12 h-12 border-b border-l border-white/5" />
      <div className="absolute bottom-8 right-8 w-12 h-12 border-b border-r border-white/5" />

      <div className="relative z-10 w-full max-w-md px-6">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="relative inline-block mb-6">
            <div className="absolute -inset-4 rounded-full" style={{
              border: '1px solid rgba(59,130,246,0.1)',
              boxShadow: '0 0 60px rgba(59,130,246,0.05)',
            }} />
            <div className="w-20 h-20 rounded-2xl flex items-center justify-center" style={{
              background: 'linear-gradient(145deg, #1a1a2e 0%, #12121a 100%)',
              border: '1px solid rgba(59,130,246,0.15)',
              boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
            }}>
              <svg className="w-10 h-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.2}>
                <path strokeLinecap="round" strokeLinejoin="round" style={{ color: 'rgba(96,165,250,0.7)' }} d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/>
                <path strokeLinecap="round" strokeLinejoin="round" style={{ color: 'rgba(96,165,250,0.7)' }} d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>
                <path strokeLinecap="round" strokeLinejoin="round" style={{ color: 'rgba(59,130,246,0.5)' }} d="M8 7h8M8 11h6"/>
              </svg>
            </div>
          </div>
          <h1 className="text-2xl font-extralight tracking-[0.15em] mb-2" style={{
            background: 'linear-gradient(180deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0.5) 100%)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>云梯高中学习辅助系统</h1>
          <p className="text-white/20 text-xs tracking-[0.4em] uppercase">Study Assistant</p>
        </div>

        {/* 登录卡片 */}
        <div className="rounded-xl p-6" style={{
          background: 'linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)',
          border: '1px solid rgba(255,255,255,0.06)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
        }}>
          {!showCreate ? (
            <>
              <p className="text-white/30 text-xs mb-4 tracking-wider">选择学生账号</p>
              <div className="space-y-2 mb-4 max-h-52 overflow-y-auto pr-1" style={{
                scrollbarWidth: 'thin',
                scrollbarColor: 'rgba(255,255,255,0.1) transparent',
              }}>
                {users.length === 0 ? (
                  <div className="text-center py-8 text-white/20 text-sm">暂无账号，请先创建</div>
                ) : users.map((user) => (
                  <button
                    key={user.id}
                    onClick={() => { setSelectedId(user.id); setShowPassword(false); setPassword(''); setLoginError('') }}
                    className={`w-full flex items-center gap-3 p-3 rounded-lg transition-all ${
                      selectedId === user.id
                        ? 'bg-white/[0.08] border border-white/[0.12]'
                        : 'border border-transparent hover:bg-white/[0.04]'
                    }`}
                  >
                    <div className="w-9 h-9 rounded-full flex items-center justify-center text-sm font-medium"
                      style={{ background: 'linear-gradient(145deg, #1e3a5f 0%, #152238 100%)', color: 'rgba(147,197,253,0.8)' }}>
                      {user.name.charAt(0)}
                    </div>
                    <div className="text-left flex-1">
                      <div className="text-sm text-white/70">{user.name}</div>
                      <div className="text-xs text-white/25">{user.grade}{user.school ? ` · ${user.school}` : ''}</div>
                    </div>
                    {user.password && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'rgba(74,222,128,0.15)', color: 'rgba(74,222,128,0.7)' }}>已设密码</span>
                    )}
                  </button>
                ))}
              </div>

              {/* 密码输入 */}
              {showPassword && selectedId && !needSetPassword && (
                <div className="mb-4">
                  <input
                    type="password"
                    placeholder="请输入密码"
                    value={password}
                    onChange={(e) => { setPassword(e.target.value); setLoginError('') }}
                    onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                    className="w-full px-3 py-2.5 rounded-lg text-sm text-white/80 placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                    style={{ background: 'rgba(255,255,255,0.04)', border: `1px solid ${loginError ? 'rgba(239,68,68,0.4)' : 'rgba(59,130,246,0.2)'}` }}
                    autoFocus
                  />
                  {loginError && (
                    <p className="text-xs mt-1.5" style={{ color: 'rgba(239,68,68,0.8)' }}>{loginError}</p>
                  )}
                </div>
              )}

              {/* 设置密码（首次登录） */}
              {showPassword && selectedId && needSetPassword && (
                <div className="mb-4 space-y-2">
                  <p className="text-xs text-white/40">首次登录，请设置密码</p>
                  <input
                    type="password"
                    placeholder="设置密码（至少4位）"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-lg text-sm text-white/80 placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(59,130,246,0.2)' }}
                    autoFocus
                  />
                  <input
                    type="password"
                    placeholder="确认密码"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSetPassword()}
                    className="w-full px-3 py-2.5 rounded-lg text-sm text-white/80 placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                    style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(59,130,246,0.2)' }}
                  />
                  <button onClick={handleSetPassword} disabled={!newPassword || !confirmPassword}
                    className="w-full py-2.5 text-xs rounded-lg text-white/80 disabled:opacity-30 transition-all"
                    style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}>
                    设置密码并进入
                  </button>
                </div>
              )}

              <div className="flex gap-2">
                <button onClick={() => { setShowCreate(true); setShowPassword(false) }}
                  className="flex-1 py-2.5 text-xs rounded-lg text-white/40 hover:text-white/60 transition-colors"
                  style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
                  + 新建账号
                </button>
                <button onClick={handleLogin} disabled={!selectedId || isTransitioning}
                  className="flex-1 py-2.5 text-xs rounded-lg text-white/80 disabled:opacity-30 transition-all hover:shadow-lg hover:shadow-blue-500/10"
                  style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}>
                  {isTransitioning ? '进入中...' : '进入系统'}
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="text-white/30 text-xs mb-4 tracking-wider">新建学生账号</p>
              <div className="space-y-3">
                <input type="text" placeholder="姓名" value={newName} onChange={(e) => setNewName(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg text-sm text-white/80 placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }} />
                <select value={newGrade} onChange={(e) => setNewGrade(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg text-sm text-white/80 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
                  <option value="高一">高一</option>
                  <option value="高二">高二</option>
                  <option value="高三">高三</option>
                </select>
                <input type="text" placeholder="学校（选填）" value={newSchool} onChange={(e) => setNewSchool(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg text-sm text-white/80 placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-blue-500/30"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }} />
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => setShowCreate(false)}
                  className="flex-1 py-2.5 text-xs rounded-lg text-white/40 hover:text-white/60"
                  style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
                  取消
                </button>
                <button onClick={handleCreate} disabled={!newName.trim()}
                  className="flex-1 py-2.5 text-xs rounded-lg text-white/80 disabled:opacity-30"
                  style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}>
                  创建
                </button>
              </div>
            </>
          )}
        </div>

        <p className="text-center text-white/10 text-xs mt-6 tracking-wider">v1.1.0 · by G.Y</p>
      </div>
    </div>
  )
}
