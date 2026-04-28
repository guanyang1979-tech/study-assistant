import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../stores'
import { knowledgeTree } from '../data/knowledgeTree'
import Select from '../components/Select'
import { getThemeStyles } from '../styles/theme'
import type { KnowledgeMastery, Subject } from '../types'

export default function DiagnosisPage() {
  const { currentUser, theme } = useAppStore()
  const navigate = useNavigate()
  const { bgColor, cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')
  const [data, setData] = useState<KnowledgeMastery[]>([])
  const [filterSubject, setFilterSubject] = useState<Subject | ''>('')
  const [filterStatus, setFilterStatus] = useState<'全部' | '掌握' | '一般' | '薄弱'>('全部')
  const [filterPeriod, setFilterPeriod] = useState<'全部' | '7天' | '30天'>('全部')
  const [viewMode, setViewMode] = useState<'table' | 'tree'>('tree')

  useEffect(() => {
    if (!currentUser) return
    loadData()
  }, [currentUser, filterSubject])

  async function loadData() {
    if (!currentUser) return
    const mastery = await window.electronAPI.getKnowledgeMastery({
      userId: currentUser.id,
      subject: filterSubject || undefined,
    })
    setData(mastery)
  }

  function getStatusColor(rate: number) {
    if (rate >= 0.9) return { bar: '#4ade80', text: 'rgba(74,222,128,0.8)', label: '掌握' }
    if (rate >= 0.7) return { bar: '#60a5fa', text: 'rgba(96,165,250,0.8)', label: '一般' }
    return { bar: '#fb923c', text: 'rgba(251,146,60,0.8)', label: '薄弱' }
  }

  const subjects: Subject[] = ['数学', '语文', '英语', '物理', '化学', '生命科学', '思想政治', '历史', '地理', '信息技术']

  const filteredData = data.filter((item) => {
    if (filterStatus !== '全部') {
      const status = getStatusColor(item.mastery_rate)
      if (status.label !== filterStatus) return false
    }
    if (filterPeriod !== '全部') {
      const updatedAt = new Date(item.updated_at)
      if (Number.isNaN(updatedAt.getTime())) return false
      const days = filterPeriod === '7天' ? 7 : 30
      const limit = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
      if (updatedAt < limit) return false
    }
    return true
  })

  const treeView = knowledgeTree
    .filter(s => !filterSubject || s.subject === filterSubject)
    .map(subject => {
      const masteryMap = new Map(filteredData.filter(d => d.subject === subject.subject).map(d => [d.knowledge_point, d]))
      return {
        ...subject,
        chapters: subject.chapters.map(chapter => ({
          ...chapter,
          points: chapter.points
            .map(point => ({
              ...point,
              mastery: masteryMap.get(point.name) || null,
            }))
            .filter(point => {
              if (filterStatus === '全部' && filterPeriod === '全部') return true
              return point.mastery !== null
            })
        }))
      }
    })

  const totalPoints = filteredData.length
  const weakCount = filteredData.filter(d => d.mastery_rate < 0.7).length
  const avgMastery = totalPoints > 0 ? filteredData.reduce((sum, d) => sum + d.mastery_rate, 0) / totalPoints : 0

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-extralight tracking-wide" style={{ color: textColor }}>学情诊断</h1>
          <p className="text-xs mt-1" style={{ color: textColorMuted }}>结合知识点权重和掌握情况，进行针对性巩固练习</p>
        </div>
        <div className="flex items-center gap-2">
          <Select isDark={theme === 'dark'}
            value={filterSubject}
            onChange={(v) => setFilterSubject(v as Subject | '')}
            options={[{ label: '全部科目', value: '' }, ...subjects.map(s => ({ label: s, value: s }))]}
            className="w-32"
            style={inputStyle}
          />
          <Select isDark={theme === 'dark'}
            value={filterStatus}
            onChange={(v) => setFilterStatus(v as '全部' | '掌握' | '一般' | '薄弱')}
            options={[
              { label: '全部状态', value: '全部' },
              { label: '掌握', value: '掌握' },
              { label: '一般', value: '一般' },
              { label: '薄弱', value: '薄弱' },
            ]}
            className="w-28"
            style={inputStyle}
          />
          <Select isDark={theme === 'dark'}
            value={filterPeriod}
            onChange={(v) => setFilterPeriod(v as '全部' | '7天' | '30天')}
            options={[
              { label: '全部时间', value: '全部' },
              { label: '最近7天', value: '7天' },
              { label: '最近30天', value: '30天' },
            ]}
            className="w-28"
            style={inputStyle}
          />
          <div className="flex rounded-lg overflow-hidden" style={{ border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}` }}>
            <button
              onClick={() => setViewMode('tree')}
              className="px-3 py-1.5 text-xs transition-colors"
              style={viewMode === 'tree' ? { background: 'rgba(59,130,246,0.15)', color: 'rgba(96,165,250,0.8)' } : { color: textColorMuted }}
            >
              知识点树
            </button>
            <button
              onClick={() => setViewMode('table')}
              className="px-3 py-1.5 text-xs transition-colors"
              style={viewMode === 'table' ? { background: 'rgba(59,130,246,0.15)', color: 'rgba(96,165,250,0.8)' } : { color: textColorMuted }}
            >
              表格
            </button>
          </div>
        </div>
      </div>

      {totalPoints > 0 && (
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[
            { label: '已录入知识点', value: totalPoints, color: textColor },
            { label: '薄弱知识点', value: weakCount, color: 'rgba(251,146,60,0.8)' },
            { label: '平均掌握度', value: `${Math.round(avgMastery * 100)}%`, color: 'rgba(96,165,250,0.8)' },
          ].map((item) => (
            <div key={item.label} className="rounded-xl p-4" style={cardStyle}>
              <div className="text-xs" style={{ color: textColorMuted }}>{item.label}</div>
              <div className="text-2xl font-light mt-1" style={{ color: item.color }}>{item.value}</div>
            </div>
          ))}
        </div>
      )}

      {totalPoints === 0 ? (
        <div className="rounded-xl p-12 text-center" style={cardStyle}>
          <svg className="w-12 h-12 mx-auto mb-3" style={{ color: textColorFaint }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-sm" style={{ color: textColorMuted }}>暂无学情数据</p>
          <p className="text-xs mt-1" style={{ color: textColorFaint }}>请先录入试卷，系统会自动关联知识点并生成学情报告</p>
          <button
            onClick={() => navigate('/exam-input')}
            className="mt-4 px-4 py-2 text-sm rounded-lg text-white/80"
            style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
          >
            去录入试卷
          </button>
        </div>
      ) : viewMode === 'tree' ? (
        <div className="space-y-4">
          {treeView.map(subject => (
            <div key={subject.subject} className="rounded-xl overflow-hidden" style={cardStyle}>
              <div className="px-5 py-3" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderBottom: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}` }}>
                <h3 className="text-sm font-medium" style={{ color: textColorSecondary }}>{subject.subject}</h3>
              </div>
              {subject.chapters.map(chapter => (
                <div key={chapter.name} style={{ borderBottom: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}` }}>
                  <div className="px-5 py-2" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)' }}>
                    <span className="text-xs" style={{ color: textColorMuted }}>{chapter.name}</span>
                    <span className="text-xs ml-2" style={{ color: textColorFaint }}>{chapter.grade}</span>
                  </div>
                  <div className="px-5 py-2">
                    {chapter.points.map(point => {
                      const m = point.mastery
                      const rate = m ? m.mastery_rate : 0
                      const status = m ? getStatusColor(rate) : null
                      return (
                        <div key={point.name} className="flex items-center gap-3 py-1.5">
                          <div className="w-40 min-w-0">
                            <span className="text-sm truncate block" style={{ color: textColorSecondary }}>{point.name}</span>
                          </div>
                          <div className="text-xs w-12 text-right" style={{ color: textColorMuted }}>{point.weight.toFixed(2)}</div>
                          <div className="flex-1 max-w-xs">
                            <div className="h-2 rounded-full overflow-hidden" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                              <div
                                className="h-full rounded-full transition-all"
                                style={{ width: m ? `${Math.round(rate * 100)}%` : '0%', background: status ? status.bar : textColorFaint }}
                              />
                            </div>
                          </div>
                          <div className="w-12 text-right">
                            {m ? (
                              <span className="text-xs" style={{ color: status!.text }}>{Math.round(rate * 100)}%</span>
                            ) : (
                              <span className="text-xs" style={{ color: textColorFaint }}>--</span>
                            )}
                          </div>
                          <div className="w-12 text-right">
                            {status && (
                              <span className="text-xs" style={{ color: status.text }}>{status.label}</span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-xl overflow-hidden" style={cardStyle}>
          <div className="grid grid-cols-12 gap-4 px-5 py-3 text-xs font-medium" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', borderBottom: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'}`, color: textColorMuted }}>
            <div className="col-span-3">知识点</div>
            <div className="col-span-2">科目</div>
            <div className="col-span-1 text-center">权重</div>
            <div className="col-span-3">掌握程度</div>
            <div className="col-span-1 text-center">状态</div>
            <div className="col-span-2 text-right">更新时间</div>
          </div>
          {[...filteredData].sort((a, b) => b.weight - a.weight).map((item) => {
            const status = getStatusColor(item.mastery_rate)
            return (
              <div key={item.id} className="grid grid-cols-12 gap-4 px-5 py-3 items-center transition-colors" style={{ borderBottom: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'}` }}>
                <div className="col-span-3">
                  <div className="text-sm truncate" style={{ color: textColor }}>{item.knowledge_point}</div>
                  {item.chapter && <div className="text-xs truncate" style={{ color: textColorMuted }}>{item.chapter}</div>}
                </div>
                <div className="col-span-2 text-sm" style={{ color: textColorMuted }}>{item.subject}</div>
                <div className="col-span-1 text-center text-sm" style={{ color: textColorMuted }}>{item.weight.toFixed(2)}</div>
                <div className="col-span-4">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${Math.round(item.mastery_rate * 100)}%`, background: status.bar }}
                      />
                    </div>
                    <span className="text-xs w-10 text-right" style={{ color: textColorMuted }}>
                      {Math.round(item.mastery_rate * 100)}%
                    </span>
                  </div>
                </div>
                <div className="col-span-1 text-center">
                  <span className="text-xs font-medium" style={{ color: status.text }}>{status.label}</span>
                </div>
                <div className="col-span-2 text-right text-xs" style={{ color: textColorMuted }}>
                  {new Date(item.updated_at).toLocaleDateString()}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <div className="flex items-center gap-4 mt-4 text-xs" style={{ color: textColorMuted }}>
        <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: '#fb923c' }} />薄弱（&lt;70%）</span>
        <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: '#60a5fa' }} />一般（70-90%）</span>
        <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: '#4ade80' }} />掌握（≥90%）</span>
      </div>

      {totalPoints > 0 && (
        <div className="flex gap-2 mt-6">
          <button
            onClick={() => navigate('/practice')}
            className="px-4 py-2 text-sm rounded-lg text-white/80"
            style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
          >
            生成针对性练习
          </button>
          <button
            onClick={() => navigate('/wrong-book')}
            className="px-4 py-2 text-sm rounded-lg"
            style={{ color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}` }}
          >
            查看错题详情
          </button>
        </div>
      )}
    </div>
  )
}
