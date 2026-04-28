import { useState, useEffect } from 'react'
import { useAppStore } from '../stores'
import Select from './Select'
import { getThemeStyles } from '../styles/theme'
import type { User } from '../types'

type ViewMode = 'list' | 'create' | 'edit' | 'password'

export default function UserManagementModal() {
  const { theme, showUserManagementModal, setShowUserManagementModal } = useAppStore()
  const { cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted } = getThemeStyles(theme === 'dark')

  const [users, setUsers] = useState<User[]>([])
  const [viewMode, setViewMode] = useState<ViewMode>('list')
  const [selectedUser, setSelectedUser] = useState<User | null>(null)

  // 表单状态
  const [name, setName] = useState('')
  const [grade, setGrade] = useState('高一')
  const [school, setSchool] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [verifyPassword, setVerifyPassword] = useState('')

  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (showUserManagementModal) {
      loadUsers()
      setViewMode('list')
      setSelectedUser(null)
      setMessage('')
    }
  }, [showUserManagementModal])

  async function loadUsers() {
    const data = await window.electronAPI.getUsers()
    setUsers(data)
  }

  function handleCreate() {
    setViewMode('create')
    setName('')
    setGrade('高一')
    setSchool('')
    setPassword('')
    setMessage('')
  }

  function handleEdit(user: User) {
    setSelectedUser(user)
    setViewMode('edit')
    setName(user.name)
    setGrade(user.grade)
    setSchool(user.school || '')
    setMessage('')
  }

  function handleChangePassword(user: User) {
    setSelectedUser(user)
    setViewMode('password')
    setVerifyPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setMessage('')
  }

  async function handleSaveCreate() {
    if (!name.trim()) return
    setSaving(true)
    setMessage('')

    try {
      const result = await window.electronAPI.createUser({
        name: name.trim(),
        grade,
        school: school.trim(),
        password: password.trim(),
      })

      if (result.success) {
        setMessage('创建成功')
        await loadUsers()
        setTimeout(() => setViewMode('list'), 1000)
      } else {
        setMessage(result.error || '创建失败')
      }
    } catch {
      setMessage('创建失败')
    } finally {
      setSaving(false)
    }
  }

  async function handleSaveEdit() {
    if (!selectedUser || !name.trim()) return
    setSaving(true)
    setMessage('')

    try {
      const result = await window.electronAPI.updateUser(selectedUser.id, {
        name: name.trim(),
        grade,
        school: school.trim(),
      })

      if (result.success) {
        setMessage('保存成功')
        await loadUsers()
        setTimeout(() => setViewMode('list'), 1000)
      } else {
        setMessage(result.error || '保存失败')
      }
    } catch {
      setMessage('保存失败')
    } finally {
      setSaving(false)
    }
  }

  async function handleSavePassword() {
    if (!selectedUser) return

    // 验证旧密码
    if (selectedUser.password) {
      if (!verifyPassword) {
        setMessage('请输入当前密码')
        return
      }
      const verifyResult = await window.electronAPI.verifyUserPassword(selectedUser.id, verifyPassword)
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
      const result = await window.electronAPI.updateUserPassword(selectedUser.id, newPassword)
      if (result.success) {
        setMessage('密码修改成功')
        await loadUsers()
        setTimeout(() => setViewMode('list'), 1000)
      } else {
        setMessage(result.error || '密码修改失败')
      }
    } catch {
      setMessage('密码修改失败')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(user: User) {
    if (!confirm(`确定要删除用户"${user.name}"吗？此操作不可恢复。`)) return

    try {
      await window.electronAPI.deleteUser(user.id)
      await loadUsers()
    } catch {
      setMessage('删除失败')
    }
  }

  if (!showUserManagementModal) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.6)' }}>
      <div
        className="w-full max-w-lg rounded-xl p-5 max-h-[80vh] overflow-y-auto"
        style={{
          background: theme === 'dark'
            ? 'linear-gradient(145deg, #1a1a24 0%, #14141c 100%)'
            : 'linear-gradient(145deg, #ffffff 0%, #f8f8fa 100%)',
          border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}`,
        }}
      >
        {/* 头部 */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium" style={{ color: textColor }}>
            {viewMode === 'list' && '用户管理'}
            {viewMode === 'create' && '新建用户'}
            {viewMode === 'edit' && '编辑用户'}
            {viewMode === 'password' && '修改密码'}
          </h3>
          <button onClick={() => setShowUserManagementModal(false)} className="p-1 rounded hover:bg-black/5" style={{ color: textColorMuted }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* 列表视图 */}
        {viewMode === 'list' && (
          <>
            <div className="space-y-2 mb-4 max-h-60 overflow-y-auto">
              {users.length === 0 ? (
                <div className="text-center py-6 text-sm" style={{ color: textColorMuted }}>暂无用户</div>
              ) : users.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center gap-3 p-3 rounded-lg"
                  style={{ border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }}
                >
                  <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium"
                    style={{ background: 'linear-gradient(145deg, #1e3a5f 0%, #152238 100%)', color: 'rgba(147,197,253,0.8)' }}>
                    {user.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm" style={{ color: textColor }}>{user.name}</div>
                    <div className="text-xs" style={{ color: textColorMuted }}>{user.grade}{user.school ? ` · ${user.school}` : ''}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    {user.password && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'rgba(74,222,128,0.15)', color: 'rgba(74,222,128,0.8)' }}>已设密码</span>
                    )}
                    <button onClick={() => handleEdit(user)} className="p-1.5 rounded hover:bg-black/5" style={{ color: textColorMuted }} title="编辑">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                      </svg>
                    </button>
                    <button onClick={() => handleChangePassword(user)} className="p-1.5 rounded hover:bg-black/5" style={{ color: textColorMuted }} title="修改密码">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                      </svg>
                    </button>
                    <button onClick={() => handleDelete(user)} className="p-1.5 rounded hover:bg-black/5" style={{ color: 'rgba(239,68,68,0.6)' }} title="删除">
                      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            <button
              onClick={handleCreate}
              className="w-full py-2.5 text-sm rounded-lg text-white/80"
              style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
            >
              + 新建用户
            </button>
          </>
        )}

        {/* 创建/编辑视图 */}
        {(viewMode === 'create' || viewMode === 'edit') && (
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
                value={grade}
                onChange={setGrade}
                options={[
                  { label: '高一', value: '高一' },
                  { label: '高二', value: '高二' },
                  { label: '高三', value: '高三' },
                ]}
                style={inputStyle}
                isDark={theme === 'dark'}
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
            {viewMode === 'create' && (
              <div>
                <label className="block text-xs mb-1" style={{ color: textColorMuted }}>登录密码（选填）</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="留空则无需密码登录"
                  className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
                  style={inputStyle}
                />
              </div>
            )}

            {message && (
              <div className="text-xs text-center" style={{ color: message.includes('成功') ? 'rgba(74,222,128,0.8)' : 'rgba(239,68,68,0.8)' }}>
                {message}
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={() => setViewMode('list')} className="flex-1 py-2 text-xs rounded-lg" style={{ color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}` }}>
                取消
              </button>
              <button
                onClick={viewMode === 'create' ? handleSaveCreate : handleSaveEdit}
                disabled={saving || !name.trim()}
                className="flex-1 py-2 text-xs rounded-lg text-white/80 disabled:opacity-50"
                style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        )}

        {/* 密码修改视图 */}
        {viewMode === 'password' && selectedUser && (
          <div className="space-y-3">
            <div className="text-xs mb-2" style={{ color: textColorMuted }}>
              修改用户 <span style={{ color: textColor }}>{selectedUser.name}</span> 的密码
            </div>

            {selectedUser.password && (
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
              <label className="block text-xs mb-1" style={{ color: textColorMuted }}>{selectedUser.password ? '新密码' : '设置密码'}</label>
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

            {message && (
              <div className="text-xs text-center" style={{ color: message.includes('成功') ? 'rgba(74,222,128,0.8)' : 'rgba(239,68,68,0.8)' }}>
                {message}
              </div>
            )}

            <div className="flex gap-2">
              <button onClick={() => setViewMode('list')} className="flex-1 py-2 text-xs rounded-lg" style={{ color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)'}` }}>
                取消
              </button>
              <button
                onClick={handleSavePassword}
                disabled={saving}
                className="flex-1 py-2 text-xs rounded-lg text-white/80 disabled:opacity-50"
                style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
              >
                {saving ? '保存中...' : '保存'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
