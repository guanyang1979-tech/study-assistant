import { useEffect, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import { useAppStore } from '../stores'
import { getScoreTrend, getRadarData, getWrongDistribution, getKpWrongDistribution } from '../services/dashboardService'
import Select from '../components/Select'
import { getThemeStyles } from '../styles/theme'
import type { ScoreTrend, RadarItem, WrongDist, KpWrongDist } from '../services/dashboardService'
import type { Subject } from '../types'

export default function DataDashboardPage() {
  const { currentUser, theme } = useAppStore()
  const { bgColor, cardStyle, inputStyle, textColor, textColorSecondary, textColorMuted, textColorFaint } = getThemeStyles(theme === 'dark')
  const [scoreTrend, setScoreTrend] = useState<ScoreTrend[]>([])
  const [radarData, setRadarData] = useState<RadarItem[]>([])
  const [wrongDist, setWrongDist] = useState<WrongDist[]>([])
  const [kpWrongDist, setKpWrongDist] = useState<KpWrongDist[]>([])
  const [filterSubject, setFilterSubject] = useState<Subject | ''>('')

  const subjects: Subject[] = ['数学', '语文', '英语', '物理', '化学', '生命科学', '思想政治', '历史', '地理', '信息技术']

  useEffect(() => {
    if (!currentUser) return
    loadData()
  }, [currentUser, filterSubject])

  async function loadData() {
    if (!currentUser) return
    const [trend, radar, wrong, kpWrong] = await Promise.all([
      getScoreTrend(currentUser.id),
      getRadarData(currentUser.id, filterSubject || undefined),
      getWrongDistribution(currentUser.id),
      getKpWrongDistribution(currentUser.id, filterSubject || undefined),
    ])
    setScoreTrend(trend)
    setRadarData(radar)
    setWrongDist(wrong)
    setKpWrongDist(kpWrong)
  }

  const textColorChart = theme === 'dark' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.5)'
  const borderColorChart = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)'
  const bgColorTooltip = theme === 'dark' ? 'rgba(17,17,24,0.9)' : 'rgba(255,255,255,0.95)'
  const textColorTooltip = theme === 'dark' ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.7)'

  const scoreTrendOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: bgColorTooltip,
      borderColor: borderColorChart,
      textStyle: { color: textColorTooltip, fontSize: 12 },
      formatter: (params: any) => {
        const p = params[0]
        return `${p.name}<br/>${p.seriesName}: ${p.value}分`
      }
    },
    legend: {
      data: [...new Set(scoreTrend.map(s => s.subject))],
      bottom: 0,
      textStyle: { fontSize: 11, color: textColorChart }
    },
    grid: { top: 20, right: 20, bottom: 40, left: 50 },
    xAxis: {
      type: 'category',
      data: scoreTrend.map(s => s.date),
      axisLabel: { fontSize: 10, color: textColorChart },
      axisLine: { lineStyle: { color: borderColorChart } },
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 10, color: textColorChart },
      splitLine: { lineStyle: { color: borderColorChart } },
    },
    series: (() => {
      const subjects = [...new Set(scoreTrend.map(s => s.subject))]
      const colors = ['#3b82f6', '#f97316', '#22c55e', '#ef4444', '#a855f7', '#06b6d4']
      return subjects.map((subject, i) => ({
        name: subject,
        type: 'line' as const,
        smooth: true,
        data: scoreTrend.filter(s => s.subject === subject).map(s => s.score),
        lineStyle: { color: colors[i % colors.length], width: 2 },
        itemStyle: { color: colors[i % colors.length], borderWidth: 2 },
      }))
    })()
  }

  const radarOption = {
    backgroundColor: 'transparent',
    tooltip: {},
    radar: {
      indicator: radarData.map(r => ({
        name: r.knowledge_point.length > 6 ? r.knowledge_point.substring(0, 6) + '...' : r.knowledge_point,
        max: 100,
      })),
      radius: '65%',
      axisName: { fontSize: 10, color: textColorChart },
      axisLine: { lineStyle: { color: borderColorChart } },
      splitLine: { lineStyle: { color: borderColorChart } },
      splitArea: { areaStyle: { color: ['transparent'] } },
    },
    series: [{
      type: 'radar',
      data: [{
        value: radarData.map(r => Math.round(r.mastery_rate * 100)),
        name: '掌握度',
        areaStyle: { color: 'rgba(59, 130, 246, 0.15)' },
        lineStyle: { color: '#3b82f6', width: 2 },
        itemStyle: { color: '#3b82f6' },
      }]
    }]
  }

  const wrongDistOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: bgColorTooltip,
      borderColor: borderColorChart,
      textStyle: { color: textColorTooltip, fontSize: 12 },
    },
    grid: { top: 20, right: 20, bottom: 30, left: 50 },
    xAxis: {
      type: 'category',
      data: wrongDist.map(w => w.subject),
      axisLabel: { fontSize: 10, color: textColorChart },
      axisLine: { lineStyle: { color: borderColorChart } },
    },
    yAxis: {
      type: 'value',
      axisLabel: { fontSize: 10, color: textColorChart },
      splitLine: { lineStyle: { color: borderColorChart } },
    },
    series: [{
      type: 'bar',
      data: wrongDist.map(w => w.count),
      itemStyle: {
        color: (params: any) => {
          const colors = ['#f97316', '#ef4444', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#ec4899', '#06b6d4', '#64748b']
          return colors[params.dataIndex % colors.length]
        },
        borderRadius: [4, 4, 0, 0],
      },
      barMaxWidth: 40,
    }]
  }

  const kpWrongOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      backgroundColor: bgColorTooltip,
      borderColor: borderColorChart,
      textStyle: { color: textColorTooltip, fontSize: 12 },
    },
    grid: { top: 10, right: 40, bottom: 10, left: 120 },
    xAxis: {
      type: 'value',
      axisLabel: { fontSize: 10, color: textColorChart },
      splitLine: { lineStyle: { color: borderColorChart } },
    },
    yAxis: {
      type: 'category',
      data: kpWrongDist.map(k => k.knowledge_point.length > 10 ? k.knowledge_point.substring(0, 10) + '...' : k.knowledge_point).reverse(),
      axisLabel: { fontSize: 10, color: textColorChart },
      axisLine: { lineStyle: { color: borderColorChart } },
    },
    series: [{
      type: 'bar',
      data: kpWrongDist.map(k => k.count).reverse(),
      itemStyle: { color: '#f97316', borderRadius: [0, 4, 4, 0] },
      barMaxWidth: 20,
    }]
  }

  const hasData = scoreTrend.length > 0 || radarData.length > 0 || wrongDist.length > 0

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-extralight tracking-wide" style={{ color: textColor }}>数据看板</h1>
          <p className="text-xs mt-1" style={{ color: textColorMuted }}>可视化学习进度与薄弱环节分析</p>
        </div>
        <Select isDark={theme === 'dark'}
          value={filterSubject}
          onChange={(v) => setFilterSubject(v as Subject | '')}
          options={[{ label: '全部科目', value: '' }, ...subjects.map(s => ({ label: s, value: s }))]}
          className="w-32"
          style={inputStyle}
        />
      </div>

      {!hasData ? (
        <div className="rounded-xl p-12 text-center" style={cardStyle}>
          <svg className="w-12 h-12 mx-auto mb-3" style={{ color: textColorFaint }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
          <p className="text-sm" style={{ color: textColorMuted }}>暂无数据</p>
          <p className="text-xs mt-1" style={{ color: textColorFaint }}>录入试卷并完成做题后，数据看板将自动更新</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4">
          <div className="rounded-xl p-5" style={cardStyle}>
            <h2 className="text-sm font-medium mb-3" style={{ color: textColorSecondary }}>成绩趋势</h2>
            {scoreTrend.length > 0 ? (
              <ReactECharts option={scoreTrendOption} style={{ height: 280 }} />
            ) : (
              <div className="h-[280px] flex items-center justify-center text-sm" style={{ color: textColorFaint }}>暂无考试数据</div>
            )}
          </div>

          <div className="rounded-xl p-5" style={cardStyle}>
            <h2 className="text-sm font-medium mb-3" style={{ color: textColorSecondary }}>知识点掌握度</h2>
            {radarData.length > 0 ? (
              <ReactECharts option={radarOption} style={{ height: 280 }} />
            ) : (
              <div className="h-[280px] flex items-center justify-center text-sm" style={{ color: textColorFaint }}>暂无知识点数据</div>
            )}
          </div>

          <div className="rounded-xl p-5" style={cardStyle}>
            <h2 className="text-sm font-medium mb-3" style={{ color: textColorSecondary }}>错题科目分布</h2>
            {wrongDist.length > 0 ? (
              <ReactECharts option={wrongDistOption} style={{ height: 280 }} />
            ) : (
              <div className="h-[280px] flex items-center justify-center text-sm" style={{ color: textColorFaint }}>暂无错题数据</div>
            )}
          </div>

          <div className="rounded-xl p-5" style={cardStyle}>
            <h2 className="text-sm font-medium mb-3" style={{ color: textColorSecondary }}>薄弱知识点 Top 10</h2>
            {kpWrongDist.length > 0 ? (
              <ReactECharts option={kpWrongOption} style={{ height: 280 }} />
            ) : (
              <div className="h-[280px] flex items-center justify-center text-sm" style={{ color: textColorFaint }}>暂无错题数据</div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
