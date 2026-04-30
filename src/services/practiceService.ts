import type { Config } from '../types'
import { callAI, streamCallAI } from './aiService'
import { getKnowledgePointsBySubject } from '../data/knowledgeTree'

// 生成的题目
export interface GeneratedQuestion {
  index: number
  content: string
  options: string
  answer: string
  type: '选择' | '填空' | '解答'
  difficulty: 1 | 2 | 3
  knowledgePoint: string
  explanation: string
  score: number
}

// 智能组卷的试卷
export interface SmartPaper {
  id: string
  name: string
  subject: string
  grade: string
  totalScore: number
  timeLimit: number
  questions: GeneratedQuestion[]
  createdAt: string
}

// 生成参数
export interface GenerateParams {
  subject: string
  knowledgePoint?: string
  difficulty: number    // 1-3
  count: number
}

// 智能组卷参数
export interface SmartPaperParams {
  subject: string
  grade: string
  totalScore: number
  timeLimit: number
  choiceCount: number
  fillCount: number
  solveCount: number
  basicRatio: number      // 基础题比例
  improveRatio: number    // 提升题比例
  challengeRatio: number  // 挑战题比例
  weakKnowledgePoints?: { knowledgePoint: string; mastery_rate: number }[]
}

// 构建生成 prompt
function buildGeneratePrompt(params: GenerateParams): string {
  const diffLabel = params.difficulty === 1 ? '基础巩固' : params.difficulty === 2 ? '能力提升' : '挑战拓展'
  const kpInfo = params.knowledgePoint
    ? `，重点考查"${params.knowledgePoint}"知识点`
    : ''

  return `你是一位经验丰富的高中${params.subject}教师。请为学生生成 ${params.count} 道练习题。

要求：
1. 科目：${params.subject}${kpInfo}
2. 难度等级：${diffLabel}（${params.difficulty === 1 ? '考查基础概念和基本运算' : params.difficulty === 2 ? '考查综合运用和变式能力' : '考查创新思维和综合分析能力'}）
3. 题型混合：选择题、填空题、解答题合理搭配

输出严格的 JSON 格式：
[
  {
    "content": "题目内容（完整题干）",
    "options": "A. xxx\\nB. xxx\\nC. xxx\\nD. xxx（仅选择题填写，其他题留空字符串）",
    "answer": "正确答案",
    "type": "选择",
    "difficulty": 1,
    "knowledgePoint": "考查的知识点名称",
    "explanation": "详细解题思路和步骤（供学生查看解析用）",
    "score": 4
  }
]

注意：
- 题目内容要完整、清晰，适合高中生理解
- 选择题必须有4个选项，其中只有1个正确答案
- 解答题需要写出完整的解题过程作为 explanation
- 分值合理分配：选择题4分，填空题4-5分，解答题10-15分
- 只输出 JSON 数组，不要其他内容`
}

// 构建智能组卷 prompt
function buildSmartPaperPrompt(params: SmartPaperParams): string {
  const weakInfo = params.weakKnowledgePoints && params.weakKnowledgePoints.length > 0
    ? `学生薄弱知识点（优先考查）：\n${params.weakKnowledgePoints.map(w => `- ${w.knowledgePoint}（掌握度${Math.round(w.mastery_rate * 100)}%）`).join('\n')}\n\n`
    : ''

  return `你是一位经验丰富的高中${params.subject}教师。请根据以下参数，生成一份完整的高考模拟试卷。

${weakInfo}试卷参数：
1. 科目：${params.subject}，年级：${params.grade}
2. 总分：${params.totalScore} 分，考试时间：${params.timeLimit} 分钟
3. 题型分布：
   - 选择题：${params.choiceCount} 题 × 4 分 = ${params.choiceCount * 4} 分
   - 填空题：${params.fillCount} 题 × 5 分 = ${params.fillCount * 5} 分
   - 解答题：${params.solveCount} 题（共 ${params.totalScore - params.choiceCount * 4 - params.fillCount * 5} 分）
4. 难度分布：
   - 基础题（简单）：${params.basicRatio}%
   - 提升题（中等）：${params.improveRatio}%
   - 挑战题（难）：${params.challengeRatio}%

输出严格的 JSON 格式：
[
  {
    "index": 1,
    "content": "题目内容（完整题干，包含题号）",
    "options": "A. xxx\\nB. xxx\\nC. xxx\\nD. xxx（仅选择题填写）",
    "answer": "正确答案",
    "type": "选择",
    "difficulty": 1,
    "knowledgePoint": "考查的知识点",
    "explanation": "详细解答过程",
    "score": 4
  }
]

注意：
- 题目总数 = ${params.choiceCount + params.fillCount + params.solveCount} 题，总分 = ${params.totalScore} 分
- 严格按照难度比例分配（不一定完全均分，但要接近）
- 解答题可以跨越多个知识点
- 如提供了薄弱知识点，应在 ${params.basicRatio}% 的基础题和 ${params.improveRatio}% 的提升题中优先考查
- 只输出 JSON 数组，不要其他内容`
}

// 清理 LLM 返回的 JSON 中的非法转义字符
function cleanJsonString(text: string): string {
  // 移除 markdown 代码块包裹
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  // 修复非法转义：将 \X（非有效 JSON 转义）替换为 X
  return text.replace(/\\(?!["\\/bfnrtu])/g, '')
}

// 尝试修复被截断的 JSON 数组
function repairTruncatedJson(text: string): string {
  const start = text.indexOf('[')
  if (start === -1) return text
  let depth = 0
  let lastCompleteEnd = -1
  let inString = false
  let escape = false
  for (let i = start; i < text.length; i++) {
    const ch = text[i]
    if (escape) { escape = false; continue }
    if (ch === '\\') { escape = true; continue }
    if (ch === '"') { inString = !inString; continue }
    if (inString) continue
    if (ch === '{') depth++
    if (ch === '}') { depth--; if (depth === 0) lastCompleteEnd = i }
  }
  if (lastCompleteEnd > start) {
    return text.substring(start, lastCompleteEnd + 1) + ']'
  }
  return text.substring(start) + ']'
}

// 调用 AI 生成练习题
export async function generatePracticeQuestions(
  params: GenerateParams,
  config: Config,
  onProgress?: (msg: string) => void
): Promise<GeneratedQuestion[]> {
  onProgress?.('正在生成练习题...')

  const text = await callAI({
    messages: [{ role: 'user', content: buildGeneratePrompt(params) }],
  }, config)

  onProgress?.('正在解析结果...')

  const jsonMatch = text.match(/\[[\s\S]*\]/)
  if (!jsonMatch) throw new Error('未找到有效的 JSON 结果')

  const cleaned = cleanJsonString(jsonMatch[0])
  let raw: any[]
  try {
    raw = JSON.parse(cleaned)
  } catch {
    const repaired = repairTruncatedJson(cleaned)
    raw = JSON.parse(repaired)
  }

  return raw.map((q: any, i: number) => ({
    index: i + 1,
    content: q.content || '',
    options: q.options || '',
    answer: q.answer || '',
    type: q.type || '解答',
    difficulty: q.difficulty || params.difficulty,
    knowledgePoint: q.knowledgePoint || '',
    explanation: q.explanation || '',
    score: q.score || 5,
  }))
}

// 调用 AI 生成智能组卷试卷
export async function generateSmartPaper(
  params: SmartPaperParams,
  config: Config,
  onProgress?: (msg: string) => void
): Promise<SmartPaper> {
  onProgress?.('正在生成试卷...')

  const text = await callAI({
    messages: [{ role: 'user', content: buildSmartPaperPrompt(params) }],
  }, config)

  onProgress?.('正在解析结果...')

  const jsonMatch = text.match(/\[[\s\S]*\]/)
  if (!jsonMatch) throw new Error('未找到有效的 JSON 结果')

  const cleaned = cleanJsonString(jsonMatch[0])
  let raw: any[]
  try {
    raw = JSON.parse(cleaned)
  } catch {
    const repaired = repairTruncatedJson(cleaned)
    raw = JSON.parse(repaired)
  }
  const questions: GeneratedQuestion[] = raw.map((q: any, i: number) => ({
    index: q.index || i + 1,
    content: q.content || '',
    options: q.options || '',
    answer: q.answer || '',
    type: q.type || '解答',
    difficulty: q.difficulty || 2,
    knowledgePoint: q.knowledgePoint || '',
    explanation: q.explanation || '',
    score: q.score || 5,
  }))

  return {
    id: `paper-${Date.now()}`,
    name: `${params.subject}试卷 ${new Date().toLocaleString()}`,
    subject: params.subject,
    grade: params.grade,
    totalScore: params.totalScore,
    timeLimit: params.timeLimit,
    questions,
    createdAt: new Date().toISOString(),
  }
}

// 讲解错题（流式输出）
export async function explainWrongAnswer(
  content: string,
  options: string,
  correctAnswer: string,
  userAnswer: string,
  config: Config,
  onToken: (token: string) => void
): Promise<void> {
  const prompt = `你是一位耐心的高中教师。请详细讲解以下错题。

题目：${content}
${options ? `选项：${options}` : ''}
正确答案：${correctAnswer}
学生答案：${userAnswer}

请从以下几个方面讲解：
1. 分析题目考查的知识点
2. 指出学生可能的错误原因
3. 给出正确的解题思路和完整步骤
4. 总结此类题目的解题技巧

讲解要详细、易懂，适合高中生理解。`

  await streamCallAI(
    '你是一个高中学习助手。请根据题目内容和对话历史回答学生问题。讲解要详细、易懂，适合高中生理解。',
    prompt,
    onToken
  )
}
