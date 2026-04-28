// 上海高中全科知识点树（适配沪教版/沪科版教材）
// 三年覆盖：高一基础 → 高二拓展 → 高三综合复习

export interface KnowledgePoint {
  name: string
  weight: number  // 高考权重 0-1
}

export interface Chapter {
  name: string
  grade: '高一' | '高二' | '高三'
  points: KnowledgePoint[]
}

export interface SubjectKnowledge {
  subject: string
  chapters: Chapter[]
}

export const knowledgeTree: SubjectKnowledge[] = [
  // ============================================================
  // 数学
  // ============================================================
  {
    subject: '数学',
    chapters: [
      {
        name: '集合与命题',
        grade: '高一',
        points: [
          { name: '集合的概念与表示', weight: 0.03 },
          { name: '集合间的基本关系', weight: 0.03 },
          { name: '集合的基本运算', weight: 0.04 },
          { name: '充分条件与必要条件', weight: 0.03 },
          { name: '全称量词与存在量词', weight: 0.02 },
        ]
      },
      {
        name: '不等式',
        grade: '高一',
        points: [
          { name: '不等式的基本性质', weight: 0.03 },
          { name: '均值不等式', weight: 0.05 },
          { name: '一元二次不等式', weight: 0.04 },
          { name: '分式不等式', weight: 0.03 },
          { name: '绝对值不等式', weight: 0.03 },
        ]
      },
      {
        name: '函数基本性质',
        grade: '高一',
        points: [
          { name: '函数的概念与定义域', weight: 0.04 },
          { name: '函数的值域', weight: 0.04 },
          { name: '函数的单调性', weight: 0.10 },
          { name: '函数的奇偶性', weight: 0.06 },
          { name: '函数的周期性', weight: 0.04 },
          { name: '二次函数', weight: 0.06 },
        ]
      },
      {
        name: '指数函数与对数函数',
        grade: '高一',
        points: [
          { name: '指数运算法则', weight: 0.04 },
          { name: '指数函数的图象与性质', weight: 0.05 },
          { name: '对数运算法则', weight: 0.04 },
          { name: '对数函数的图象与性质', weight: 0.05 },
          { name: '指数方程与不等式', weight: 0.03 },
          { name: '对数方程与不等式', weight: 0.03 },
        ]
      },
      {
        name: '三角函数',
        grade: '高一',
        points: [
          { name: '弧度制与弧长公式', weight: 0.03 },
          { name: '弧长与扇形面积', weight: 0.11 },
          { name: '任意角的三角函数', weight: 0.05 },
          { name: '同角三角函数关系', weight: 0.18 },
          { name: '诱导公式', weight: 0.08 },
          { name: '正弦函数图象与性质', weight: 0.08 },
          { name: '余弦函数图象与性质', weight: 0.06 },
          { name: '正切函数图象与性质', weight: 0.04 },
          { name: '二倍角公式', weight: 0.07 },
          { name: '辅助角公式', weight: 0.04 },
          { name: '和差化积与积化和差', weight: 0.03 },
        ]
      },
      {
        name: '平面向量',
        grade: '高二',
        points: [
          { name: '向量的概念与表示', weight: 0.03 },
          { name: '向量的加减法', weight: 0.04 },
          { name: '向量的数乘', weight: 0.03 },
          { name: '向量的数量积', weight: 0.06 },
          { name: '向量的坐标运算', weight: 0.05 },
          { name: '向量的应用', weight: 0.04 },
        ]
      },
      {
        name: '数列',
        grade: '高二',
        points: [
          { name: '等差数列', weight: 0.08 },
          { name: '等比数列', weight: 0.08 },
          { name: '数列求和', weight: 0.06 },
          { name: '递推数列', weight: 0.04 },
        ]
      },
      {
        name: '立体几何',
        grade: '高二',
        points: [
          { name: '空间几何体', weight: 0.04 },
          { name: '点线面位置关系', weight: 0.06 },
          { name: '平行关系', weight: 0.05 },
          { name: '垂直关系', weight: 0.07 },
          { name: '空间向量与立体几何', weight: 0.05 },
        ]
      },
      {
        name: '解析几何初步',
        grade: '高二',
        points: [
          { name: '直线的方程', weight: 0.05 },
          { name: '两直线的位置关系', weight: 0.04 },
          { name: '圆的方程', weight: 0.05 },
          { name: '直线与圆的位置关系', weight: 0.04 },
          { name: '椭圆', weight: 0.08 },
          { name: '双曲线', weight: 0.06 },
          { name: '抛物线', weight: 0.06 },
        ]
      },
      {
        name: '排列组合与概率',
        grade: '高二',
        points: [
          { name: '分类计数与分步计数', weight: 0.03 },
          { name: '排列', weight: 0.04 },
          { name: '组合', weight: 0.05 },
          { name: '二项式定理', weight: 0.05 },
          { name: '古典概型', weight: 0.04 },
          { name: '几何概型', weight: 0.03 },
        ]
      },
    ]
  },

  // ============================================================
  // 物理
  // ============================================================
  {
    subject: '物理',
    chapters: [
      {
        name: '运动描述',
        grade: '高一',
        points: [
          { name: '质点与参考系', weight: 0.03 },
          { name: '位移与路程', weight: 0.04 },
          { name: '速度与速率', weight: 0.05 },
          { name: '加速度', weight: 0.08 },
          { name: '匀变速直线运动', weight: 0.10 },
          { name: '自由落体运动', weight: 0.06 },
        ]
      },
      {
        name: '力',
        grade: '高一',
        points: [
          { name: '重力', weight: 0.03 },
          { name: '弹力', weight: 0.05 },
          { name: '摩擦力', weight: 0.07 },
          { name: '力的合成与分解', weight: 0.06 },
          { name: '共点力平衡', weight: 0.08 },
        ]
      },
      {
        name: '牛顿运动定律',
        grade: '高一',
        points: [
          { name: '牛顿第一定律', weight: 0.04 },
          { name: '牛顿第二定律', weight: 0.12 },
          { name: '牛顿第三定律', weight: 0.04 },
          { name: '超重与失重', weight: 0.05 },
        ]
      },
      {
        name: '曲线运动',
        grade: '高一',
        points: [
          { name: '曲线运动的条件', weight: 0.04 },
          { name: '运动的合成与分解', weight: 0.05 },
          { name: '平抛运动', weight: 0.08 },
          { name: '圆周运动', weight: 0.07 },
          { name: '向心力与向心加速度', weight: 0.06 },
        ]
      },
      {
        name: '万有引力',
        grade: '高一',
        points: [
          { name: '开普勒三定律', weight: 0.04 },
          { name: '万有引力定律', weight: 0.08 },
          { name: '天体运动', weight: 0.06 },
          { name: '宇宙速度', weight: 0.03 },
        ]
      },
      {
        name: '电场',
        grade: '高二',
        points: [
          { name: '库仑定律', weight: 0.06 },
          { name: '电场强度', weight: 0.08 },
          { name: '电势与电势差', weight: 0.07 },
          { name: '电容器', weight: 0.05 },
          { name: '带电粒子在电场中的运动', weight: 0.08 },
        ]
      },
      {
        name: '电路',
        grade: '高二',
        points: [
          { name: '电流', weight: 0.04 },
          { name: '电阻', weight: 0.04 },
          { name: '欧姆定律', weight: 0.06 },
          { name: '电功率', weight: 0.05 },
          { name: '串并联电路', weight: 0.05 },
          { name: '闭合电路欧姆定律', weight: 0.07 },
        ]
      },
      {
        name: '磁场',
        grade: '高二',
        points: [
          { name: '磁场的基本概念', weight: 0.04 },
          { name: '磁感应强度', weight: 0.05 },
          { name: '安培力', weight: 0.06 },
          { name: '洛伦兹力', weight: 0.08 },
          { name: '带电粒子在磁场中的运动', weight: 0.07 },
        ]
      },
      {
        name: '电磁感应',
        grade: '高二',
        points: [
          { name: '磁通量', weight: 0.04 },
          { name: '法拉第电磁感应定律', weight: 0.08 },
          { name: '楞次定律', weight: 0.07 },
          { name: '自感与互感', weight: 0.04 },
        ]
      },
    ]
  },

  // ============================================================
  // 化学
  // ============================================================
  {
    subject: '化学',
    chapters: [
      {
        name: '物质分类与化学用语',
        grade: '高一',
        points: [
          { name: '物质的分类', weight: 0.04 },
          { name: '化学式与化合价', weight: 0.03 },
          { name: '化学方程式', weight: 0.04 },
          { name: '物质的量', weight: 0.06 },
        ]
      },
      {
        name: '离子反应',
        grade: '高一',
        points: [
          { name: '电解质与非电解质', weight: 0.04 },
          { name: '电离方程式', weight: 0.03 },
          { name: '离子反应与离子方程式', weight: 0.07 },
          { name: '离子共存', weight: 0.05 },
        ]
      },
      {
        name: '氧化还原反应',
        grade: '高一',
        points: [
          { name: '氧化还原反应的概念', weight: 0.05 },
          { name: '氧化剂与还原剂', weight: 0.06 },
          { name: '氧化还原反应的配平', weight: 0.05 },
          { name: '氧化还原反应的应用', weight: 0.04 },
        ]
      },
      {
        name: '元素周期律',
        grade: '高一',
        points: [
          { name: '原子结构', weight: 0.04 },
          { name: '元素周期表', weight: 0.05 },
          { name: '元素周期律', weight: 0.07 },
          { name: '同周期元素性质递变', weight: 0.05 },
          { name: '同主族元素性质递变', weight: 0.05 },
        ]
      },
      {
        name: '化学键',
        grade: '高一',
        points: [
          { name: '离子键', weight: 0.04 },
          { name: '共价键', weight: 0.05 },
          { name: '分子间作用力', weight: 0.03 },
        ]
      },
      {
        name: '化学反应速率与平衡',
        grade: '高二',
        points: [
          { name: '化学反应速率', weight: 0.05 },
          { name: '影响反应速率的因素', weight: 0.04 },
          { name: '化学平衡', weight: 0.08 },
          { name: '平衡移动原理', weight: 0.07 },
          { name: '等效平衡', weight: 0.04 },
        ]
      },
      {
        name: '电化学',
        grade: '高二',
        points: [
          { name: '原电池', weight: 0.06 },
          { name: '化学电源', weight: 0.04 },
          { name: '电解池', weight: 0.07 },
          { name: '电镀与精炼', weight: 0.03 },
        ]
      },
      {
        name: '有机化学基础',
        grade: '高二',
        points: [
          { name: '有机物概述', weight: 0.03 },
          { name: '烷烃', weight: 0.04 },
          { name: '烯烃与炔烃', weight: 0.05 },
          { name: '苯及其同系物', weight: 0.04 },
          { name: '醇与酚', weight: 0.04 },
          { name: '醛与酮', weight: 0.04 },
          { name: '羧酸与酯', weight: 0.05 },
          { name: '糖类油脂蛋白质', weight: 0.03 },
        ]
      },
    ]
  },

  // ============================================================
  // 语文
  // ============================================================
  {
    subject: '语文',
    chapters: [
      {
        name: '文言文阅读',
        grade: '高一',
        points: [
          { name: '常见文言实词', weight: 0.08 },
          { name: '常见文言虚词', weight: 0.06 },
          { name: '文言句式', weight: 0.05 },
          { name: '文言文翻译', weight: 0.07 },
          { name: '文言文内容理解', weight: 0.06 },
        ]
      },
      {
        name: '现代文阅读',
        grade: '高一',
        points: [
          { name: '论述类文本阅读', weight: 0.07 },
          { name: '文学类文本阅读', weight: 0.08 },
          { name: '实用类文本阅读', weight: 0.06 },
          { name: '信息筛选与整合', weight: 0.05 },
        ]
      },
      {
        name: '诗歌鉴赏',
        grade: '高二',
        points: [
          { name: '古代诗歌形象', weight: 0.05 },
          { name: '古代诗歌语言', weight: 0.04 },
          { name: '古代诗歌表达技巧', weight: 0.06 },
          { name: '古代诗歌思想情感', weight: 0.05 },
        ]
      },
      {
        name: '写作',
        grade: '高一',
        points: [
          { name: '记叙文写作', weight: 0.08 },
          { name: '议论文写作', weight: 0.10 },
          { name: '审题与立意', weight: 0.06 },
          { name: '文章结构', weight: 0.04 },
          { name: '素材运用', weight: 0.03 },
        ]
      },
    ]
  },

  // ============================================================
  // 英语
  // ============================================================
  {
    subject: '英语',
    chapters: [
      {
        name: '语法',
        grade: '高一',
        points: [
          { name: '时态与语态', weight: 0.08 },
          { name: '从句（定语/名词性/状语）', weight: 0.10 },
          { name: '非谓语动词', weight: 0.07 },
          { name: '虚拟语气', weight: 0.05 },
          { name: '特殊句式', weight: 0.04 },
        ]
      },
      {
        name: '阅读理解',
        grade: '高一',
        points: [
          { name: '细节理解', weight: 0.08 },
          { name: '主旨大意', weight: 0.06 },
          { name: '推理判断', weight: 0.07 },
          { name: '词义猜测', weight: 0.04 },
        ]
      },
      {
        name: '完形填空',
        grade: '高二',
        points: [
          { name: '上下文逻辑', weight: 0.06 },
          { name: '词汇辨析', weight: 0.05 },
          { name: '固定搭配', weight: 0.04 },
        ]
      },
      {
        name: '写作',
        grade: '高一',
        points: [
          { name: '应用文写作', weight: 0.06 },
          { name: '读后续写', weight: 0.07 },
          { name: '高级词汇与句型', weight: 0.04 },
        ]
      },
    ]
  },

  // ============================================================
  // 生命科学
  // ============================================================
  {
    subject: '生命科学',
    chapters: [
      {
        name: '细胞结构与功能',
        grade: '高一',
        points: [
          { name: '细胞膜', weight: 0.06 },
          { name: '细胞器', weight: 0.07 },
          { name: '细胞核', weight: 0.05 },
          { name: '物质跨膜运输', weight: 0.06 },
        ]
      },
      {
        name: '新陈代谢',
        grade: '高一',
        points: [
          { name: '酶', weight: 0.06 },
          { name: 'ATP', weight: 0.04 },
          { name: '光合作用', weight: 0.08 },
          { name: '细胞呼吸', weight: 0.08 },
        ]
      },
      {
        name: '遗传基础',
        grade: '高一',
        points: [
          { name: 'DNA的结构与复制', weight: 0.07 },
          { name: '基因的表达', weight: 0.06 },
          { name: '孟德尔遗传定律', weight: 0.08 },
        ]
      },
      {
        name: '遗传与变异',
        grade: '高二',
        points: [
          { name: '基因突变', weight: 0.05 },
          { name: '基因重组', weight: 0.04 },
          { name: '染色体变异', weight: 0.05 },
          { name: '人类遗传病', weight: 0.04 },
        ]
      },
      {
        name: '生态学',
        grade: '高二',
        points: [
          { name: '种群', weight: 0.04 },
          { name: '群落', weight: 0.04 },
          { name: '生态系统', weight: 0.06 },
          { name: '生物多样性', weight: 0.03 },
        ]
      },
    ]
  },

  // ============================================================
  // 思想政治
  // ============================================================
  {
    subject: '思想政治',
    chapters: [
      {
        name: '经济生活',
        grade: '高一',
        points: [
          { name: '货币与价格', weight: 0.06 },
          { name: '消费', weight: 0.04 },
          { name: '生产与经营', weight: 0.06 },
          { name: '收入与分配', weight: 0.05 },
          { name: '市场经济', weight: 0.05 },
        ]
      },
      {
        name: '政治生活',
        grade: '高二',
        points: [
          { name: '公民的政治参与', weight: 0.05 },
          { name: '政府', weight: 0.05 },
          { name: '人民代表大会制度', weight: 0.06 },
          { name: '政党制度', weight: 0.05 },
          { name: '民族与宗教', weight: 0.03 },
        ]
      },
      {
        name: '文化生活',
        grade: '高二',
        points: [
          { name: '文化的作用', weight: 0.04 },
          { name: '文化的继承与发展', weight: 0.04 },
          { name: '中华文化与民族精神', weight: 0.04 },
          { name: '文化建设', weight: 0.03 },
        ]
      },
    ]
  },

  // ============================================================
  // 历史
  // ============================================================
  {
    subject: '历史',
    chapters: [
      {
        name: '中国史',
        grade: '高一',
        points: [
          { name: '古代政治制度', weight: 0.06 },
          { name: '古代经济', weight: 0.05 },
          { name: '古代思想文化', weight: 0.05 },
          { name: '近代侵略与抗争', weight: 0.07 },
          { name: '近代民主革命', weight: 0.06 },
        ]
      },
      {
        name: '世界史',
        grade: '高二',
        points: [
          { name: '古代文明', weight: 0.04 },
          { name: '资本主义兴起', weight: 0.06 },
          { name: '资产阶级革命', weight: 0.06 },
          { name: '两次世界大战', weight: 0.07 },
          { name: '冷战与多极化', weight: 0.05 },
        ]
      },
    ]
  },

  // ============================================================
  // 地理
  // ============================================================
  {
    subject: '地理',
    chapters: [
      {
        name: '自然地理',
        grade: '高一',
        points: [
          { name: '地球与地图', weight: 0.05 },
          { name: '大气', weight: 0.07 },
          { name: '水循环', weight: 0.06 },
          { name: '地表形态', weight: 0.05 },
          { name: '自然灾害', weight: 0.04 },
        ]
      },
      {
        name: '人文地理',
        grade: '高二',
        points: [
          { name: '人口', weight: 0.05 },
          { name: '城市', weight: 0.05 },
          { name: '农业', weight: 0.06 },
          { name: '工业', weight: 0.06 },
          { name: '交通', weight: 0.04 },
        ]
      },
      {
        name: '区域地理',
        grade: '高二',
        points: [
          { name: '中国地理', weight: 0.06 },
          { name: '世界地理', weight: 0.05 },
          { name: '区域可持续发展', weight: 0.05 },
        ]
      },
    ]
  },

  // ============================================================
  // 信息技术
  // ============================================================
  {
    subject: '信息技术',
    chapters: [
      {
        name: '计算机基础',
        grade: '高一',
        points: [
          { name: '计算机发展与分类', weight: 0.03 },
          { name: '数据与信息', weight: 0.04 },
          { name: '数制与编码', weight: 0.05 },
          { name: '计算机硬件与软件', weight: 0.04 },
        ]
      },
      {
        name: '操作系统',
        grade: '高一',
        points: [
          { name: '操作系统基本概念', weight: 0.03 },
          { name: '文件管理', weight: 0.04 },
          { name: '进程管理', weight: 0.03 },
        ]
      },
      {
        name: '算法与程序设计',
        grade: '高一',
        points: [
          { name: '算法的基本概念', weight: 0.06 },
          { name: '流程图与伪代码', weight: 0.05 },
          { name: '顺序结构', weight: 0.04 },
          { name: '选择结构', weight: 0.05 },
          { name: '循环结构', weight: 0.06 },
          { name: 'Python 基础语法', weight: 0.07 },
          { name: '函数与模块', weight: 0.05 },
          { name: '列表与字典', weight: 0.05 },
        ]
      },
      {
        name: '数据处理与分析',
        grade: '高二',
        points: [
          { name: '数据采集与存储', weight: 0.04 },
          { name: '数据清洗与预处理', weight: 0.05 },
          { name: '数据分析方法', weight: 0.06 },
          { name: '数据可视化', weight: 0.05 },
        ]
      },
      {
        name: '人工智能基础',
        grade: '高二',
        points: [
          { name: '人工智能概述', weight: 0.04 },
          { name: '机器学习基本概念', weight: 0.06 },
          { name: '神经网络入门', weight: 0.05 },
          { name: 'AI 应用与伦理', weight: 0.04 },
        ]
      },
      {
        name: '网络与信息安全',
        grade: '高二',
        points: [
          { name: '计算机网络基础', weight: 0.05 },
          { name: 'Internet 服务', weight: 0.04 },
          { name: '网络安全', weight: 0.05 },
          { name: '信息安全与隐私保护', weight: 0.04 },
        ]
      },
    ]
  },
]

// 获取某科目所有知识点（展平）
export function getKnowledgePointsBySubject(subject: string): (KnowledgePoint & { chapter: string; grade: string })[] {
  const subjectData = knowledgeTree.find(s => s.subject === subject)
  if (!subjectData) return []

  const points: (KnowledgePoint & { chapter: string; grade: string })[] = []
  for (const chapter of subjectData.chapters) {
    for (const point of chapter.points) {
      points.push({ ...point, chapter: chapter.name, grade: chapter.grade })
    }
  }
  return points
}

// 获取所有科目名称
export function getAllSubjects(): string[] {
  return knowledgeTree.map(s => s.subject)
}

// 根据题目内容匹配可能的知识点（简单关键词匹配）
export function matchKnowledgePoints(subject: string, content: string): string[] {
  const points = getKnowledgePointsBySubject(subject)
  const matched: string[] = []

  for (const point of points) {
    // 从知识点名称提取关键词
    const keywords = point.name.split(/[（(]/)[0].split('').length > 2
      ? [point.name.split(/[（(]/)[0]]
      : [point.name]

    for (const keyword of keywords) {
      if (content.includes(keyword) || keyword.includes(content.substring(0, 4))) {
        matched.push(point.name)
        break
      }
    }
  }

  return matched
}
