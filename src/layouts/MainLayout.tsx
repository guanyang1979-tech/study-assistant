import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAppStore } from '../stores'
import ChatPanel from '../components/ChatPanel'
import UserEditModal from '../components/UserEditModal'
import UserManagementModal from '../components/UserManagementModal'

const navItems = [
  { path: '/', label: '首页', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6' },
  { path: '/exam-input', label: '试卷录入', icon: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z' },
  { path: '/question-bank', label: '题库', icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253' },
  { path: '/diagnosis', label: '学情诊断', icon: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z' },
  { path: '/practice', label: '练习生成', icon: 'M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z' },
  { path: '/smart-paper', label: '智能组卷', icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01' },
  { path: '/wrong-book', label: '错题本', icon: 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z' },
  { path: '/study-plan', label: '学习计划', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
  { path: '/data-dashboard', label: '数据看板', icon: 'M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z' },
  { path: '/settings', label: '设置', icon: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.066 2.573c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.573 1.066c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.066-2.573c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z' },
]

export default function MainLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const {
    currentUser, sidebarCollapsed, toggleSidebar,
    chatPanelOpen, setChatPanelOpen, setShowUserEditModal, theme,
  } = useAppStore()

  const isDark = theme === 'dark'

  const bgColor = isDark ? '#0c0c12' : '#f5f5f7'
  const sidebarBg = isDark
    ? 'linear-gradient(180deg, #111118 0%, #0e0e15 100%)'
    : 'linear-gradient(180deg, #ffffff 0%, #f8f8fa 100%)'
  const borderColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'
  const textColor = isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)'
  const textColorFaint = isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.3)'
  const activeBg = isDark
    ? 'linear-gradient(90deg, rgba(59,130,246,0.15) 0%, rgba(59,130,246,0.05) 100%)'
    : 'linear-gradient(90deg, rgba(59,130,246,0.1) 0%, rgba(59,130,246,0.05) 100%)'
  const activeBorder = isDark ? 'rgba(59,130,246,0.5)' : 'rgba(59,130,246,0.6)'
  const hoverBg = isDark ? 'white/[0.03]' : 'black/[0.03]'

  return (
    <div className="h-screen flex" style={{ background: bgColor }}>
      {/* 侧边栏 */}
      <aside className={`${sidebarCollapsed ? 'w-14' : 'w-52'} flex flex-col transition-all duration-200`}
        style={{ background: sidebarBg, borderRight: `1px solid ${borderColor}` }}>
        {/* 顶部 */}
        <div className="h-12 flex items-center justify-between px-3" style={{ borderBottom: `1px solid ${borderColor}` }}>
          {!sidebarCollapsed && (
            <span className="text-xs font-medium tracking-wider" style={{ color: textColor }}>学习辅助</span>
          )}
          <button onClick={toggleSidebar} className="p-1.5 rounded hover:bg-black/5" style={{ color: textColorFaint }}>
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sidebarCollapsed ? 'M9 5l7 7-7 7' : 'M15 19l-7-7 7-7'} />
            </svg>
          </button>
        </div>

        {/* 导航 */}
        <nav className="flex-1 py-2 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={`w-full flex items-center gap-3 px-3 py-2 text-xs transition-all ${
                  isActive ? 'text-white/80' : ''
                }`}
                style={{
                  color: isActive ? (isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.8)') : textColorFaint,
                  background: isActive ? activeBg : 'transparent',
                  borderRight: isActive ? `2px solid ${activeBorder}` : 'none',
                }}
                title={item.label}
              >
                <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d={item.icon} />
                </svg>
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </button>
            )
          })}
        </nav>

        {/* AI 助手按钮 */}
        <div className="px-3 py-2" style={{ borderTop: `1px solid ${borderColor}` }}>
          <button
            onClick={() => setChatPanelOpen(!chatPanelOpen)}
            className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-all ${chatPanelOpen ? 'text-white/80' : ''}`}
            style={{
              color: chatPanelOpen ? (isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.8)') : textColorFaint,
              background: chatPanelOpen ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${chatPanelOpen ? 'rgba(59,130,246,0.3)' : borderColor}`,
            }}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            {!sidebarCollapsed && <span>AI 助手</span>}
          </button>
        </div>

        {/* 用户信息 */}
        <div className="p-3" style={{ borderTop: `1px solid ${borderColor}` }}>
          {!sidebarCollapsed ? (
            <div className="flex items-center justify-between">
              <button
                onClick={() => setShowUserEditModal(true)}
                className="flex items-center gap-2 min-w-0 flex-1 p-1.5 rounded-lg hover:bg-black/5 transition-colors"
              >
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0"
                  style={{ background: 'linear-gradient(145deg, #1e3a5f 0%, #152238 100%)', color: 'rgba(147,197,253,0.8)' }}>
                  {currentUser?.name?.charAt(0)}
                </div>
                <div className="min-w-0 text-left">
                  <div className="text-xs truncate" style={{ color: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)' }}>{currentUser?.name}</div>
                  <div className="text-[10px]" style={{ color: textColorFaint }}>{currentUser?.grade}</div>
                </div>
              </button>
            </div>
          ) : (
            <button onClick={() => setShowUserEditModal(true)} className="w-full flex justify-center p-1.5 rounded hover:bg-black/5" title="编辑信息">
              <div className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium"
                style={{ background: 'linear-gradient(145deg, #1e3a5f 0%, #152238 100%)', color: 'rgba(147,197,253,0.8)' }}>
                {currentUser?.name?.charAt(0)}
              </div>
            </button>
          )}
        </div>
      </aside>

      {/* 主内容区 + AI对话框 */}
      <div className="flex-1 flex overflow-hidden">
        <main className="flex-1 overflow-auto" style={{ background: bgColor }}>
          <Outlet />
        </main>
        <ChatPanel />
      </div>

      {/* 用户编辑弹窗 */}
      <UserEditModal />

      {/* 用户管理弹窗 */}
      <UserManagementModal />
    </div>
  )
}
