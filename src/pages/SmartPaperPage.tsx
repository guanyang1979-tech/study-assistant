import { useState } from 'react'
import { useAppStore } from '../stores'
import { generateSmartPaper, type SmartPaper } from '../services/practiceService'
import Select from '../components/Select'
import { getThemeStyles } from '../styles/theme'
import type { Subject, Grade } from '../types'

export default function SmartPaperPage() {
  const { currentUser, config, theme } = useAppStore()
  const { bgColor, cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')

  const [subject, setSubject] = useState<Subject>('数学')
  const [grade, setGrade] = useState<Grade>('高一')
  const [totalScore, setTotalScore] = useState('150')
  const [timeLimit, setTimeLimit] = useState('120')
  const [choiceCount, setChoiceCount] = useState(8)
  const [fillCount, setFillCount] = useState(4)
  const [solveCount, setSolveCount] = useState(6)
  const [basicRatio, setBasicRatio] = useState(40)
  const [improveRatio, setImproveRatio] = useState(40)
  const [challengeRatio, setChallengeRatio] = useState(20)
  const [generating, setGenerating] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [generatedPaper, setGeneratedPaper] = useState<SmartPaper | null>(null)
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null)

  const subjects: Subject[] = ['数学', '语文', '英语', '物理', '化学', '生命科学', '思想政治', '历史', '地理', '信息技术']
  const grades: Grade[] = ['高一', '高二', '高三']

  async function handleGenerate() {
    if (!config) {
      setStatusText('请先在设置中配置 AI 模型')
      return
    }

    setGenerating(true)
    setStatusText('正在生成试卷...')
    setGeneratedPaper(null)

    try {
      const paper = await generateSmartPaper(
        {
          subject,
          grade,
          totalScore: Number(totalScore),
          timeLimit: Number(timeLimit),
          choiceCount,
          fillCount,
          solveCount,
          basicRatio,
          improveRatio,
          challengeRatio,
        },
        config,
        (msg) => setStatusText(msg)
      )
      setGeneratedPaper(paper)
      setStatusText(`试卷生成成功，共 ${paper.questions.length} 道题目`)
    } catch (error: any) {
      setStatusText(`生成失败: ${error.message}`)
    } finally {
      setGenerating(false)
    }
  }

  async function handleSavePaper() {
    if (!generatedPaper || !currentUser) return
    
    try {
      const result = await window.electronAPI.createGeneratedPaper({
        user_id: currentUser.id,
        name: generatedPaper.name,
        subject: generatedPaper.subject,
        grade: generatedPaper.grade,
        total_score: generatedPaper.totalScore,
        time_limit: generatedPaper.timeLimit,
        question_count: generatedPaper.questions.length,
        questions_json: JSON.stringify(generatedPaper.questions),
        status: 'draft',
      })

      if (result.success) {
        setStatusText('试卷已保存')
      } else {
        setStatusText('保存失败')
      }
    } catch (error: any) {
      setStatusText(`保存失败: ${error.message}`)
    }
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-xl font-extralight tracking-wide mb-6" style={{ color: textColor }}>智能组卷</h1>

      <div className="rounded-xl p-5" style={cardStyle}>
        <h2 className="text-sm font-medium mb-4" style={{ color: textColorSecondary }}>试卷参数</h2>

        <div className="grid grid-cols-4 gap-4 mb-5">
          <div>
            <label className="block text-xs mb-1" style={{ color: textColorMuted }}>科目</label>
            <Select isDark={theme === 'dark'}
              value={subject}
              onChange={(v) => setSubject(v as Subject)}
              options={subjects.map(s => ({ label: s, value: s }))}
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: textColorMuted }}>年级</label>
            <Select isDark={theme === 'dark'}
              value={grade}
              onChange={(v) => setGrade(v as Grade)}
              options={grades.map(g => ({ label: g, value: g }))}
              style={inputStyle}
            />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: textColorMuted }}>总分</label>
            <input
              type="number"
              value={totalScore}
              onChange={(e) => setTotalScore(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
              style={inputStyle}
              disabled={generating}
            />
          </div>
          <div>
            <label className="block text-xs mb-1" style={{ color: textColorMuted }}>时间（分钟）</label>
            <input
              type="number"
              value={timeLimit}
              onChange={(e) => setTimeLimit(e.target.value)}
              className="w-full px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-white/20"
              style={inputStyle}
              disabled={generating}
            />
          </div>
        </div>

        <div className="mb-5">
          <h3 className="text-xs mb-2" style={{ color: textColorMuted }}>题型分布</h3>
          <div className="grid grid-cols-3 gap-4">
            <div className="flex items-center gap-2">
              <label className="text-sm w-16" style={{ color: textColorSecondary }}>选择题</label>
              <input
                type="number"
                value={choiceCount}
                onChange={(e) => setChoiceCount(Number(e.target.value))}
                className="w-20 px-2 py-1.5 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-white/20"
                style={inputStyle}
                disabled={generating}
              />
              <span className="text-xs" style={{ color: textColorMuted }}>题 × 4分 = {choiceCount * 4}分</span>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm w-16" style={{ color: textColorSecondary }}>填空题</label>
              <input
                type="number"
                value={fillCount}
                onChange={(e) => setFillCount(Number(e.target.value))}
                className="w-20 px-2 py-1.5 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-white/20"
                style={inputStyle}
                disabled={generating}
              />
              <span className="text-xs" style={{ color: textColorMuted }}>题 × 5分 = {fillCount * 5}分</span>
            </div>
            <div className="flex items-center gap-2">
              <label className="text-sm w-16" style={{ color: textColorSecondary }}>解答题</label>
              <input
                type="number"
                value={solveCount}
                onChange={(e) => setSolveCount(Number(e.target.value))}
                className="w-20 px-2 py-1.5 rounded text-sm text-center focus:outline-none focus:ring-1 focus:ring-white/20"
                style={inputStyle}
                disabled={generating}
              />
              <span className="text-xs" style={{ color: textColorMuted }}>题 = {Math.max(0, Number(totalScore) - choiceCount * 4 - fillCount * 5)}分</span>
            </div>
          </div>
        </div>

        <div className="mb-5">
          <h3 className="text-xs mb-2" style={{ color: textColorMuted }}>难度比例</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="text-sm" style={{ color: textColorSecondary }}>基础: {basicRatio}%</label>
              <input
                type="range"
                min={0}
                max={100}
                value={basicRatio}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setBasicRatio(v)
                  const remaining = 100 - v
                  setImproveRatio(Math.round(remaining * 0.67))
                  setChallengeRatio(remaining - Math.round(remaining * 0.67))
                }}
                className="w-full mt-1"
                style={{ accentColor: '#4ade80' }}
                disabled={generating}
              />
            </div>
            <div>
              <label className="text-sm" style={{ color: textColorSecondary }}>提升: {improveRatio}%</label>
              <input
                type="range"
                min={0}
                max={100}
                value={improveRatio}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setImproveRatio(v)
                  const remaining = 100 - basicRatio - v
                  setChallengeRatio(Math.max(0, remaining))
                }}
                className="w-full mt-1"
                style={{ accentColor: '#fb923c' }}
                disabled={generating}
              />
            </div>
            <div>
              <label className="text-sm" style={{ color: textColorSecondary }}>挑战: {challengeRatio}%</label>
              <input
                type="range"
                min={0}
                max={100}
                value={challengeRatio}
                onChange={(e) => {
                  const v = Number(e.target.value)
                  setChallengeRatio(v)
                  const remaining = 100 - basicRatio - v
                  setImproveRatio(Math.max(0, remaining))
                }}
                className="w-full mt-1"
                style={{ accentColor: '#ef4444' }}
                disabled={generating}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="px-5 py-2.5 text-sm rounded-lg text-white/80 disabled:opacity-50"
            style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
          >
            {generating ? '生成中...' : '生成试卷'}
          </button>
          {generatedPaper && (
            <button
              onClick={handleSavePaper}
              className="px-5 py-2.5 text-sm rounded-lg"
              style={{ color: textColorMuted, border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'}` }}
            >
              保存试卷
            </button>
          )}
        </div>

        {statusText && (
          <div className="mt-3 text-sm" style={{ color: statusText.includes('成功') ? '#4ade80' : '#fb923c' }}>
            {statusText}
          </div>
        )}
      </div>

      {generatedPaper && (
        <div className="mt-4 rounded-xl p-5" style={cardStyle}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium" style={{ color: textColorSecondary }}>{generatedPaper.name}</h2>
            <span className="text-xs" style={{ color: textColorMuted }}>共 {generatedPaper.questions.length} 道题，{generatedPaper.totalScore} 分</span>
          </div>

          <div className="space-y-2">
            {generatedPaper.questions.map((q, i) => (
              <div key={i} className="border-l-2 border-l-blue-500/30 pl-3 py-2">
                <button
                  onClick={() => setExpandedIdx(expandedIdx === i ? null : i)}
                  className="text-sm text-left w-full transition-colors"
                  style={{ color: textColor }}
                >
                  <span style={{ color: textColorMuted }}>第 {q.index} 题 [{q.type}] {q.score}分</span>
                  <span className="ml-2 text-xs" style={{ color: textColorFaint }}>{q.knowledgePoint}</span>
                </button>
                {expandedIdx === i && (
                  <div className="mt-2 text-xs space-y-1" style={{ color: textColorSecondary }}>
                    <div><strong>题目：</strong> {q.content}</div>
                    {q.options && <div><strong>选项：</strong> {q.options}</div>}
                    <div><strong>答案：</strong> {q.answer}</div>
                    {q.explanation && <div><strong>解析：</strong> {q.explanation}</div>}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {!generatedPaper && !statusText.includes('失败') && (
        <div className="mt-4 rounded-xl p-12 text-center" style={cardStyle}>
          <svg className="w-12 h-12 mx-auto mb-3 opacity-30" fill="none" viewBox="0 0 24 24" stroke="currentColor" style={{ color: textColorFaint }}>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <p className="text-sm" style={{ color: textColorMuted }}>配置参数后点击"生成试卷"</p>
          <p className="text-xs mt-1" style={{ color: textColorFaint }}>AI 将根据您设置的难度比例和题型自动生成高质量试卷</p>
        </div>
      )}
    </div>
  )
}

