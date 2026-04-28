import { useState, useEffect } from 'react'
import { useAppStore } from '../stores'
import Select from './Select'
import { getThemeStyles } from '../styles/theme'

export default function UserEditModal() {
  const { currentUser, setCurrentUser, showUserEditModal, setShowUserEditModal, theme } = useAppStore()
  const { cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')

  const [name, setName] = useState('')
  const [grade, setGrade] = useState('高一')
  const [school, setSchool] = useState('')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')

  // 密码修改状态
  const [showPasswordSection, setShowPasswordSection] = useState(false)
  const [verifyPassword, setVerifyPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  useEffect(() => {
    if (currentUser && showUserEditModal) {
      setName(currentUser.name)
      setGrade(currentUser.grade)
      setSchool(currentUser.school || '')
      setMessage('')
      setShowPasswordSection(false)
      setVerifyPassword('')
      setNewPassword('')
      setConfirmPassword('')
    }
  }, [currentUser, showUserEditModal])

  if (!showUserEditModal || !currentUser) return null

  async function handleSave() {
    if (!name.trim()) return
    setSaving(true)
    setMessage('')

    try {
      const result = await window.electronAPI.updateUser(currentUser.id, {
        name: name.trim(),
        grade,
        school: school.trim(),
      })

      if (result.success) {
        setCurrentUser({ ...currentUser, name: name.trim(), grade, school: school.trim() })
        setMessage('保存成功')
        setTimeout(() => setShowUserEditModal(false), 1000)
      } else {
        setMessage(result.error || '保存失败')
      }
    } catch {
      setMessage('保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function handleChangePassword() {
    // 验证旧密码
    if (currentUser.password) {
      if (!verifyPassword) {
        setMessage('请输入当前密码')
        return
      }
      const verifyResult = await window.electronAPI.verifyUserPassword(currentUser.id, verifyPassword)
      if (!verifyResult.success) {
        setMessage(verifyResult.error || '密码验证失败')
        return
      }
    }

    if (!newPassword) {
      setMessage('请输入新密码')
      return
    }

    if (newPassword !== confirmPassword) {
      setMessage('两次输入的密码不一致')
      return
    }

    setSaving(true)
    try {
      const result = await window.electronAPI.updateUserPassword(currentUser.id, newPassword)
      if (result.success) {
        setMessage('密码修改成功')
        setVerifyPassword('')
        setNewPassword('')
        setConfirmPassword('')
        setTimeout(() => {
          setShowPasswordSection(false)
          setMessage('')
        }, 1500)
      } else {
        setMessage(result.error || '密码修改失败')
      }
    } catch {
      setMessage('密码修改失败')
    } finally {
      setSaving(false)
    }
  }

  function handleLogout() {
    setShowUserEditModal(false)
    setCurrentUser(null)
    window.location.hash = '#/login'
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div
        className="w-full max-w-sm rounded-xl p-5 max-h-[80vh] overflow-y-auto"
        style={{
          background: theme === 'dark'
            ? 'linear-gradient(145deg, #1a1a24 0%, #14141c 100%)'
            : 'linear-gradient(145deg, #ffffff 0%, #f8f8fa 100%)',
          border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}`,
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium" style={{ color: textColor }}>
            {showPasswordSection ? '修改密码' : '编辑个人信息'}
          </h3>
          <button onClick={() => setShowUserEditModal(false)} className="p-1 rounded hover:bg-black/5" style={{ color: textColorMuted }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {!showPasswordSection ? (
          <>
            <div className="space-y-3">
              <div>
                <label className="block text-xs mb-1" style={{ color: textColorMuted }}>姓名</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: textColorMuted }}>年级</label>
                <Select
                  isDark={theme === 'dark'}
                  value={grade}
                  onChange={setGrade}
                  options={[
                    { label: '高一', value: '高一' },
                    { label: '高二', value: '高二' },
                    { label: '高三', value: '高三' },
                  ]}
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: textColorMuted }}>学校</label>
                <input
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  placeholder="选填"
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                  style={inputStyle}
                />
              </div>
              <button
                onClick={() => setShowPasswordSection(true)}
                className="w-full py-2 text-xs rounded-lg text-left flex items-center gap-2"
                style={{ color: textColorSecondary, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }}
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                </svg>
                {currentUser.password ? '修改密码' : '设置密码'}
              </button>
            </div>

            {message && (
              <div className="mt-3 text-xs text-center" style={{ color: message.includes('成功') ? 'rgba(74,222,128,0.8)' : 'rgba(239,68,68,0.8)' }}>
                {message}
              </div>
            )}

            <div className="flex gap-2 mt-4">
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-xs rounded-lg"
                style={{ color: 'rgba(239,68,68,0.8)', border: '1px solid rgba(239,68,68,0.2)' }}
              >
                退出登录
              </button>
              <div className="flex-1" />
              <button
                onClick={() => setShowUserEditModal(false)}
                className="px-4 py-2 text-xs rounded-lg"
                style={{ color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}` }}
              >
                取消
              </button>
              <button
                onClick={handleSave}
                disabled={saving || !name.trim()}
                className="px-4 py-2 text-xs rounded-lg text-white/80 disabled:opacity-50"
                style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-3">
              {currentUser.password && (
                <div>
                  <label className="block text-xs mb-1" style={{ color: textColorMuted }}>当前密码</label>
                  <input
                    type="password"
                    value={verifyPassword}
                    onChange={(e) => setVerifyPassword(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                    style={inputStyle}
                  />
                </div>
              )}
              <div>
                <label className="block text-xs mb-1" style={{ color: textColorMuted }}>{currentUser.password ? '新密码' : '设置密码'}</label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="留空则取消密码"
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                  style={inputStyle}
                />
              </div>
              <div>
                <label className="block text-xs mb-1" style={{ color: textColorMuted }}>确认密码</label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                  style={inputStyle}
                />
              </div>
            </div>

            {message && (
              <div className="mt-3 text-xs text-center" style={{ color: message.includes('成功') ? 'rgba(74,222,128,0.8)' : 'rgba(239,68,68,0.8)' }}>
                {message}
              </div>
            )}

            <div className="flex gap-2 mt-4">
              <button
                onClick={() => { setShowPasswordSection(false); setMessage('') }}
                className="flex-1 py-2 text-xs rounded-lg"
                style={{ color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}` }}
              >
                返回
              </button>
              <button
                onClick={handleChangePassword}
                disabled={saving}
                className="flex-1 py-2 text-xs rounded-lg text-white/80 disabled:opacity-50"
                style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
