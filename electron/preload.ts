import { contextBridge, ipcRenderer } from 'electron'

const electronAPI = {
  // ---- 用户 ----
  getUsers: () => ipcRenderer.invoke('get-users'),
  createUser: (user: { name: string; grade: string; school?: string; password?: string }) => ipcRenderer.invoke('create-user', user),
  updateUser: (userId: number, data: { name: string; grade: string; school?: string }) => ipcRenderer.invoke('update-user', userId, data),
  updateUserPassword: (userId: number, newPassword: string) => ipcRenderer.invoke('update-user-password', userId, newPassword),
  verifyUserPassword: (userId: number, password: string) => ipcRenderer.invoke('verify-user-password', userId, password),
  deleteUser: (userId: number) => ipcRenderer.invoke('delete-user', userId),
  getCurrentUser: () => ipcRenderer.invoke('get-current-user'),
  setCurrentUser: (userId: number) => ipcRenderer.invoke('set-current-user', userId),

  // ---- 配置 ----
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config: any) => ipcRenderer.invoke('save-config', config),
  selectDirectory: () => ipcRenderer.invoke('select-directory'),
  selectImages: () => ipcRenderer.invoke('select-images'),
  selectPdf: () => ipcRenderer.invoke('select-pdf'),
  selectTextFiles: () => ipcRenderer.invoke('select-text-files'),

  // ---- 试卷 ----
  getExams: (userId: number) => ipcRenderer.invoke('get-exams', userId),
  createExam: (exam: any) => ipcRenderer.invoke('create-exam', exam),

  // ---- 题目 ----
  getQuestions: (params: { userId: number; subject?: string }) => ipcRenderer.invoke('get-questions', params),
  searchQuestions: (params: { userId: number; keyword?: string; subject?: string; knowledgePoint?: string; type?: string }) => ipcRenderer.invoke('search-questions', params),
  createQuestion: (question: any) => ipcRenderer.invoke('create-question', question),
  createQuestionsBatch: (questions: any[]) => ipcRenderer.invoke('create-questions-batch', questions),
  createAnswer: (answer: any) => ipcRenderer.invoke('create-answer', answer),

  // ---- 错题 ----
  getWrongQuestions: (userId: number) => ipcRenderer.invoke('get-wrong-questions', userId),
  addWrongQuestion: (data: { userId: number; questionId: number; examId?: number }) => ipcRenderer.invoke('add-wrong-question', data),
  masterWrongQuestion: (id: number) => ipcRenderer.invoke('master-wrong-question', id),

  // ---- 知识点掌握度 ----
  getKnowledgeMastery: (params: { userId: number; subject?: string }) => ipcRenderer.invoke('get-knowledge-mastery', params),
  updateKnowledgeMastery: (data: { userId: number; subject: string; knowledgePoint: string; chapter: string; weight: number; correct: boolean }) => ipcRenderer.invoke('update-knowledge-mastery', data),

  // ---- AI ----
  testConnection: (config: any) => ipcRenderer.invoke('test-connection', config),
  aiChat: (params: any) => ipcRenderer.invoke('ai-chat', params),
  webSearch: (query: string) => ipcRenderer.invoke('web-search', query),
  onAiStreamToken: (callback: (data: { requestId: string; token: string }) => void) => {
    ipcRenderer.on('ai-stream-token', (_, data) => callback(data))
    return () => { ipcRenderer.removeAllListeners('ai-stream-token') }
  },
  onAiStreamDone: (callback: (data: { requestId: string }) => void) => {
    ipcRenderer.on('ai-stream-done', (_, data) => callback(data))
    return () => { ipcRenderer.removeAllListeners('ai-stream-done') }
  },
  onAiStreamError: (callback: (data: { requestId: string; error: string }) => void) => {
    ipcRenderer.on('ai-stream-error', (_, data) => callback(data))
    return () => { ipcRenderer.removeAllListeners('ai-stream-error') }
  },

  // ---- 学习计划 ----
  getStudyPlans: (userId: number) => ipcRenderer.invoke('get-study-plans', userId),
  createStudyPlan: (plan: any) => ipcRenderer.invoke('create-study-plan', plan),
  updateStudyPlan: (params: { id: number; tasks?: string; status?: string }) => ipcRenderer.invoke('update-study-plan', params),
  deleteStudyPlan: (id: number) => ipcRenderer.invoke('delete-study-plan', id),

  // ---- 看板数据 ----
  getDashboardStats: (userId: number) => ipcRenderer.invoke('get-dashboard-stats', userId),
  getScoreTrend: (userId: number) => ipcRenderer.invoke('get-score-trend', userId),
  getRadarData: (params: { userId: number; subject?: string }) => ipcRenderer.invoke('get-radar-data', params),
  getWrongDistribution: (userId: number) => ipcRenderer.invoke('get-wrong-distribution', userId),
  getKpWrongDistribution: (params: { userId: number; subject?: string }) => ipcRenderer.invoke('get-kp-wrong-distribution', params),

  // ---- 文件读取 ----
  readImageBase64: (imagePath: string) => ipcRenderer.invoke('read-image-base64', imagePath),
  readTextFile: (filePath: string) => ipcRenderer.invoke('read-text-file', filePath),

  // ---- 系统 ----
  openExternal: (url: string) => ipcRenderer.invoke('open-external', url),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),

  // ---- 聊天历史 ----
  getChatHistory: (userId: number) => ipcRenderer.invoke('get-chat-history', userId),
  saveChatHistory: (params: { userId: number; messages: { role: string; content: string; timestamp: number }[] }) => ipcRenderer.invoke('save-chat-history', params),
  clearChatHistory: (userId: number) => ipcRenderer.invoke('clear-chat-history', userId),

  // ---- 菜单事件 ----
  onMenuOpenSettings: (callback: () => void) => {
    ipcRenderer.on('menu-open-settings', () => callback())
    return () => { ipcRenderer.removeAllListeners('menu-open-settings') }
  },
  onMenuOpenUserManagement: (callback: () => void) => {
    ipcRenderer.on('menu-open-user-management', () => callback())
    return () => { ipcRenderer.removeAllListeners('menu-open-user-management') }
  },
  onMenuSwitchUser: (callback: () => void) => {
    ipcRenderer.on('menu-switch-user', () => callback())
    return () => { ipcRenderer.removeAllListeners('menu-switch-user') }
  },
  onMenuToggleSidebar: (callback: () => void) => {
    ipcRenderer.on('menu-toggle-sidebar', () => callback())
    return () => { ipcRenderer.removeAllListeners('menu-toggle-sidebar') }
  },
  onMenuToggleChat: (callback: () => void) => {
    ipcRenderer.on('menu-toggle-chat', () => callback())
    return () => { ipcRenderer.removeAllListeners('menu-toggle-chat') }
  },
  onMenuShowHelp: (callback: () => void) => {
    ipcRenderer.on('menu-show-help', () => callback())
    return () => { ipcRenderer.removeAllListeners('menu-show-help') }
  },
  onMenuShowAbout: (callback: () => void) => {
    ipcRenderer.on('menu-show-about', () => callback())
    return () => { ipcRenderer.removeAllListeners('menu-show-about') }
  }
}

contextBridge.exposeInMainWorld('electronAPI', electronAPI)

declare global {
  interface Window {
    electronAPI: typeof electronAPI
  }
}
