import { useEffect, useState } from 'react'
import { useAppStore } from '../stores'
import { generatePdfPreviews, recognizeExamPaper, type OCRQuestion } from '../services/ocrService'
import { matchKnowledgeWithAI, type KnowledgeMatch } from '../services/knowledgeService'
import Select from '../components/Select'
import { getThemeStyles } from '../styles/theme'
import type { Subject, Grade } from '../types'

interface QuestionWithKP extends OCRQuestion {
  knowledgeMatches: KnowledgeMatch[]
  saved: boolean
  studentAnswer: string
  isCorrect: boolean
}

export default function ExamInputPage() {
  const { currentUser, config, theme } = useAppStore()
  const [images, setImages] = useState<string[]>([])
  const [pdfFiles, setPdfFiles] = useState<string[]>([])
  const [pdfPreviews, setPdfPreviews] = useState<string[]>([])
  const [previewPageIndex, setPreviewPageIndex] = useState(0)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [examName, setExamName] = useState('')
  const [subject, setSubject] = useState<Subject>('数学')
  const [grade, setGrade] = useState<Grade>('高一')
  const [examDate, setExamDate] = useState(new Date().toISOString().split('T')[0])
  const [totalScore, setTotalScore] = useState('150')
  const [loading, setLoading] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [entryMode, setEntryMode] = useState<'题目录入' | '考试判分'>('题目录入')
  const [questions, setQuestions] = useState<QuestionWithKP[]>([])
  const [expandedIdx, setExpandedIdx] = useState<number | null>(null)

  const totalPossibleScore = questions.reduce((sum, q) => sum + q.score, 0)
  const currentExamScore = questions.reduce((sum, q) => sum + (q.isCorrect ? q.score : 0), 0)

  const { bgColor, cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')
  const subjects: Subject[] = ['数学', '语文', '英语', '物理', '化学', '生命科学', '思想政治', '历史', '地理', '信息技术']
  const grades: Grade[] = ['高一', '高二', '高三']

  async function handleSelectImages() {
    const paths = await window.electronAPI.selectImages()
    if (paths.length > 0) {
      setImages(paths)
      setPdfFiles([])
      setQuestions([])
      setStatusText('')
    }
  }

  async function handleSelectPdf() {
    const paths = await window.electronAPI.selectPdf()
    if (paths.length > 0) {
      setPdfFiles(paths)
      setImages([])
      setQuestions([])
      setPdfPreviews([])
      setPreviewPageIndex(0)
      setStatusText('')
      await loadPdfPreview(paths[0])
    }
  }

  async function loadPdfPreview(pdfPath: string) {
    setPreviewLoading(true)
    setPdfPreviews([])
    setPreviewPageIndex(0)
    try {
      const images = await generatePdfPreviews(pdfPath, (msg) => setStatusText(msg))
      setPdfPreviews(images)
      setStatusText(`已生成预览，共 ${images.length} 页`)
    } catch (error: any) {
      setStatusText(`预览 PDF 失败: ${error.message}`)
    } finally {
      setPreviewLoading(false)
    }
  }

  function clearFileSelection() {
    setImages([])
    setPdfFiles([])
    setPdfPreviews([])
    setPreviewPageIndex(0)
    setQuestions([])
    setStatusText('')
  }

  function normalizeAnswer(text: string) {
    return text.trim().replace(/\s+/g, '').toLowerCase()
  }

  function normalizeChoice(text: string) {
    return text
      .replace(/[^a-zA-Z]/g, '')
      .toUpperCase()
      .split('')
      .sort()
      .join('')
  }

  function normalizeMathExpression(text: string) {
    return text
      .replace(/\s+/g, '')
      .replace(/=+/g, '=')
      .replace(/[^0-9a-zA-Z\u4e00-\u9fa5\+\-\*\/\^=\(\)\.]/g, '')
      .toLowerCase()
  }

  function computeCorrect(reference: string, student: string, type: string = '选择') {
    const refRaw = reference || ''
    const stuRaw = student || ''
    if (!refRaw || !stuRaw) return false

    const ref = normalizeAnswer(refRaw)
    const stu = normalizeAnswer(stuRaw)
    if (ref === stu) return true

    if (type === '选择') {
      const normalizedRef = normalizeChoice(refRaw)
      const normalizedStu = normalizeChoice(stuRaw)
      return normalizedRef && normalizedRef === normalizedStu
    }

    if (type === '填空') {
      const refMath = normalizeMathExpression(refRaw)
      const stuMath = normalizeMathExpression(stuRaw)
      if (refMath && refMath === stuMath) return true
      if (/[0-9]/.test(refMath) && /[0-9]/.test(stuMath)) {
        return refMath === stuMath
      }
      return ref.includes(stu) || stu.includes(ref)
    }

    // 解答题：先比较规范化文本，再做宽松字符串包含判断
    const refMath = normalizeMathExpression(refRaw)
    const stuMath = normalizeMathExpression(stuRaw)
    if (refMath && refMath === stuMath) return true
    if (ref.includes(stu) || stu.includes(ref)) return true
    return false
  }

  function handleStudentAnswerChange(idx: number, value: string) {
    setQuestions((prev) => prev.map((item, i) => {
      if (i !== idx) return item
      const corrected = computeCorrect(item.answer, value, item.type)
      return { ...item, studentAnswer: value, isCorrect: corrected }
    }))
  }

  function handleToggleCorrect(idx: number) {
    setQuestions((prev) => prev.map((item, i) => i === idx ? { ...item, isCorrect: !item.isCorrect } : item))
  }

  function handleAutoGradeAll() {
    setQuestions((prev) => prev.map((item) => ({
      ...item,
      isCorrect: computeCorrect(item.answer, item.studentAnswer || '', item.type),
    })))
  }

  useEffect(() => {
    if (entryMode === '考试判分') {
      setQuestions((prev) => prev.map((item) => ({
        ...item,
        isCorrect: computeCorrect(item.answer, item.studentAnswer || '', item.type),
      })))
    }
  }, [entryMode])

  async function handleOCR() {
    if (images.length === 0 && pdfFiles.length === 0) return
    if (!config) return
    setLoading(true)
    setStatusText('正在识别试卷...')

    try {
      const result = await recognizeExamPaper(images, pdfFiles, subject, config, (msg) => setStatusText(msg))
      if (result.examName && !examName) setExamName(result.examName)

      setStatusText('正在匹配知识点...')
      const questionsWithKP: QuestionWithKP[] = []

      for (let i = 0; i < result.questions.length; i++) {
        setStatusText(`匹配知识点 (${i + 1}/${result.questions.length})...`)
        const matches = await matchKnowledgeWithAI(subject, result.questions[i].content, config)
        const studentAnswer = result.questions[i].studentAnswer || ''
        questionsWithKP.push({
          ...result.questions[i],
          knowledgeMatches: matches,
          saved: false,
          studentAnswer,
          isCorrect: entryMode === '考试判分' ? computeCorrect(result.questions[i].answer, studentAnswer, result.questions[i].type) : false,
        })
      }

      setQuestions(questionsWithKP)
      setStatusText(`识别完成，共 ${questionsWithKP.length} 道题`)
    } catch (error: any) {
      setStatusText(`识别失败: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveAll() {
    if (!currentUser || !config) return

    const examScore = entryMode === '考试判分'
      ? questions.reduce((sum, q) => sum + (q.isCorrect ? q.score : 0), 0)
      : 0

    const examResult = await window.electronAPI.createExam({
      user_id: currentUser.id,
      name: examName || `${subject}试卷`,
      date: examDate,
      subject,
      grade,
      total_score: Number(totalScore),
      score: examScore,
      question_count: questions.length,
      image_path: images.join(','),
      type: '校考',
    })

    if (!examResult.success) {
      setStatusText('保存试卷失败')
      return
    }

    let savedCount = 0
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i]
      const kp = q.knowledgeMatches[0]

      const qResult = await window.electronAPI.createQuestion({
        user_id: currentUser.id,
        subject,
        chapter: kp?.chapter || '',
        knowledge_point: kp?.knowledgePoint || '',
        kp_weight: kp?.weight || 0,
        content: q.content,
        options: q.options,
        answer: q.answer,
        type: q.type,
        difficulty: 1,
        source: 'exam',
      })

      if (qResult.success) {
        if (entryMode === '考试判分') {
          await window.electronAPI.createAnswer({
            user_id: currentUser.id,
            question_id: qResult.id,
            exam_id: examResult.id,
            user_answer: q.studentAnswer || '',
            is_correct: q.isCorrect ? 1 : 0,
            time_spent: 0,
          })

          if (!q.isCorrect) {
            await window.electronAPI.addWrongQuestion({
              userId: currentUser.id,
              questionId: qResult.id,
              examId: examResult.id,
            })
          }

          if (kp) {
            await window.electronAPI.updateKnowledgeMastery({
              userId: currentUser.id,
              subject,
              knowledgePoint: kp.knowledgePoint,
              chapter: kp.chapter,
              weight: kp.weight,
              correct: q.isCorrect,
            })
          }
        }

        savedCount++
      }
    }

    setStatusText(`已保存 ${savedCount} 道题目`)
    setQuestions(prev => prev.map(q => ({ ...q, saved: true })))
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <h1 className="text-xl font-extralight tracking-wide mb-6" style={{ color: textColor }}>试卷录入</h1>

      {/* 基本信息 */}
      <div className="rounded-xl p-5 mb-4" style={cardStyle}>
        <h2 className="text-sm font-medium mb-3" style={{ color: textColorSecondary }}>考试信息</h2>
        <div className="grid grid-cols-2 gap-4">
          {[
            { label: '考试名称', value: examName, onChange: setExamName, placeholder: '如：高一上学期期中考试', type: 'text' },
            { label: '日期', value: examDate, onChange: setExamDate, type: 'date' },
            { label: '满分', value: totalScore, onChange: setTotalScore, type: 'number' },
          ].map((field) => (
            <div key={field.label}>
              <label className="block text-xs mb-1" style={{ color: textColorMuted }}>{field.label}</label>
              <input
                type={field.type}
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                placeholder={('placeholder' in field) ? field.placeholder : undefined}
                className="w-full px-3 py-2 rounded-lg text-sm placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
                style={inputStyle}
              />
            </div>
          ))}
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
            <label className="block text-xs mb-1" style={{ color: textColorMuted }}>录入模式</label>
            <div className="grid grid-cols-2 gap-2">
              {(['题目录入', '考试判分'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setEntryMode(mode)}
                  className={`px-3 py-2 rounded-lg text-sm border ${entryMode === mode ? 'border-blue-400 bg-blue-500/10' : 'border-white/10 bg-transparent'}`}
                  style={{ color: textColor }}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 图片/PDF 上传 */}
      <div className="rounded-xl p-5 mb-4" style={cardStyle}>
        <h2 className="text-sm font-medium mb-3" style={{ color: textColorSecondary }}>上传试卷文件</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div
            onClick={handleSelectImages}
            className="rounded-lg p-6 text-center cursor-pointer transition-colors"
            style={{ border: `2px dashed ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.15)'}` }}
          >
            {images.length === 0 ? (
              <>
                <svg className="w-10 h-10 mx-auto mb-2" style={{ color: textColorFaint }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-sm" style={{ color: textColorMuted }}>点击选择试卷图片</p>
                <p className="text-xs mt-1" style={{ color: textColorFaint }}>支持 JPG、PNG、WebP 格式，可多选</p>
              </>
            ) : (
              <div className="text-left">
                <p className="text-sm" style={{ color: textColorSecondary }}>已选择 {images.length} 张图片</p>
                {images.map((file, idx) => (
                  <p key={idx} className="text-xs truncate" style={{ color: textColorMuted }}>{file}</p>
                ))}
              </div>
            )}
          </div>
          <div
            onClick={handleSelectPdf}
            className="rounded-lg p-6 text-center cursor-pointer transition-colors"
            style={{ border: `2px dashed ${theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.15)'}` }}
          >
            {pdfFiles.length === 0 ? (
              <>
                <svg className="w-10 h-10 mx-auto mb-2" style={{ color: textColorFaint }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
                </svg>
                <p className="text-sm" style={{ color: textColorMuted }}>点击选择 PDF 试卷</p>
                <p className="text-xs mt-1" style={{ color: textColorFaint }}>支持 PDF 文档，可多选</p>
              </>
            ) : (
              <div className="text-left">
                <p className="text-sm" style={{ color: textColorSecondary }}>已选择 {pdfFiles.length} 个 PDF 文件</p>
                {pdfFiles.map((file, idx) => (
                  <p key={idx} className="text-xs truncate" style={{ color: textColorMuted }}>{file}</p>
                ))}
              </div>
            )}
          </div>
        </div>
        {pdfFiles.length > 0 && (
          <div className="mt-4 rounded-xl p-4" style={{ background: theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(243,244,246,0.9)', border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(209,213,219,0.7)'}` }}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm" style={{ color: textColorSecondary }}>PDF 预览</span>
              <span className="text-xs" style={{ color: textColorMuted }}>{previewLoading ? '正在生成预览...' : `${pdfPreviews.length} 页`}</span>
            </div>
            {pdfPreviews.length > 0 ? (
              <div className="space-y-2">
                <img className="w-full rounded-lg border" style={{ borderColor: theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(209,213,219,0.7)' }} src={pdfPreviews[previewPageIndex]} alt={`PDF Preview ${previewPageIndex + 1}`} />
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewPageIndex((prev) => Math.max(0, prev - 1))}
                    disabled={previewPageIndex === 0}
                    className="px-3 py-1.5 text-sm rounded-lg"
                    style={{ background: 'rgba(59,130,246,0.08)', color: textColor }}
                  >
                    上一页
                  </button>
                  <span className="text-xs" style={{ color: textColorMuted }}>第 {previewPageIndex + 1} 页 / {pdfPreviews.length} 页</span>
                  <button
                    type="button"
                    onClick={() => setPreviewPageIndex((prev) => Math.min(pdfPreviews.length - 1, prev + 1))}
                    disabled={previewPageIndex === pdfPreviews.length - 1}
                    className="px-3 py-1.5 text-sm rounded-lg"
                    style={{ background: 'rgba(59,130,246,0.08)', color: textColor }}
                  >
                    下一页
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-xs" style={{ color: textColorMuted }}>请等待 PDF 预览生成，或稍后开始 OCR。</p>
            )}
          </div>
        )}
        {((images.length > 0 || pdfFiles.length > 0) && !loading && questions.length === 0) && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              onClick={handleOCR}
              className="mt-3 px-4 py-2 text-sm rounded-lg text-white/80"
              style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
            >
              开始 OCR 识别
            </button>
            <button
              onClick={clearFileSelection}
              className="mt-3 px-4 py-2 text-sm rounded-lg text-white/80"
              style={{ background: 'rgba(209,213,219,0.15)', border: '1px solid rgba(209,213,219,0.3)', color: textColor }}
            >
              清空选择
            </button>
          </div>
        )}
        {statusText && (
          <p className={`mt-2 text-sm ${statusText.includes('失败') ? 'text-red-400' : ''}`}
            style={{ color: statusText.includes('失败') ? undefined : textColorMuted }}>
            {statusText}
          </p>
        )}
        {entryMode === '考试判分' && questions.length > 0 && (
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm" style={{ color: textColorMuted }}>
              当前考试模式：{entryMode}，请校对学生答案后保存。
            </p>
            <div className="flex items-center gap-2">
              <span className="text-sm" style={{ color: textColor }}>当前评估得分：{currentExamScore} / {totalPossibleScore}</span>
              <button
                type="button"
                onClick={handleAutoGradeAll}
                className="px-3 py-1.5 text-sm rounded-lg text-white/80"
                style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
              >
                自动判分
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 识别结果 */}
      {questions.length > 0 && (
        <div className="rounded-xl p-5 mb-4" style={cardStyle}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium" style={{ color: textColorSecondary }}>识别结果（{questions.length} 道题）</h2>
            <button
              onClick={handleSaveAll}
              disabled={questions.every(q => q.saved)}
              className="px-4 py-1.5 text-sm rounded-lg text-white/80 disabled:opacity-40"
              style={{ background: 'linear-gradient(145deg, rgba(59,130,246,0.3) 0%, rgba(37,99,235,0.2) 100%)', border: '1px solid rgba(59,130,246,0.2)' }}
            >
              {questions.every(q => q.saved) ? '已保存' : '全部保存'}
            </button>
          </div>

          <div className="space-y-2">
            {questions.map((q, idx) => (
              <div key={idx} className="rounded-lg overflow-hidden" style={{ border: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'}` }}>
                <div
                  className="flex items-start gap-3 p-3 cursor-pointer transition-colors"
                  style={{ background: expandedIdx === idx ? (theme === 'dark' ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.02)') : 'transparent' }}
                  onClick={() => setExpandedIdx(expandedIdx === idx ? null : idx)}
                >
                  <span className="text-xs mt-0.5 w-6 flex-shrink-0" style={{ color: textColorMuted }}>Q{q.index}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm line-clamp-2" style={{ color: theme === 'dark' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)' }}>{q.content}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(59,130,246,0.15)', color: 'rgba(96,165,250,0.8)' }}>{q.type}</span>
                      <span className="text-xs" style={{ color: textColorMuted }}>{q.score}分</span>
                      {q.knowledgeMatches.length > 0 && (
                        <span className="text-xs px-2 py-0.5 rounded" style={{ background: 'rgba(168,85,247,0.15)', color: 'rgba(192,132,252,0.8)' }}>
                          {q.knowledgeMatches[0].knowledgePoint}
                        </span>
                      )}
                      {q.saved && (
                        <span className="text-xs" style={{ color: 'rgba(74,222,128,0.8)' }}>已保存</span>
                      )}
                    </div>
                  </div>
                  <svg
                    className={`w-4 h-4 transition-transform flex-shrink-0 ${expandedIdx === idx ? 'rotate-180' : ''}`}
                    style={{ color: textColorFaint }}
                    fill="none" viewBox="0 0 24 24" stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                  </svg>
                </div>

                {expandedIdx === idx && (
                  <div className="px-3 pb-3" style={{ borderTop: `1px solid ${theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)'}` }}>
                    {q.options && (
                      <div className="mt-2 text-sm whitespace-pre-wrap" style={{ color: theme === 'dark' ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}>{q.options}</div>
                    )}
                    {q.answer && (
                      <div className="mt-2 text-sm" style={{ color: 'rgba(74,222,128,0.8)' }}>
                        <span className="font-medium">参考答案：</span>{q.answer}
                      </div>
                    )}
                    {entryMode === '考试判分' && (
                      <div className="mt-3 space-y-3">
                        <div>
                          <label className="block text-xs mb-1" style={{ color: textColorMuted }}>学生答案</label>
                          <textarea
                            value={q.studentAnswer}
                            onChange={(e) => handleStudentAnswerChange(idx, e.target.value)}
                            rows={3}
                            className="w-full px-3 py-2 rounded-lg text-sm placeholder-white/20 focus:outline-none focus:ring-1 focus:ring-white/20"
                            style={inputStyle}
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm">
                          <span style={{ color: q.isCorrect ? 'rgba(74,222,128,0.9)' : 'rgba(248,113,113,0.9)' }}>
                            判分结果：{q.isCorrect ? '正确' : '错误'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleToggleCorrect(idx)}
                            className="px-2 py-1 text-xs rounded-lg"
                            style={{ background: 'rgba(255,255,255,0.05)', color: textColor }}
                          >
                            切换结果
                          </button>
                          <span className="text-xs" style={{ color: textColorMuted }}>
                            题目分值：{q.score} 分
                          </span>
                        </div>
                      </div>
                    )}
                    {q.knowledgeMatches.length > 0 && (
                      <div className="mt-2">
                        <span className="text-xs" style={{ color: textColorMuted }}>知识点：</span>
                        {q.knowledgeMatches.map((kp, ki) => (
                          <span key={ki} className="text-xs px-2 py-0.5 rounded ml-1" style={{ background: 'rgba(168,85,247,0.15)', color: 'rgba(192,132,252,0.8)' }}>
                            {kp.knowledgePoint} ({Math.round(kp.confidence * 100)}%)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
