import { useState, useRef, useEffect } from 'react'
import { useAppStore } from '../stores'
import { streamChatWithAI } from '../services/aiService'
import { getThemeStyles } from '../styles/theme'
import { useChatAttachments } from '../hooks/useChatAttachments'
import type { Message, WrongQuestion } from '../types'

let messageIdCounter = 0
function generateMessageId() {
  return `msg-${Date.now()}-${++messageIdCounter}`
}

interface WebSearchResult {
  title: string
  snippet: string
  url: string
}

export default function AIAssistantPage() {
  const { currentUser, config, theme } = useAppStore()
  const { bgColor, cardStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const abortRef = useRef<AbortController | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const [wrongContext, setWrongContext] = useState('')
  const [webSearchEnabled, setWebSearchEnabled] = useState(false)
  const [searching, setSearching] = useState(false)
  const { attachments, addFromPicker, addFromClipboard, removeAttachment, clearAttachments } = useChatAttachments()

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  useEffect(() => {
    if (!currentUser) return
    loadWrongContext()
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

  async function searchWeb(query: string): Promise<WebSearchResult[]> {
    try {
      const result = await window.electronAPI.webSearch(query)
      if (result.success) return result.results
      return []
    } catch {
      return []
    }
  }

  async function handleSend() {
    if (!input.trim() || loading || !config) return

    const userMsg: Message = {
      id: generateMessageId(),
      role: 'user',
      content: input.trim(),
      timestamp: Date.now(),
      attachments: attachments.length > 0 ? [...attachments] : undefined,
    }

    const assistantMsg: Message = {
      id: generateMessageId(),
      role: 'assistant',
      content: '',
      timestamp: Date.now(),
    }

    setMessages(prev => [...prev, userMsg, assistantMsg])
    setInput('')
    clearAttachments()
    setLoading(true)

    const abortController = new AbortController()
    abortRef.current = abortController

    try {
      let searchContext = ''
      if (webSearchEnabled) {
        setSearching(true)
        const results = await searchWeb(userMsg.content)
        setSearching(false)

        if (results.length > 0) {
          searchContext = '\n\n以下是从网上搜索到的相关资料，仅供参考：\n' +
            results.map((r, i) => `[${i + 1}] ${r.title}\n${r.snippet}\n${r.url ? `来源: ${r.url}` : ''}`).join('\n\n')
        }
      }

      const fullContext = [wrongContext ? `\n${wrongContext}` : '', searchContext].filter(Boolean).join('\n')

      await streamChatWithAI({
        messages: [...messages, userMsg, assistantMsg],
        userInput: userMsg.content,
        ragContext: fullContext || undefined,
        signal: abortController.signal,
        attachments: userMsg.attachments,
        onToken: (token) => {
          setMessages(prev => {
            const updated = [...prev]
            const last = updated[updated.length - 1]
            if (last.role === 'assistant') {
              updated[updated.length - 1] = { ...last, content: last.content + token }
            }
            return updated
          })
        },
      })
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        setMessages(prev => {
          const updated = [...prev]
          const last = updated[updated.length - 1]
          if (last.role === 'assistant') {
            updated[updated.length - 1] = { ...last, content: `错误: ${error.message}` }
          }
          return updated
        })
      }
    } finally {
      setLoading(false)
      setSearching(false)
      abortRef.current = null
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
    setSearching(false)
  }

  const quickActions = [
    { label: '帮我分析错题', prompt: '请帮我分析最近的错题，找出薄弱知识点' },
    { label: '讲解解题技巧', prompt: '请讲解一些实用的解题技巧和方法' },
    { label: '制定学习计划', prompt: '请根据我的错题情况，建议一个学习计划' },
    { label: '出几道练习题', prompt: '请根据我的薄弱知识点，出几道练习题' },
  ]

  return (
    <div className="h-full flex flex-col">
      {/* 头部 */}
      <div className="px-6 py-4" style={{ borderBottom: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }}>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-extralight tracking-wide" style={{ color: textColor }}>AI 助手</h1>
            <p className="text-xs mt-0.5" style={{ color: textColorMuted }}>基于学习数据的智能问答与辅导</p>
          </div>
          <button
            onClick={() => setWebSearchEnabled(!webSearchEnabled)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs transition-all"
            style={webSearchEnabled
              ? { background: 'rgba(59,130,246,0.15)', color: 'rgba(96,165,250,0.8)', border: '1px solid rgba(59,130,246,0.2)' }
              : { color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}` }
            }
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {webSearchEnabled ? '联网搜索已开启' : '联网搜索'}
          </button>
        </div>
      </div>

      {/* 消息区域 */}
      <div className="flex-1 overflow-y-auto px-6 py-4">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <div className="w-12 h-12 mx-auto rounded-xl flex items-center justify-center mb-3"
              style={{ background: 'rgba(59,130,246,0.1)' }}>
              <svg className="w-6 h-6" style={{ color: 'rgba(96,165,250,0.6)' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
            </div>
            <p className="text-sm mb-4" style={{ color: textColorMuted }}>有什么学习上的问题，尽管问我</p>
            <p className="text-xs mb-4" style={{ color: textColorFaint }}>
              {webSearchEnabled ? '已开启联网搜索，可查找网上资料解答问题' : '开启右上角联网搜索可查找网上资料'}
            </p>

            <div className="grid grid-cols-2 gap-2 max-w-md mx-auto">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  onClick={() => setInput(action.prompt)}
                  className="p-3 text-left text-xs rounded-lg transition-colors"
                  style={{ color: textColorSecondary, background: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }}
                >
                  {action.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4 max-w-3xl mx-auto">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className="max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed"
                style={msg.role === 'user'
                  ? { background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', color: 'rgba(255,255,255,0.85)' }
                  : { background: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}`, color: textColor }
                }
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>
                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="flex gap-1.5 mt-2 flex-wrap">
                    {msg.attachments.map(att => (
                      att.type === 'text' ? (
                        <div key={att.id} className="px-2 py-1 text-xs rounded opacity-70"
                          style={{ background: 'rgba(255,255,255,0.1)' }}>{att.name}</div>
                      ) : (
                        <img key={att.id} src={`data:${att.mimeType};base64,${att.data}`} alt={att.name}
                          className="max-w-[200px] max-h-[150px] rounded-lg" />
                      )
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {(loading || searching) && (
            <div className="flex justify-start">
              <div className="rounded-xl px-4 py-3 text-sm"
                style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}`, color: textColorMuted }}>
                {searching ? '正在联网搜索...' : '思考中...'}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* 输入区域 */}
      <div className="px-6 py-4" style={{ borderTop: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }}>
        <div className="max-w-3xl mx-auto">
          {/* 附件预览条 */}
          {attachments.length > 0 && (
            <div className="flex gap-2 mb-2 flex-wrap">
              {attachments.map(att => (
                <div key={att.id} className="relative group">
                  {att.type === 'text' ? (
                    <div className="px-2 py-1 text-xs rounded flex items-center gap-1"
                      style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', color: textColorSecondary }}>
                      <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      {att.name}
                    </div>
                  ) : (
                    <img src={`data:${att.mimeType};base64,${att.data}`} alt={att.name}
                      className="w-16 h-16 object-cover rounded-lg" />
                  )}
                  <button onClick={() => removeAttachment(att.id)}
                    className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background: 'rgba(239,68,68,0.8)' }}>x</button>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-2">
            <button onClick={addFromPicker}
              className="px-3 py-2.5 text-sm rounded-xl flex-shrink-0"
              style={{ color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}` }}
              title="添加文件（图片、PDF、文本）">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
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
              placeholder={webSearchEnabled ? '输入问题，将联网搜索答案... (Enter 发送)' : '输入问题... (Enter 发送，Shift+Enter 换行)'}
              rows={1}
              className="flex-1 px-4 py-2.5 rounded-xl text-sm resize-none placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
              style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}`, color: textColor }}
            />
            {loading ? (
              <button onClick={handleStop}
                className="px-4 py-2.5 text-sm rounded-xl"
                style={{ background: 'rgba(239,68,68,0.3)', color: 'rgba(255,255,255,0.8)', border: '1px solid rgba(239,68,68,0.2)' }}>
                停止
              </button>
            ) : (
              <button onClick={handleSend} disabled={!input.trim() && attachments.length === 0}
                className="px-4 py-2.5 text-sm rounded-xl text-white/80 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}>
                发送
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
