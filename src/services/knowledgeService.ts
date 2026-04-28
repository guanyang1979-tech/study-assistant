import type { Config } from '../types'
import { callAI } from './aiService'
import { knowledgeTree, getKnowledgePointsBySubject } from '../data/knowledgeTree'

// 知识点匹配结果
export interface KnowledgeMatch {
  knowledgePoint: string
  chapter: string
  weight: number
  confidence: number  // 0-1 匹配置信度
}

// 使用 AI 匹配题目知识点
export async function matchKnowledgeWithAI(
  subject: string,
  questionContent: string,
  config: Config
): Promise<KnowledgeMatch[]> {
  const points = getKnowledgePointsBySubject(subject)
  if (points.length === 0) return []

  // 构建知识点列表供 AI 选择
  const kpList = points.map(p => `- ${p.name}（${p.chapter}，权重${p.weight}）`).join('\n')

  const prompt = `你是一个${subject}学科专家。请分析以下题目，判断它考查的知识点。

题目内容：
${questionContent}

可选知识点列表：
${kpList}

请从上面的列表中选择最匹配的 1-3 个知识点，输出 JSON 格式：
[{"knowledgePoint": "知识点名称", "confidence": 0.9}]

注意：
- 只从列表中选择，不要创造新的知识点
- confidence 表示匹配置信度（0-1）
- 只输出 JSON，不要其他内容`

  try {
    const text = await callAI({
      messages: [{ role: 'user', content: prompt }],
      maxTokens: 1024,
    }, config)

    const jsonMatch = text.match(/\[[\s\S]*\]/)
    if (!jsonMatch) return fallbackMatch(subject, questionContent)

    const matches = JSON.parse(jsonMatch[0])
    const pointMap = new Map(points.map(p => [p.name, p]))

    return matches
      .filter((m: any) => pointMap.has(m.knowledgePoint))
      .map((m: any) => {
        const point = pointMap.get(m.knowledgePoint)!
        return {
          knowledgePoint: m.knowledgePoint,
          chapter: point.chapter,
          weight: point.weight,
          confidence: Math.min(1, Math.max(0, m.confidence || 0.5)),
        }
      })
  } catch {
    return fallbackMatch(subject, questionContent)
  }
}

// 降级：基于关键词的简单匹配
function fallbackMatch(subject: string, content: string): KnowledgeMatch[] {
  const points = getKnowledgePointsBySubject(subject)
  const matches: KnowledgeMatch[] = []

  for (const point of points) {
    const keywords = point.name.split(/[（(]/)[0]
    if (content.includes(keywords) || keywords.length > 2 && content.includes(keywords.substring(0, 4))) {
      matches.push({
        knowledgePoint: point.name,
        chapter: point.chapter,
        weight: point.weight,
        confidence: 0.4,
      })
    }
  }

  return matches.slice(0, 3)
}

// 批量匹配多道题目
export async function batchMatchKnowledge(
  subject: string,
  questions: { content: string }[],
  config: Config,
  onProgress?: (current: number, total: number) => void
): Promise<KnowledgeMatch[][]> {
  const results: KnowledgeMatch[][] = []

  for (let i = 0; i < questions.length; i++) {
    onProgress?.(i + 1, questions.length)
    const matches = await matchKnowledgeWithAI(subject, questions[i].content, config)
    results.push(matches)
  }

  return results
}
