// 看板数据聚合服务

export interface DashboardStats {
  examCount: number
  questionCount: number
  wrongCount: number
  masteredCount: number
  avgMastery: number
}

export interface ScoreTrend {
  name: string
  date: string
  subject: string
  score: number
  total_score: number
}

export interface RadarItem {
  subject: string
  knowledge_point: string
  mastery_rate: number
  weight: number
}

export interface WrongDist {
  subject: string
  count: number
}

export interface KpWrongDist {
  knowledge_point: string
  subject: string
  count: number
}

export async function getDashboardStats(userId: number): Promise<DashboardStats> {
  return window.electronAPI.getDashboardStats(userId)
}

export async function getScoreTrend(userId: number): Promise<ScoreTrend[]> {
  return window.electronAPI.getScoreTrend(userId)
}

export async function getRadarData(userId: number, subject?: string): Promise<RadarItem[]> {
  return window.electronAPI.getRadarData({ userId, subject })
}

export async function getWrongDistribution(userId: number): Promise<WrongDist[]> {
  return window.electronAPI.getWrongDistribution(userId)
}

export async function getKpWrongDistribution(userId: number, subject?: string): Promise<KpWrongDist[]> {
  return window.electronAPI.getKpWrongDistribution({ userId, subject })
}
