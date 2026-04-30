import { create } from 'zustand'
import type { User, Config } from '../types'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  attachments?: { id: string; name: string; type: 'image' | 'pdf_page' | 'text'; data: string; mimeType: string }[]
}

interface AppStore {
  currentUser: User | null
  setCurrentUser: (user: User | null) => void
  config: Config | null
  setConfig: (config: Config) => void
  sidebarCollapsed: boolean
  toggleSidebar: () => void
  showUserEditModal: boolean
  setShowUserEditModal: (show: boolean) => void
  showUserManagementModal: boolean
  setShowUserManagementModal: (show: boolean) => void
  // Theme
  theme: 'dark' | 'light'
  setTheme: (theme: 'dark' | 'light') => void
  // AI Chat Panel
  chatPanelOpen: boolean
  setChatPanelOpen: (open: boolean) => void
  chatPanelWidth: number
  setChatPanelWidth: (width: number) => void
  chatMessages: Message[]
  addChatMessage: (msg: Message) => void
  updateLastChatMessage: (content: string) => void
  clearChatMessages: () => void
  setChatMessages: (msgs: Message[]) => void
}

export const useAppStore = create<AppStore>((set) => ({
  currentUser: null,
  setCurrentUser: (user) => set({ currentUser: user }),
  config: null,
  setConfig: (config) => set({ config }),
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  showUserEditModal: false,
  setShowUserEditModal: (show) => set({ showUserEditModal: show }),
  showUserManagementModal: false,
  setShowUserManagementModal: (show) => set({ showUserManagementModal: show }),
  // Theme
  theme: 'dark',
  setTheme: (theme) => set({ theme }),
  // AI Chat Panel
  chatPanelOpen: false,
  setChatPanelOpen: (open) => set({ chatPanelOpen: open }),
  chatPanelWidth: 400,
  setChatPanelWidth: (width) => set({ chatPanelWidth: Math.max(320, Math.min(600, width)) }),
  chatMessages: [],
  addChatMessage: (msg) => set((state) => ({ chatMessages: [...state.chatMessages, msg] })),
  updateLastChatMessage: (content) => set((state) => {
    const msgs = [...state.chatMessages]
    const last = msgs[msgs.length - 1]
    if (last && last.role === 'assistant') {
      msgs[msgs.length - 1] = { ...last, content }
    }
    return { chatMessages: msgs }
  }),
  clearChatMessages: () => set({ chatMessages: [] }),
  setChatMessages: (msgs) => set({ chatMessages: msgs }),
}))
