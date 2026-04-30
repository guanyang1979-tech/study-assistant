// 用户
export interface User {
  id: number
  name: string
  grade: string
  school: string
  password: string
  created_at: string
}

// 题目
export interface Question {
  id: number
  user_id: number
  subject: string
  chapter: string
  knowledge_point: string
  kp_weight: number
  content: string
  options: string
  answer: string
  type: '选择' | '填空' | '解答'
  difficulty: 1 | 2 | 3
  source: 'exam' | 'practice' | 'ai_generated'
  created_at: string
}

// 试卷
export interface Exam {
  id: number
  user_id: number
  name: string
  date: string
  subject: string
  grade: string
  total_score: number
  score: number
  question_count: number
  image_path: string
  type: string
  created_at: string
}

// 做题记录
export interface Answer {
  id: number
  user_id: number
  question_id: number
  exam_id: number | null
  user_answer: string
  is_correct: number
  time_spent: number
  created_at: string
}

// 错题
export interface WrongQuestion {
  id: number
  user_id: number
  question_id: number
  exam_id: number | null
  wrong_count: number
  last_wrong_at: string
  mastered: number
  created_at: string
  // JOIN fields
  content?: string
  options?: string
  answer?: string
  type?: string
  subject?: string
  knowledge_point?: string
}

// 知识点掌握度
export interface KnowledgeMastery {
  id: number
  user_id: number
  subject: string
  knowledge_point: string
  chapter: string
  weight: number
  total_count: number
  correct_count: number
  mastery_rate: number
  updated_at: string
}

// 生成的试卷
export interface GeneratedPaper {
  id: number
  user_id: number
  name: string
  subject: string
  difficulty_distribution: string
  knowledge_distribution: string
  total_score: number
  time_limit: number
  question_ids: string
  status: string
  score: number
  created_at: string
}

// 学习计划
export interface StudyPlan {
  id: number
  user_id: number
  title: string
  start_date: string
  end_date: string
  tasks: string
  status: string
  created_at: string
}

// 配置
export interface Config {
  provider: 'anthropic' | 'openai'
  apiKey: string
  baseUrl: string
  model: string
  maxTokens: number
  theme: 'light' | 'dark'
  currentUserId?: number
}

// AI 请求/响应
export interface AIRequest {
  type: 'ask' | 'summarize' | 'polish' | 'tag' | 'ocr' | 'generate'
  content?: string
  question?: string
  noteContent?: string
}

export interface AIResponse {
  success: boolean
  content?: string
  error?: string
  tags?: string[]
}

// 附件
export interface Attachment {
  id: string
  name: string
  type: 'image' | 'pdf_page' | 'text'
  data: string       // 图片为 base64，文本为文件内容
  mimeType: string   // 'image/png', 'text/plain' 等
}

// 消息
export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: number
  attachments?: Attachment[]
}

// 科目
export type Subject = '数学' | '语文' | '英语' | '物理' | '化学' | '生命科学' | '思想政治' | '历史' | '地理' | '信息技术'

// 年级
export type Grade = '高一' | '高二' | '高三'
