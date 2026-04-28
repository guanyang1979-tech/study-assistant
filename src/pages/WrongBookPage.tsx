import { useEffect, useState } from 'react'
import { useAppStore } from '../stores'
import { explainWrongAnswer } from '../services/practiceService'
import Select from '../components/Select'
import { getThemeStyles } from '../styles/theme'
import type { WrongQuestion } from '../types'

export default function WrongBookPage() {
  const { currentUser, config, theme } = useAppStore()
  const { bgColor, cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')
  const [wrongs, setWrongs] = useState<WrongQuestion[]>([])
  const [filterSubject, setFilterSubject] = useState('')
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [explanation, setExplanation] = useState<Record<number, string>>({})
  const [explainingId, setExplainingId] = useState<number | null>(null)

  useEffect(() => {
    if (!currentUser) return
    loadWrongs()
  }, [currentUser])

  async function loadWrongs() {
    if (!currentUser) return
    const data = await window.electronAPI.getWrongQuestions(currentUser.id)
    setWrongs(data)
  }

  async function handleMaster(id: number) {
    await window.electronAPI.masterWrongQuestion(id)
    loadWrongs()
  }

  async function handleExplain(wq: WrongQuestion) {
    if (!config || explainingId !== null) return
    setExplainingId(wq.id)
    setExplanation(prev => ({ ...prev, [wq.id]: '' }))

    try {
      await explainWrongAnswer(
        wq.content || '',
        wq.options || '',
        wq.answer || '',
        '（错题本记录）',
        config,
        (token) => {
          setExplanation(prev => ({ ...prev, [wq.id]: (prev[wq.id] || '') + token }))
        }
      )
    } catch (error: any) {
      setExplanation(prev => ({ ...prev, [wq.id]: `讲解失败: ${error.message}` }))
    } finally {
      setExplainingId(null)
    }
  }

  const filtered = filterSubject
    ? wrongs.filter(w => w.subject === filterSubject)
    : wrongs

  const subjects = [...new Set(wrongs.map(w => w.subject).filter(Boolean))]

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-extralight tracking-wide" style={{ color: textColor }}>错题本</h1>
          <p className="text-xs mt-1" style={{ color: textColorMuted }}>共 {wrongs.length} 道未掌握错题</p>
        </div>
        {subjects.length > 0 && (
          <Select isDark={theme === 'dark'}
            value={filterSubject}
            onChange={setFilterSubject}
            options={[{ label: '全部科目', value: '' }, ...subjects.map(s => ({ label: s || '', value: s || '' }))]}
            className="w-32"
            style={inputStyle}
          />
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl p-12 text-center" style={cardStyle}>
          <svg className="w-12 h-12 mx-auto mb-3" style={{ color: textColorFaint }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-sm" style={{ color: textColorMuted }}>暂无错题</p>
          <p className="text-xs mt-1" style={{ color: textColorFaint }}>做题后错题会自动收录到这里</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((wq) => (
            <div key={wq.id} className="rounded-xl overflow-hidden" style={cardStyle}>
              <div
                className="flex items-center gap-4 p-4 cursor-pointer transition-colors"
                onClick={() => setExpandedId(expandedId === wq.id ? null : wq.id)}
              >
                <div className="flex-1 min-w-0">
                  <div className="text-sm line-clamp-2" style={{ color: textColor }}>{wq.content}</div>
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs" style={{ color: textColorMuted }}>{wq.subject}</span>
                    {wq.knowledge_point && (
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', color: textColorMuted }}>
                        {wq.knowledge_point}
                      </span>
                    )}
                    <span className="text-xs" style={{ color: textColorMuted }}>错 {wq.wrong_count} 次</span>
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); handleMaster(wq.id) }}
                  className="px-3 py-1.5 text-xs rounded-lg"
                  style={{ border: '1px solid rgba(74,222,128,0.2)', color: 'rgba(74,222,128,0.8)' }}
                >
                  已掌握
                </button>
                <svg
                  className={`w-4 h-4 transition-transform ${expandedId === wq.id ? 'rotate-180' : ''}`}
                  style={{ color: textColorFaint }}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>

              {expandedId === wq.id && (
                <div className="px-4 pb-4" style={{ borderTop: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}` }}>
                  {wq.options && (
                    <div className="mt-3 text-sm whitespace-pre-wrap" style={{ color: theme === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}>{wq.options}</div>
                  )}
                  {wq.answer && (
                    <div className="mt-2 text-sm" style={{ color: 'rgba(74,222,128,0.8)' }}>
                      <span className="font-medium">正确答案：</span>{wq.answer}
                    </div>
                  )}

                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={() => handleExplain(wq)}
                      disabled={explainingId !== null}
                      className="px-3 py-1.5 text-xs rounded-lg disabled:opacity-50"
                      style={{ background: 'rgba(168,85,247,0.1)', color: 'rgba(192,132,252,0.8)' }}
                    >
                      {explainingId === wq.id ? '讲解中...' : 'AI 讲解错题'}
                    </button>
                  </div>

                  {explanation[wq.id] && (
                    <div className="mt-3 p-3 rounded-lg text-sm whitespace-pre-wrap leading-relaxed"
                      style={{ background: 'rgba(168,85,247,0.08)', color: theme === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)' }}>
                      {explanation[wq.id]}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
