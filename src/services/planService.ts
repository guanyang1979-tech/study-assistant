import type { Config } from '../types'
import { callAI } from './aiService'

// 学习任务
export interface StudyTask {
  id: string
  date: string       // YYYY-MM-DD
  title: string
  description: string
  subject: string
  knowledgePoint: string
  type: '复习' | '练习' | '测验' | '总结'
  completed: boolean
  duration: number   // 预计分钟
}

// 学习计划
export interface StudyPlanData {
  title: string
  startDate: string
  endDate: string
  tasks: StudyTask[]
}

// 生成学习计划的 prompt
function buildPlanPrompt(weakPoints: { subject: string; knowledge_point: string; chapter: string; mastery_rate: number; weight: number }[]): string {
  const kpList = weakPoints.map(wp =>
    `- [${wp.subject}] ${wp.knowledge_point}（${wp.chapter}，掌握度${Math.round(wp.mastery_rate * 100)}%，权重${wp.weight}）`
  ).join('\n')

  return `你是一位经验丰富的高中学习规划师。请根据学生以下薄弱知识点，生成一个为期7天的针对性学习计划。

薄弱知识点：
${kpList}

要求：
1. 计划周期：7天（从明天开始）
2. 每天安排 2-3 个学习任务，每个任务 30-60 分钟
3. 任务类型包括：复习、练习、测验、总结
4. 优先安排权重高、掌握度低的知识点
5. 同一知识点分散到多天，间隔复习效果更好
6. 最后一天安排综合测验和总结

输出严格的 JSON 格式：
{
  "title": "计划标题（如：函数与三角函数强化计划）",
  "tasks": [
    {
      "date": "YYYY-MM-DD",
      "title": "任务标题",
      "description": "具体学习内容描述",
      "subject": "科目",
      "knowledgePoint": "知识点名称",
      "type": "复习",
      "duration": 45
    }
  ]
}

注意：
- 日期必须是有效的 YYYY-MM-DD 格式
- type 只能是：复习、练习、测验、总结
- 只输出 JSON，不要其他内容`
}

// 调用 AI 生成学习计划
export async function generateStudyPlan(
  weakPoints: { subject: string; knowledge_point: string; chapter: string; mastery_rate: number; weight: number }[],
  config: Config,
  onProgress?: (msg: string) => void
): Promise<StudyPlanData> {
  onProgress?.('正在分析薄弱环节...')
  onProgress?.('正在生成学习计划...')

  const text = await callAI({
    messages: [{ role: 'user', content: buildPlanPrompt(weakPoints) }],
    maxTokens: 4096,
  }, config)

  const jsonMatch = text.match(/\{[\s\S]*\}/)
  if (!jsonMatch) throw new Error('未找到有效的 JSON 结果')

  const parsed = JSON.parse(jsonMatch[0])

  // 计算日期范围
  const tasks: StudyTask[] = (parsed.tasks || []).map((t: any, i: number) => ({
    id: `task-${Date.now()}-${i}`,
    date: t.date || '',
    title: t.title || '',
    description: t.description || '',
    subject: t.subject || '',
    knowledgePoint: t.knowledgePoint || '',
    type: t.type || '复习',
    completed: false,
    duration: t.duration || 30,
  }))

  const dates = tasks.map(t => t.date).filter(Boolean).sort()

  return {
    title: parsed.title || '学习计划',
    startDate: dates[0] || new Date().toISOString().split('T')[0],
    endDate: dates[dates.length - 1] || new Date().toISOString().split('T')[0],
    tasks,
  }
}

