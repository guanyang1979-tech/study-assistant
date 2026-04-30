import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../stores'
import { generatePracticeQuestions, explainWrongAnswer, type GeneratedQuestion } from '../services/practiceService'
import { getKnowledgePointsBySubject } from '../data/knowledgeTree'
import { exportPracticeToPDF } from '../services/pdfService'
import Select from '../components/Select'
import { getThemeStyles } from '../styles/theme'
import type { Subject } from '../types'

type Phase = 'config' | 'practice' | 'result'

export default function PracticePage() {
  const { currentUser, config, theme } = useAppStore()
  const navigate = useNavigate()
  const { bgColor, cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')

  const [subject, setSubject] = useState<Subject>('数学')
  const [knowledgePoint, setKnowledgePoint] = useState('')
  const [difficulty, setDifficulty] = useState(2)
  const [count, setCount] = useState(5)
  const [generating, setGenerating] = useState(false)
  const [statusText, setStatusText] = useState('')

  const [phase, setPhase] = useState<Phase>('config')
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([])
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [showResult, setShowResult] = useState<Record<number, boolean>>({})

  const [score, setScore] = useState(0)
  const [totalScore, setTotalScore] = useState(0)
  const [explanation, setExplanation] = useState<Record<number, string>>({})
  const [explainingIdx, setExplainingIdx] = useState<number | null>(null)

  // Timer
  const [elapsed, setElapsed] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const startTimeRef = useRef<number>(0)
  const savedQuestionIdsRef = useRef<number[]>([])

  useEffect(() => {
    if (phase === 'practice') {
      startTimeRef.current = Date.now()
      setElapsed(0)
      timerRef.current = setInterval(() => {
        setElapsed(Math.floor((Date.now() - startTimeRef.current) / 1000))
      }, 1000)
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [phase])

  function formatTime(seconds: number) {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  const difficultyLabels = ['', '基础巩固', '能力提升', '挑战拓展']
  const kpList = getKnowledgePointsBySubject(subject)
  const subjects: Subject[] = ['数学', '语文', '英语', '物理', '化学', '生命科学', '思想政治', '历史', '地理', '信息技术']

  async function handleGenerate() {
    if (!config || !currentUser) return
    setGenerating(true)
    try {
      const qs = await generatePracticeQuestions(
        { subject, knowledgePoint: knowledgePoint || undefined, difficulty, count },
        config,
        (msg) => setStatusText(msg)
      )

      // Save questions to DB
      const kpList = getKnowledgePointsBySubject(subject)
      const kpMap = new Map(kpList.map(kp => [kp.name, kp]))
      const questionsToSave = qs.map(q => {
        const kp = kpMap.get(q.knowledgePoint)
        return {
          user_id: currentUser.id,
          subject,
          chapter: kp?.chapter || '',
          knowledge_point: q.knowledgePoint,
          kp_weight: kp?.weight || 0,
          content: q.content,
          options: q.options,
          answer: q.answer,
          type: q.type,
          difficulty: q.difficulty,
          source: 'practice',
        }
      })
      const result = await window.electronAPI.createQuestionsBatch(questionsToSave)
      savedQuestionIdsRef.current = result.ids || []

      setQuestions(qs)
      setAnswers({})
      setShowResult({})
      setExplanation({})
      setPhase('practice')
      setStatusText('')
    } catch (error: any) {
      setStatusText(`生成失败: ${error.message}`)
    } finally {
      setGenerating(false)
    }
  }

  function handleAnswer(idx: number, value: string) {
    setAnswers(prev => ({ ...prev, [idx]: value }))
  }

  function handleSubmit() {
    let total = 0
    let earned = 0
    const newShowResult: Record<number, boolean> = {}

    questions.forEach((q, idx) => {
      total += q.score
      newShowResult[idx] = true
      const userAns = (answers[idx] || '').trim()
      const correctAns = q.answer.trim()

      if (q.type === '选择') {
        if (userAns.toUpperCase() === correctAns.toUpperCase()) {
          earned += q.score
        }
      } else {
        if (userAns && normalize(userAns) === normalize(correctAns)) {
          earned += q.score
        }
      }
    })

    setScore(earned)
    setTotalScore(total)
    setShowResult(newShowResult)
    setPhase('result')

    // Persist answers, wrong questions, and mastery to DB
    if (currentUser) {
      const timeSpent = Math.floor((Date.now() - startTimeRef.current) / 1000)
      const kpList = getKnowledgePointsBySubject(subject)
      const kpMap = new Map(kpList.map(kp => [kp.name, kp]))

      questions.forEach((q, idx) => {
        const userAns = (answers[idx] || '').trim()
        const correct = isCorrect(idx)
        const questionId = savedQuestionIdsRef.current[idx]

        // Save answer record
        if (questionId) {
          window.electronAPI.createAnswer({
            user_id: currentUser.id,
            question_id: questionId,
            user_answer: userAns,
            is_correct: correct ? 1 : 0,
            time_spent: Math.round(timeSpent / questions.length),
          })

          // Track wrong questions
          if (!correct) {
            window.electronAPI.addWrongQuestion({
              userId: currentUser.id,
              questionId,
            })
          }

          // Update knowledge mastery
          const kp = kpMap.get(q.knowledgePoint)
          if (kp) {
            window.electronAPI.updateKnowledgeMastery({
              userId: currentUser.id,
              subject,
              knowledgePoint: q.knowledgePoint,
              chapter: kp.chapter,
              weight: kp.weight,
              correct,
            })
          }
        }
      })
    }
  }

  function normalize(s: string) {
    return s.replace(/\s+/g, '').replace(/[，。、；：]/g, (c: string) => {
      const map: Record<string, string> = { '，': ',', '。': '.', '；': ';', '：': ':' }
      return map[c] || c
    }).toLowerCase()
  }

  function isCorrect(idx: number): boolean {
    const userAns = (answers[idx] || '').trim()
    const correctAns = questions[idx].answer.trim()
    const q = questions[idx]
    if (q.type === '选择') {
      return userAns.toUpperCase() === correctAns.toUpperCase()
    }
    return userAns && normalize(userAns) === normalize(correctAns)
  }

  async function handleExplain(idx: number) {
    if (!config || explainingIdx !== null) return
    setExplainingIdx(idx)
    setExplanation(prev => ({ ...prev, [idx]: '' }))

    try {
      await explainWrongAnswer(
        questions[idx].content,
        questions[idx].options,
        questions[idx].answer,
        answers[idx] || '未作答',
        config,
        (token) => {
          setExplanation(prev => ({ ...prev, [idx]: (prev[idx] || '') + token }))
        }
      )
    } catch (error: any) {
      setExplanation(prev => ({ ...prev, [idx]: `讲解失败: ${error.message}` }))
    } finally {
      setExplainingIdx(null)
    }
  }

  function handleRetry() {
    setPhase('config')
    setQuestions([])
    setAnswers({})
    setShowResult({})
    setExplanation({})
    setElapsed(0)
    savedQuestionIdsRef.current = []
  }

  async function handleExportPDF() {
    const paperQuestions = questions.map((q, idx) => ({
      index: q.index,
      content: q.content,
      options: q.options,
      answer: q.answer,
      type: q.type,
      score: q.score,
      knowledgePoint: q.knowledgePoint,
    }))
    const kps = [...new Set(questions.map(q => q.knowledgePoint).filter(Boolean))]
    await exportPracticeToPDF(
      paperQuestions,
      `针对性练习 — ${subject}`,
      {
        subject,
        knowledgeRange: kps.length > 0 ? kps.join('、') : undefined,
        createdAt: new Date().toLocaleString('zh-CN'),
      }
    )
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-extralight tracking-wide mb-6" style={{ color: textColor }}>练习生成</h1>

      {/* 配置面板 */}
      <div className="rounded-xl p-5 mb-4" style={cardStyle}>
        <h2 className="text-sm font-medium mb-4" style={{ color: textColorSecondary }}>生成设置</h2>

        <div className="grid grid-cols-2 gap-4 mb-5">
          <div>
            <label className="block text-xs mb-1" style={{ color: textColorMuted }}>科目</label>
            <Select isDark={theme === 'dark'}
              value={subject}
              onChange={(v) => { setSubject(v as Subject); setKnowledgePoint('') }}
              options={subjects.map(s => ({ label: s, value: s }))}
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: textColorMuted }}>知识点（选填）</label>
            <Select isDark={theme === 'dark'}
              value={knowledgePoint}
              onChange={setKnowledgePoint}
              options={[{ label: '全部知识点', value: '' }, ...kpList.map(kp => ({ label: `${kp.name}（${kp.chapter}）`, value: kp.name }))]}
              style={inputStyle}
            />
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-xs mb-2" style={{ color: textColorMuted }}>
            难度等级: <span style={{ color: textColorSecondary }}>{difficultyLabels[difficulty]}</span>
          </label>
          <div className="flex items-center gap-4">
            <span className="text-xs" style={{ color: textColorMuted }}>基础巩固</span>
            <input
              type="range"
              min={1}
              max={3}
              step={1}
              value={difficulty}
              onChange={(e) => setDifficulty(Number(e.target.value))}
              className="flex-1 h-1.5 rounded-lg appearance-none cursor-pointer"
              style={{ accentColor: 'rgba(59,130,246,0.6)' }}
            />
            <span className="text-xs" style={{ color: textColorMuted }}>挑战拓展</span>
          </div>
        </div>

        <div className="mb-5">
          <label className="block text-xs mb-1" style={{ color: textColorMuted }}>生成数量</label>
          <Select isDark={theme === 'dark'}
            value={String(count)}
            onChange={(v) => setCount(Number(v))}
            options={[3, 5, 8, 10, 15].map(n => ({ label: `${n} 题`, value: String(n) }))}
            className="w-32"
            style={inputStyle}
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleGenerate}
            disabled={generating || !config}
            className="px-5 py-2.5 text-sm rounded-lg text-white/80 disabled:opacity-50"
            style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
          >
            {generating ? '生成中...' : '生成练习题'}
          </button>
          {statusText && <span className="text-sm" style={{ color: textColorMuted }}>{statusText}</span>}
        </div>
      </div>

      {/* 做题区域 */}
      {phase === 'practice' && questions.length > 0 && (
        <div className="space-y-3">
          {/* 计时器 */}
          <div className="flex items-center justify-between rounded-xl px-5 py-3" style={cardStyle}>
            <span className="text-sm" style={{ color: textColorSecondary }}>答题进度：{Object.keys(answers).length} / {questions.length}</span>
            <span className="text-sm font-mono" style={{ color: elapsed > 600 ? '#fb923c' : textColorSecondary }}>
              {formatTime(elapsed)}
            </span>
          </div>
          {questions.map((q, idx) => (
            <div key={idx} className="rounded-xl p-5" style={cardStyle}>
              <div className="flex items-start gap-3 mb-3">
                <span className="text-sm font-medium" style={{ color: textColorMuted }}>Q{q.index}</span>
                <div className="flex-1">
                  <div className="text-sm whitespace-pre-wrap" style={{ color: textColor }}>{q.content}</div>
                  {q.options && (
                    <div className="mt-2 text-sm whitespace-pre-wrap" style={{ color: theme === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}>{q.options}</div>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-xs px-2 py-0.5 rounded" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)', color: textColorMuted }}>{q.type}</span>
                  <span className="text-xs" style={{ color: textColorMuted }}>{q.score}分</span>
                </div>
              </div>

              <div className="ml-8">
                <input
                  type="text"
                  value={answers[idx] || ''}
                  onChange={(e) => handleAnswer(idx, e.target.value)}
                  placeholder={q.type === '选择' ? '输入选项字母（如 A）' : '输入答案'}
                  className="w-full px-3 py-2 rounded-lg text-sm placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
                  style={inputStyle}
                />
              </div>
            </div>
          ))}

          <button
            onClick={handleSubmit}
            className="w-full py-3 text-sm rounded-xl text-white/80"
            style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
          >
            提交答案
          </button>
        </div>
      )}

      {/* 结果区域 */}
      {phase === 'result' && questions.length > 0 && (
        <>
          <div className="rounded-xl p-5 mb-4" style={cardStyle}>
            <div className="text-center">
              <div className="text-3xl font-light" style={{ color: textColor }}>
                {score} <span className="text-lg" style={{ color: textColorMuted }}>/ {totalScore}</span>
              </div>
              <div className="text-sm mt-1" style={{ color: textColorMuted }}>
                {score === totalScore ? '满分！太棒了！' : score >= totalScore * 0.7 ? '不错，继续加油！' : '需要加强练习'}
              </div>
              <div className="text-xs mt-1" style={{ color: textColorFaint }}>用时 {formatTime(elapsed)}</div>
            </div>
          </div>

          <div className="space-y-3">
            {questions.map((q, idx) => {
              const correct = isCorrect(idx)
              return (
                <div key={idx} className="rounded-xl p-5" style={{ ...cardStyle, border: correct ? '1px solid rgba(74,222,128,0.2)' : '1px solid rgba(239,68,68,0.2)' }}>
                  <div className="flex items-start gap-3 mb-3">
                    <span className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0"
                      style={{ background: correct ? 'rgba(74,222,128,0.15)' : 'rgba(239,68,68,0.15)', color: correct ? 'rgba(74,222,128,0.8)' : 'rgba(239,68,68,0.8)' }}>
                      {correct ? '✓' : '✗'}
                    </span>
                    <div className="flex-1">
                      <div className="text-sm whitespace-pre-wrap" style={{ color: textColor }}>{q.content}</div>
                      {q.options && (
                        <div className="mt-2 text-sm whitespace-pre-wrap" style={{ color: theme === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}>{q.options}</div>
                      )}
                    </div>
                    <span className="text-xs" style={{ color: textColorMuted }}>{q.score}分</span>
                  </div>

                  <div className="ml-9 space-y-1.5">
                    <div className="text-sm">
                      <span style={{ color: textColorMuted }}>你的答案：</span>
                      <span style={{ color: correct ? 'rgba(74,222,128,0.8)' : 'rgba(239,68,68,0.8)' }}>{answers[idx] || '未作答'}</span>
                    </div>
                    {!correct && (
                      <div className="text-sm">
                        <span style={{ color: textColorMuted }}>正确答案：</span>
                        <span style={{ color: 'rgba(74,222,128,0.8)' }}>{q.answer}</span>
                      </div>
                    )}
                    <div className="text-xs" style={{ color: textColorMuted }}>知识点：{q.knowledgePoint}</div>

                    {!correct && (
                      <div className="mt-2">
                        {showResult[idx] && q.explanation && !explanation[idx] && (
                          <details className="text-sm">
                            <summary className="cursor-pointer" style={{ color: 'rgba(96,165,250,0.8)' }}>查看解析</summary>
                            <div className="mt-2 p-3 rounded-lg whitespace-pre-wrap" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)', color: theme === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}>{q.explanation}</div>
                          </details>
                        )}
                        <button
                          onClick={() => handleExplain(idx)}
                          disabled={explainingIdx !== null}
                          className="mt-2 px-3 py-1.5 text-xs rounded-lg disabled:opacity-50"
                          style={{ background: 'rgba(168,85,247,0.1)', color: 'rgba(192,132,252,0.8)' }}
                        >
                          {explainingIdx === idx ? '讲解中...' : 'AI 详细讲解'}
                        </button>
                        {explanation[idx] && (
                          <div className="mt-2 p-3 rounded-lg text-sm whitespace-pre-wrap leading-relaxed"
                            style={{ background: 'rgba(168,85,247,0.08)', color: theme === 'dark' ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.6)' }}>
                            {explanation[idx]}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="flex gap-2 mt-6">
            <button
              onClick={handleRetry}
              className="px-4 py-2 text-sm rounded-lg text-white/80"
              style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
            >
              再来一轮
            </button>
            <button
              onClick={handleExportPDF}
              className="px-4 py-2 text-sm rounded-lg"
              style={{ color: 'rgba(74,222,128,0.8)', border: '1px solid rgba(74,222,128,0.2)' }}
            >
              导出 PDF
            </button>
            <button
              onClick={() => navigate('/wrong-book')}
              className="px-4 py-2 text-sm rounded-lg"
              style={{ color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}` }}
            >
              查看错题本
            </button>
          </div>
        </>
      )}
    </div>
  )
}
