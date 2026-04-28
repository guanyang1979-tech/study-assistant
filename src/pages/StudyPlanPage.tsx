import { useEffect, useState } from 'react'
import { useAppStore } from '../stores'
import { generateStudyPlan, type StudyTask } from '../services/planService'
import { getThemeStyles } from '../styles/theme'
import type { StudyPlan, KnowledgeMastery } from '../types'

interface PlanWithTasks extends StudyPlan {
  parsedTasks: StudyTask[]
}

export default function StudyPlanPage() {
  const { currentUser, config, theme } = useAppStore()
  const { bgColor, cardStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')
  const [plans, setPlans] = useState<PlanWithTasks[]>([])
  const [activePlanId, setActivePlanId] = useState<number | null>(null)
  const [generating, setGenerating] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0])

  useEffect(() => {
    if (!currentUser) return
    loadPlans()
  }, [currentUser])

  async function loadPlans() {
    if (!currentUser) return
    const raw: StudyPlan[] = await window.electronAPI.getStudyPlans(currentUser.id)
    const parsed = raw.map(p => ({
      ...p,
      parsedTasks: (() => { try { return JSON.parse(p.tasks as string) } catch { return [] } })()
    }))
    setPlans(parsed)
    if (parsed.length > 0 && !activePlanId) {
      setActivePlanId(parsed[0].id)
    }
  }

  async function handleGenerate() {
    if (!currentUser || !config) return
    setGenerating(true)
    try {
      const mastery: KnowledgeMastery[] = await window.electronAPI.getKnowledgeMastery({ userId: currentUser.id })
      const weakPoints = mastery
        .filter(m => m.mastery_rate < 0.7)
        .sort((a, b) => a.mastery_rate - b.mastery_rate)
        .slice(0, 10)

      if (weakPoints.length === 0) {
        setStatusText('暂无薄弱知识点数据，请先录入试卷')
        setGenerating(false)
        return
      }

      const plan = await generateStudyPlan(weakPoints, config, (msg) => setStatusText(msg))

      const result = await window.electronAPI.createStudyPlan({
        user_id: currentUser.id,
        title: plan.title,
        start_date: plan.startDate,
        end_date: plan.endDate,
        tasks: plan.tasks,
        status: '进行中',
      })

      if (result.success) {
        setStatusText('学习计划已生成')
        await loadPlans()
        setActivePlanId(result.id)
      }
    } catch (error: any) {
      setStatusText(`生成失败: ${error.message}`)
    } finally {
      setGenerating(false)
    }
  }

  async function handleToggleTask(planId: number, taskId: string) {
    const plan = plans.find(p => p.id === planId)
    if (!plan) return

    const updatedTasks = plan.parsedTasks.map(t =>
      t.id === taskId ? { ...t, completed: !t.completed } : t
    )

    await window.electronAPI.updateStudyPlan({
      id: planId,
      tasks: JSON.stringify(updatedTasks),
    })
    await loadPlans()
  }

  async function handleDeletePlan(id: number) {
    if (!confirm('确定删除此学习计划？')) return
    await window.electronAPI.deleteStudyPlan(id)
    if (activePlanId === id) setActivePlanId(null)
    await loadPlans()
  }

  const activePlan = plans.find(p => p.id === activePlanId)

  const planDates = activePlan
    ? [...new Set(activePlan.parsedTasks.map(t => t.date))].sort()
    : []

  const todayTasks = activePlan
    ? activePlan.parsedTasks.filter(t => t.date === selectedDate)
    : []

  const totalTasks = activePlan?.parsedTasks.length || 0
  const completedTasks = activePlan?.parsedTasks.filter(t => t.completed).length || 0
  const progress = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  const typeColors: Record<string, { bg: string; text: string }> = {
    '复习': { bg: 'rgba(59,130,246,0.15)', text: 'rgba(96,165,250,0.8)' },
    '练习': { bg: 'rgba(74,222,128,0.15)', text: 'rgba(74,222,128,0.8)' },
    '测验': { bg: 'rgba(251,146,60,0.15)', text: 'rgba(251,146,60,0.8)' },
    '总结': { bg: 'rgba(168,85,247,0.15)', text: 'rgba(192,132,252,0.8)' },
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-extralight tracking-wide" style={{ color: textColor }}>学习计划</h1>
          <p className="text-xs mt-1" style={{ color: textColorMuted }}>基于薄弱环节自动生成的复习计划</p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating || !config}
          className="px-4 py-2 text-sm rounded-lg text-white/80 disabled:opacity-50"
          style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
        >
          {generating ? '生成中...' : '自动生成计划'}
        </button>
      </div>

      {statusText && (
        <div className={`mb-4 text-sm ${statusText.includes('失败') ? 'text-red-400' : ''}`}
          style={{ color: statusText.includes('失败') ? undefined : textColorMuted }}>
          {statusText}
        </div>
      )}

      {plans.length === 0 ? (
        <div className="rounded-xl p-12 text-center" style={cardStyle}>
          <svg className="w-12 h-12 mx-auto mb-3" style={{ color: textColorFaint }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <p className="text-sm" style={{ color: textColorMuted }}>暂无学习计划</p>
          <p className="text-xs mt-1" style={{ color: textColorFaint }}>点击"自动生成计划"，AI 将根据薄弱环节制定复习安排</p>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-4">
          {/* 计划列表 */}
          <div className="col-span-3 space-y-2">
            <h3 className="text-xs font-medium mb-2" style={{ color: textColorMuted }}>我的计划</h3>
            {plans.map(plan => (
              <div
                key={plan.id}
                onClick={() => setActivePlanId(plan.id)}
                className="p-3 rounded-lg cursor-pointer transition-colors"
                style={activePlanId === plan.id
                  ? { background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)' }
                  : { ...cardStyle, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }
                }
              >
                <div className="text-sm font-medium truncate" style={{ color: textColor }}>{plan.title}</div>
                <div className="text-xs mt-1" style={{ color: textColorMuted }}>{plan.start_date} ~ {plan.end_date}</div>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-xs px-1.5 py-0.5 rounded"
                    style={plan.status === '进行中'
                      ? { background: 'rgba(74,222,128,0.15)', color: 'rgba(74,222,128,0.8)' }
                      : { background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', color: textColorMuted }
                    }>
                    {plan.status}
                  </span>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeletePlan(plan.id) }}
                    className="text-xs transition-colors"
                    style={{ color: textColorFaint }}
                    onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(239,68,68,0.8)')}
                    onMouseLeave={(e) => (e.currentTarget.style.color = textColorFaint)}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 计划详情 */}
          <div className="col-span-9">
            {activePlan ? (
              <div className="rounded-xl p-5" style={cardStyle}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-base font-medium" style={{ color: textColor }}>{activePlan.title}</h2>
                    <p className="text-xs mt-0.5" style={{ color: textColorMuted }}>{activePlan.start_date} ~ {activePlan.end_date}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm" style={{ color: textColorSecondary }}>完成进度</div>
                    <div className="text-lg font-light" style={{ color: 'rgba(96,165,250,0.8)' }}>{progress}%</div>
                  </div>
                </div>

                <div className="h-2 rounded-full overflow-hidden mb-4" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)' }}>
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${progress}%`, background: 'rgba(59,130,246,0.5)' }}
                  />
                </div>

                <div className="flex gap-1 mb-4 overflow-x-auto pb-1">
                  {planDates.map(date => {
                    const dayTasks = activePlan.parsedTasks.filter(t => t.date === date)
                    const dayCompleted = dayTasks.filter(t => t.completed).length
                    const isToday = date === new Date().toISOString().split('T')[0]
                    return (
                      <button
                        key={date}
                        onClick={() => setSelectedDate(date)}
                        className="px-3 py-1.5 rounded-lg text-xs flex-shrink-0 transition-colors"
                        style={selectedDate === date
                          ? { background: 'rgba(59,130,246,0.3)', color: textColor }
                          : isToday
                            ? { background: 'rgba(59,130,246,0.1)', color: 'rgba(96,165,250,0.8)', border: '1px solid rgba(59,130,246,0.2)' }
                            : { background: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)', color: textColorMuted }
                        }
                      >
                        <div>{date.substring(5)}</div>
                        <div className="text-[10px] opacity-70">{dayCompleted}/{dayTasks.length}</div>
                      </button>
                    )
                  })}
                </div>

                <div className="space-y-2">
                  {todayTasks.length === 0 ? (
                    <div className="text-center py-6 text-sm" style={{ color: textColorFaint }}>当日无安排</div>
                  ) : (
                    todayTasks.map(task => (
                      <div
                        key={task.id}
                        className="flex items-start gap-3 p-3 rounded-lg transition-colors"
                        style={task.completed
                          ? { background: 'rgba(74,222,128,0.05)', border: '1px solid rgba(74,222,128,0.1)' }
                          : { background: theme === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.01)', border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }
                        }
                      >
                        <button
                          onClick={() => handleToggleTask(activePlan.id, task.id)}
                          className="mt-0.5 w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-colors"
                          style={task.completed
                            ? { background: 'rgba(74,222,128,0.8)', borderColor: 'rgba(74,222,128,0.8)', color: '#0c0c12' }
                            : { borderColor: theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.2)' }
                          }
                        >
                          {task.completed && (
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                            </svg>
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-medium ${task.completed ? 'line-through' : ''}`}
                              style={{ color: task.completed ? textColorFaint : textColor }}>
                              {task.title}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded"
                              style={{ background: typeColors[task.type]?.bg || (theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'), color: typeColors[task.type]?.text || textColorMuted }}>
                              {task.type}
                            </span>
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: textColorMuted }}>{task.description}</div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs" style={{ color: textColorFaint }}>{task.subject}</span>
                            <span className="text-xs" style={{ color: textColorFaint }}>·</span>
                            <span className="text-xs" style={{ color: textColorFaint }}>{task.duration}分钟</span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl p-12 text-center" style={cardStyle}>
                <p className="text-sm" style={{ color: textColorMuted }}>选择一个计划查看详情</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
