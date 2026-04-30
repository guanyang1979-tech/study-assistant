import { useEffect, useState, useRef, useCallback } from 'react'
import { useAppStore } from '../stores'
import { getThemeStyles } from '../styles/theme'
import { getKnowledgePointsBySubject } from '../data/knowledgeTree'
import Select from '../components/Select'
import type { Question } from '../types'

export default function QuestionBankPage() {
  const { currentUser, theme } = useAppStore()
  const { cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')

  const [questions, setQuestions] = useState<Question[]>([])
  const [keyword, setKeyword] = useState('')
  const [filterSubject, setFilterSubject] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterKP, setFilterKP] = useState('')
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout>>()

  const subjects = ['数学', '语文', '英语', '物理', '化学', '生命科学', '思想政治', '历史', '地理', '信息技术']
  const types = ['选择', '填空', '解答']

  const kpOptions = filterSubject
    ? getKnowledgePointsBySubject(filterSubject).map(p => p.name)
    : []

  const fetchQuestions = useCallback(async (kw?: string) => {
    if (!currentUser) return
    const params: any = { userId: currentUser.id }
    const effectiveKw = kw !== undefined ? kw : keyword
    if (effectiveKw) params.keyword = effectiveKw
    if (filterSubject) params.subject = filterSubject
    if (filterType) params.type = filterType
    if (filterKP) params.knowledgePoint = filterKP
    const result = await window.electronAPI.searchQuestions(params)
    setQuestions(result)
  }, [currentUser, keyword, filterSubject, filterType, filterKP])

  useEffect(() => {
    fetchQuestions()
  }, [fetchQuestions])

  const handleKeywordChange = (value: string) => {
    setKeyword(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => fetchQuestions(value), 300)
  }

  useEffect(() => {
    setFilterKP('')
  }, [filterSubject])

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-extralight tracking-wide" style={{ color: textColor }}>题库</h1>
        <span className="text-sm" style={{ color: textColorMuted }}>共 {questions.length} 道题</span>
      </div>

      {/* 搜索栏 */}
      <div className="rounded-xl p-4 mb-4" style={cardStyle}>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[200px] relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4" style={{ color: textColorFaint }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <input
              type="text"
              value={keyword}
              onChange={(e) => handleKeywordChange(e.target.value)}
              placeholder="搜索题目内容..."
              className="w-full pl-9 pr-3 py-2 rounded-lg text-sm placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
              style={inputStyle}
            />
          </div>
          <Select isDark={theme === 'dark'}
            value={filterSubject}
            onChange={setFilterSubject}
            options={[{ label: '全部科目', value: '' }, ...subjects.map(s => ({ label: s, value: s }))]}
            className="w-32" style={inputStyle}
          />
          <Select isDark={theme === 'dark'}
            value={filterType}
            onChange={setFilterType}
            options={[{ label: '全部题型', value: '' }, ...types.map(t => ({ label: t, value: t }))]}
            className="w-28" style={inputStyle}
          />
          {filterSubject && kpOptions.length > 0 && (
            <Select isDark={theme === 'dark'}
              value={filterKP}
              onChange={setFilterKP}
              options={[{ label: '全部知识点', value: '' }, ...kpOptions.map(kp => ({ label: kp, value: kp }))]}
              className="w-44" style={inputStyle}
            />
          )}
        </div>
      </div>

      {/* 题目列表 */}
      {questions.length === 0 ? (
        <div className="rounded-xl p-12 text-center" style={cardStyle}>
          <svg className="w-12 h-12 mx-auto mb-3" style={{ color: textColorFaint }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
          </svg>
          <p className="text-sm" style={{ color: textColorMuted }}>暂无题目</p>
          <p className="text-xs mt-1" style={{ color: textColorFaint }}>请先通过试卷录入导入题目</p>
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q, idx) => (
            <div key={q.id} className="rounded-xl overflow-hidden" style={cardStyle}>
              <div
                className="flex items-start gap-3 p-4 cursor-pointer transition-colors"
                style={{ background: expandedId === q.id ? (theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)') : 'transparent' }}
                onClick={() => setExpandedId(expandedId === q.id ? null : q.id)}
              >
                <span className="text-xs mt-1 w-8 flex-shrink-0" style={{ color: textColorMuted }}>Q{idx + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm line-clamp-2" style={{ color: textColor }}>{q.content}</div>
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(59,130,246,0.15)', color: 'rgba(96,165,250,0.8)' }}>{q.type}</span>
                    <span className="text-xs" style={{ color: textColorMuted }}>{q.subject}</span>
                    {q.knowledge_point && (
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(168,85,247,0.15)', color: 'rgba(192,132,252,0.8)' }}>
                        {q.knowledge_point}
                      </span>
                    )}
                    <span className="text-xs" style={{ color: textColorFaint }}>{q.source === 'exam' ? '试卷' : q.source === 'practice' ? '练习' : 'AI生成'}</span>
                    {q.created_at && (
                      <span className="text-xs" style={{ color: textColorFaint }}>{q.created_at.split(' ')[0]}</span>
                    )}
                  </div>
                </div>
                <svg
                  className={`w-4 h-4 mt-1 transition-transform flex-shrink-0 ${expandedId === q.id ? 'rotate-180' : ''}`}
                  style={{ color: textColorFaint }}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </div>

              {expandedId === q.id && (
                <div className="px-4 pb-4" style={{ borderTop: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'}` }}>
                  {q.options && (
                    <div className="mt-3 text-sm whitespace-pre-wrap" style={{ color: theme === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}>
                      {q.options}
                    </div>
                  )}
                  {q.answer && (
                    <div className="mt-2 text-sm" style={{ color: 'rgba(74,222,128,0.8)' }}>
                      <span className="font-medium">参考答案：</span>{q.answer}
                    </div>
                  )}
                  {q.chapter && (
                    <div className="mt-2 text-xs" style={{ color: textColorMuted }}>
                      <span>章节：{q.chapter}</span>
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
