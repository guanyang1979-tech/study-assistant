import { useState, useRef, useEffect } from 'react'
import { useAppStore } from '../stores'
import { streamChatWithAI } from '../services/aiService'
import { useChatAttachments } from '../hooks/useChatAttachments'
import type { WrongQuestion } from '../types'

let messageIdCounter = 0
function generateMessageId() {
  return `msg-${Date.now()}-${++messageIdCounter}`
}

export default function ChatPanel() {
  const {
    currentUser, config, chatPanelOpen, setChatPanelOpen, chatPanelWidth, setChatPanelWidth,
    chatMessages, addChatMessage, updateLastChatMessage, clearChatMessages, setChatMessages,
  } = useAppStore()

  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [wrongContext, setWrongContext] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const { attachments, addFromPicker, addFromClipboard, removeAttachment, clearAttachments } = useChatAttachments()
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const streamContentRef = useRef('')
  const isDragging = useRef(false)
  const startX = useRef(0)
  const startWidth = useRef(0)

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [chatMessages])

  useEffect(() => {
    if (!currentUser) return
    loadWrongContext()
    loadChatHistory()
  }, [currentUser])

  async function loadWrongContext() {
    if (!currentUser) return
    const wrongs: WrongQuestion[] = await window.electronAPI.getWrongQuestions(currentUser.id)
    if (wrongs.length > 0) {
      const summary = wrongs.slice(0, 5).map(w =>
        `- [${w.subject}] ${w.content?.substring(0, 60)}...（知识点：${w.knowledge_point || '未知'}）`
      ).join('\n')
      setWrongContext(`学生近期错题（供参考）：\n${summary}`)
    }
  }

  async function loadChatHistory() {
    if (!currentUser) return
    try {
      const history = await window.electronAPI.getChatHistory(currentUser.id)
      if (history && history.length > 0) {
        setChatMessages(history.map((m: any) => ({
          id: m.id?.toString() || generateMessageId(),
          role: m.role,
          content: m.content,
          timestamp: m.timestamp,
        })))
      }
    } catch {}
  }

  function persistChatHistory(msgs: { role: string; content: string; timestamp: number }[]) {
    if (!currentUser) return
    window.electronAPI.saveChatHistory({ userId: currentUser.id, messages: msgs })
  }

  async function handleSend() {
    if (!input.trim() || loading || !config) return

    const userMsg = {
      id: generateMessageId(),
      role: 'user' as const,
      content: input.trim(),
      timestamp: Date.now(),
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    }

    const assistantMsg = {
      id: generateMessageId(),
      role: 'assistant' as const,
      content: '',
      timestamp: Date.now(),
    }

    addChatMessage(userMsg)
    addChatMessage(assistantMsg)
    setInput('')
    clearAttachments()
    setLoading(true)

    const abortController = new AbortController()
    abortRef.current = abortController
    streamContentRef.current = ''

    try {
      await streamChatWithAI({
        messages: [...chatMessages, userMsg, assistantMsg],
        userInput: userMsg.content,
        ragContext: wrongContext || undefined,
        signal: abortController.signal,
        attachments: userMsg.attachments,
        onToken: (token) => {
          streamContentRef.current += token
          updateLastChatMessage(streamContentRef.current)
        },
      })
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        updateLastChatMessage(`错误: ${error.message}`)
      }
    } finally {
      setLoading(false)
      abortRef.current = null
      // Persist chat history
      const updatedMsgs = useAppStore.getState().chatMessages
      persistChatHistory(updatedMsgs)
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  function handleStop() {
    abortRef.current?.abort()
    setLoading(false)
    streamContentRef.current = ''
  }

  function handleMouseDown(e: React.MouseEvent) {
    isDragging.current = true
    startX.current = e.clientX
    startWidth.current = chatPanelWidth
    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
  }

  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!isDragging.current) return
      const delta = startX.current - e.clientX
      setChatPanelWidth(startWidth.current + delta)
    }

    function handleMouseUp() {
      isDragging.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [chatPanelWidth, setChatPanelWidth])

  if (!chatPanelOpen) return null

  const quickActions = [
    { label: '分析错题', prompt: '请帮我分析最近的错题，找出薄弱知识点' },
    { label: '解题技巧', prompt: '请讲解一些实用的解题技巧和方法' },
    { label: '学习计划', prompt: '请根据我的错题情况，建议一个学习计划' },
    { label: '练习题', prompt: '请根据我的薄弱知识点，出几道练习题' },
  ]

  return (
    <div
      className="flex flex-col h-full"
      style={{
        width: chatPanelWidth,
        minWidth: chatPanelWidth,
        background: 'linear-gradient(180deg, #111118 0%, #0e0e15 100%)',
        borderLeft: '1px solid rgba(255,255,255,0.06)',
      }}
    >
      {/* 拖拽条 + 标题 */}
      <div className="flex items-center h-12 px-3" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div
          onMouseDown={handleMouseDown}
          className="w-1 h-6 rounded-full mr-3 cursor-col-resize hover:bg-white/20 transition-colors"
          style={{ background: 'rgba(255,255,255,0.15)' }}
          title="拖拽调整宽度"
        />
        <div className="flex-1 flex items-center gap-2">
          <svg className="w-4 h-4" style={{ color: 'rgba(96,165,250,0.6)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
          </svg>
          <span className="text-xs font-medium" style={{ color: 'rgba(255,255,255,0.6)' }}>AI 助手</span>
        </div>
        <button onClick={() => { clearChatMessages(); if (currentUser) window.electronAPI.clearChatHistory(currentUser.id) }} className="p-1.5 rounded hover:bg-white/5 mr-1" style={{ color: 'rgba(255,255,255,0.3)' }} title="清空对话">
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
          </svg>
        </button>
        <button onClick={() => setChatPanelOpen(false)} className="p-1.5 rounded hover:bg-white/5" style={{ color: 'rgba(255,255,255,0.3)' }}>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* 消息区域 */}
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {chatMessages.length === 0 && (
          <div className="text-center py-8">
            <p className="text-xs mb-3" style={{ color: 'rgba(255,255,255,0.3)' }}>有什么问题，尽管问我</p>
            <div className="grid grid-cols-2 gap-2">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  onClick={() => setInput(action.prompt)}
                  className="p-2 text-left text-xs rounded-lg transition-colors"
                  style={{ color: 'rgba(255,255,255,0.5)', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-3">
          {chatMessages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className="max-w-[85%] rounded-xl px-3 py-2 text-sm leading-relaxed"
                style={msg.role === 'user'
                  ? { background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', color: 'rgba(255,255,255,0.85)' }
                  : { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.7)' }
                }
              >
                <div className="whitespace-pre-wrap text-xs">{msg.content}</div>
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="flex gap-1 mt-1.5 flex-wrap">
                    {msg.attachments.map(att => (
                      att.type === 'text' ? (
                        <div key={att.id} className="px-1.5 py-0.5 text-xs rounded opacity-70"
                          style={{ background: 'rgba(255,255,255,0.1)' }}>{att.name}</div>
                      ) : (
                        <img key={att.id} src={`data:${att.mimeType};base64,${att.data}`} alt={att.name}
                          className="max-w-[150px] max-h-[100px] rounded" />
                      )
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="rounded-xl px-3 py-2 text-xs"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.3)' }}>
                思考中...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* 输入区域 */}
      <div className="px-3 py-3" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        {/* 附件预览条 */}
        {attachments.length > 0 && (
          <div className="flex gap-1.5 mb-2 flex-wrap">
            {attachments.map(att => (
              <div key={att.id} className="relative group">
                {att.type === 'text' ? (
                  <div className="px-1.5 py-0.5 text-xs rounded flex items-center gap-1"
                    style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.5)' }}>
                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                    {att.name}
                  </div>
                ) : (
                  <img src={`data:${att.mimeType};base64,${att.data}`} alt={att.name}
                    className="w-12 h-12 object-cover rounded" />
                )}
                <button onClick={() => removeAttachment(att.id)}
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                  style={{ background: 'rgba(239,68,68,0.8)', fontSize: '8px' }}>x</button>
              </div>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <button onClick={addFromPicker}
            className="px-2 py-2 text-xs rounded-lg flex-shrink-0"
            style={{ color: 'rgba(255,255,255,0.4)', border: '1px solid rgba(255,255,255,0.08)' }}
            title="添加文件">
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
            </svg>
          </button>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={(e) => {
              if (e.clipboardData.files.length > 0) {
                e.preventDefault()
                addFromClipboard(e.clipboardData)
              }
            }}
            placeholder="输入问题... (Enter 发送)"
            rows={1}
            className="flex-1 px-3 py-2 rounded-lg text-xs resize-none text-white/80 placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}
          />
          {loading ? (
            <button onClick={handleStop} className="px-3 py-2 text-xs rounded-lg" style={{ background: 'rgba(239,68,68,0.3)', color: 'rgba(255,255,255,0.8)', border: '1px solid rgba(239,68,68,0.2)' }}>
              停止
            </button>
          ) : (
            <button onClick={handleSend} disabled={!input.trim() && attachments.length === 0} className="px-3 py-2 text-xs rounded-lg text-white/80 disabled:opacity-40" style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}>
              发送
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
