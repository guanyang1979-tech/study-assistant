import { useEffect, useState } from 'react'
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAppStore } from './stores'
import { initAIConfig } from './services/aiService'
import LoginPage from './pages/LoginPage'
import MainLayout from './layouts/MainLayout'
import DashboardPage from './pages/DashboardPage'
import ExamInputPage from './pages/ExamInputPage'
import QuestionBankPage from './pages/QuestionBankPage'
import DiagnosisPage from './pages/DiagnosisPage'
import PracticePage from './pages/PracticePage'
import SmartPaperPage from './pages/SmartPaperPage'
import WrongBookPage from './pages/WrongBookPage'
import AIAssistantPage from './pages/AIAssistantPage'
import StudyPlanPage from './pages/StudyPlanPage'
import SettingsPage from './pages/SettingsPage'
import DataDashboardPage from './pages/DataDashboardPage'

export default function App() {
  const { currentUser, setCurrentUser, setConfig, toggleSidebar, setChatPanelOpen, chatPanelOpen } = useAppStore()
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function init() {
      try {
        const [user, config] = await Promise.all([
          window.electronAPI.getCurrentUser(),
          window.electronAPI.getConfig(),
        ])
        if (user) setCurrentUser(user)
        if (config) {
          setConfig(config)
          initAIConfig(config)
        }
      } catch (e) {
        console.error('Init failed:', e)
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  // 菜单事件监听
  useEffect(() => {
    const cleanups = [
      window.electronAPI.onMenuOpenSettings(() => {
        // 通过 hash 导航到设置页
        window.location.hash = '#/settings'
      }),
      window.electronAPI.onMenuOpenUserManagement(() => {
        useAppStore.getState().setShowUserManagementModal(true)
      }),
      window.electronAPI.onMenuSwitchUser(() => {
        useAppStore.getState().setShowUserEditModal(true)
      }),
      window.electronAPI.onMenuToggleSidebar(() => {
        toggleSidebar()
      }),
      window.electronAPI.onMenuToggleChat(() => {
        setChatPanelOpen(!chatPanelOpen)
      }),
      window.electronAPI.onMenuShowAbout(() => {
        window.electronAPI.getAppVersion().then((v: string) => {
          alert(`云梯高中学习辅助系统\n版本: ${v}`)
        })
      }),
    ]
    return () => cleanups.forEach(c => c())
  }, [toggleSidebar, setChatPanelOpen, chatPanelOpen])

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-gray-400 text-sm">加载中...</div>
      </div>
    )
  }

  return (
    <HashRouter>
      <Routes>
        <Route path="/login" element={currentUser ? <Navigate to="/" /> : <LoginPage />} />
        <Route path="/" element={currentUser ? <MainLayout /> : <Navigate to="/login" />}>
          <Route index element={<DashboardPage />} />
          <Route path="exam-input" element={<ExamInputPage />} />
          <Route path="question-bank" element={<QuestionBankPage />} />
          <Route path="diagnosis" element={<DiagnosisPage />} />
          <Route path="practice" element={<PracticePage />} />
          <Route path="smart-paper" element={<SmartPaperPage />} />
          <Route path="wrong-book" element={<WrongBookPage />} />
          <Route path="ai-assistant" element={<AIAssistantPage />} />
          <Route path="study-plan" element={<StudyPlanPage />} />
          <Route path="data-dashboard" element={<DataDashboardPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Route>
      </Routes>
    </HashRouter>
  )
}
