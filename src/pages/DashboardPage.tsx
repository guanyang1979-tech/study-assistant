import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../stores'
import { getDashboardStats } from '../services/dashboardService'
import { getThemeStyles } from '../styles/theme'
import type { Exam, KnowledgeMastery } from '../types'

export default function DashboardPage() {
  const { currentUser, theme } = useAppStore()
  const navigate = useNavigate()
  const { bgColor, cardStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')
  const [recentExams, setRecentExams] = useState<Exam[]>([])
  const [weakPoints, setWeakPoints] = useState<KnowledgeMastery[]>([])
  const [stats, setStats] = useState({ examCount: 0, questionCount: 0, wrongCount: 0, masteredCount: 0, avgMastery: 0 })

  useEffect(() => {
    if (!currentUser) return
    loadData()
  }, [currentUser])

  async function loadData() {
    if (!currentUser) return
    const [exams, mastery, dashboardStats] = await Promise.all([
      window.electronAPI.getExams(currentUser.id),
      window.electronAPI.getKnowledgeMastery({ userId: currentUser.id }),
      getDashboardStats(currentUser.id),
    ])
    setRecentExams(exams.slice(0, 5))
    setWeakPoints(
      mastery
        .filter((m: KnowledgeMastery) => m.mastery_rate < 0.7)
        .sort((a: KnowledgeMastery, b: KnowledgeMastery) => a.mastery_rate - b.mastery_rate)
        .slice(0, 5)
    )
    setStats(dashboardStats)
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-xl font-extralight tracking-wide" style={{ color: textColor }}>
          欢迎回来，{currentUser?.name}
        </h1>
        <p className="text-xs mt-1" style={{ color: textColorMuted }}>{currentUser?.grade}{currentUser?.school ? ` · ${currentUser?.school}` : ''}</p>
      </div>

      {/* 统计卡片 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: '考试次数', value: stats.examCount, color: textColor },
          { label: '总题量', value: stats.questionCount, color: 'rgba(96,165,250,0.8)' },
          { label: '待掌握错题', value: stats.wrongCount, color: 'rgba(251,146,60,0.8)' },
          { label: '平均掌握度', value: `${Math.round(stats.avgMastery * 100)}%`, color: 'rgba(74,222,128,0.8)' },
        ].map((item) => (
          <div key={item.label} className="rounded-xl p-4" style={cardStyle}>
            <div className="text-xs" style={{ color: textColorMuted }}>{item.label}</div>
            <div className="text-2xl font-light mt-1" style={{ color: item.color }}>{item.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* 快捷入口 */}
        <div className="rounded-xl p-5" style={cardStyle}>
          <h2 className="text-sm font-medium mb-3" style={{ color: textColorSecondary }}>快捷入口</h2>
          <div className="grid grid-cols-2 gap-2">
            {[
              { path: '/exam-input', label: '试卷录入', color: 'rgba(59,130,246,0.15)', text: 'rgba(96,165,250,0.8)' },
              { path: '/diagnosis', label: '学情诊断', color: 'rgba(168,85,247,0.15)', text: 'rgba(192,132,252,0.8)' },
              { path: '/practice', label: '练习生成', color: 'rgba(34,197,94,0.15)', text: 'rgba(74,222,128,0.8)' },
              { path: '/smart-paper', label: '智能组卷', color: 'rgba(251,146,60,0.15)', text: 'rgba(251,146,60,0.8)' },
              { path: '/data-dashboard', label: '数据看板', color: 'rgba(6,182,212,0.15)', text: 'rgba(34,211,238,0.8)' },
              { path: '/ai-assistant', label: 'AI 助手', color: 'rgba(236,72,153,0.15)', text: 'rgba(244,114,182,0.8)' },
            ].map((item) => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className="rounded-lg p-3 text-sm font-medium text-left transition-all hover:opacity-80"
                style={{ background: item.color, color: item.text }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* 薄弱知识点 */}
        <div className="rounded-xl p-5" style={cardStyle}>
          <h2 className="text-sm font-medium mb-3" style={{ color: textColorSecondary }}>薄弱知识点</h2>
          {weakPoints.length === 0 ? (
            <div className="text-center py-8 text-sm" style={{ color: textColorFaint }}>
              暂无数据，请先录入试卷
            </div>
          ) : (
            <div className="space-y-2">
              {weakPoints.map((wp) => (
                <div key={wp.id} className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm truncate" style={{ color: textColor }}>{wp.knowledge_point}</div>
                    <div className="text-xs" style={{ color: textColorMuted }}>{wp.subject} · 权重 {wp.weight}</div>
                  </div>
                  <div className="w-24">
                    <div className="h-2 rounded-full overflow-hidden" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${wp.mastery_rate * 100}%`, background: 'rgba(251,146,60,0.6)' }}
                      />
                    </div>
                    <div className="text-xs text-right mt-0.5" style={{ color: textColorMuted }}>
                      {Math.round(wp.mastery_rate * 100)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
