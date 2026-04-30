import path from 'path'
import fs from 'fs'
import crypto from 'crypto'
import { app, BrowserWindow, ipcMain, dialog, shell, Menu } from 'electron'
import initSqlJs, { Database } from 'sql.js'

// ============================================================
// 密码安全工具
// ============================================================

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex')
  return `${salt}:${hash}`
}

function verifyPassword(password: string, stored: string): boolean {
  if (!stored) return true // 未设置密码，直接通过
  // 检查是否是哈希格式（包含冒号分隔符）
  const [salt, hash] = stored.split(':')
  if (salt && hash && salt.length === 32 && hash.length === 128) {
    // 哈希格式验证
    const verifyHash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex')
    return hash === verifyHash
  }
  // 旧版明文密码验证（兼容）
  return stored === password
}

let mainWindow: BrowserWindow | null = null
let db: Database | null = null

// ============================================================
// 数据库
// ============================================================

function getDbPath(): string {
  return path.join(app.getPath('userData'), 'study-assistant.db')
}

async function initDatabase() {
  const SQL = await initSqlJs()
  const dbPath = getDbPath()

  if (fs.existsSync(dbPath)) {
    const buffer = fs.readFileSync(dbPath)
    db = new SQL.Database(buffer)
  } else {
    db = new SQL.Database()
  }

  // 用户表
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      grade TEXT NOT NULL DEFAULT '高一',
      school TEXT DEFAULT '',
      password TEXT DEFAULT '',
      created_at TEXT DEFAULT (datetime('now','localtime'))
    )
  `)

  // 迁移：为已有数据库添加 password 列
  try {
    db.run(`ALTER TABLE users ADD COLUMN password TEXT DEFAULT ''`)
  } catch (_e) {
    // 列已存在则忽略
  }

  // 迁移：添加登录失败锁定字段
  try {
    db.run(`ALTER TABLE users ADD COLUMN login_attempts INTEGER DEFAULT 0`)
  } catch (_e) {}
  try {
    db.run(`ALTER TABLE users ADD COLUMN login_locked_until TEXT DEFAULT ''`)
  } catch (_e) {}

  // 题目表
  db.run(`
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      chapter TEXT DEFAULT '',
      knowledge_point TEXT DEFAULT '',
      kp_weight REAL DEFAULT 0,
      content TEXT NOT NULL,
      options TEXT DEFAULT '',
      answer TEXT DEFAULT '',
      type TEXT NOT NULL DEFAULT '选择',
      difficulty INTEGER DEFAULT 1,
      source TEXT DEFAULT 'exam',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `)

  // 试卷表
  db.run(`
    CREATE TABLE IF NOT EXISTS exams (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      date TEXT NOT NULL,
      subject TEXT NOT NULL,
      grade TEXT DEFAULT '',
      total_score REAL DEFAULT 0,
      score REAL DEFAULT 0,
      question_count INTEGER DEFAULT 0,
      image_path TEXT DEFAULT '',
      type TEXT DEFAULT '校考',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `)

  // 做题记录表
  db.run(`
    CREATE TABLE IF NOT EXISTS answers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      exam_id INTEGER,
      user_answer TEXT DEFAULT '',
      is_correct INTEGER DEFAULT 0,
      time_spent INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (question_id) REFERENCES questions(id),
      FOREIGN KEY (exam_id) REFERENCES exams(id)
    )
  `)

  // 错题表
  db.run(`
    CREATE TABLE IF NOT EXISTS wrong_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      question_id INTEGER NOT NULL,
      exam_id INTEGER,
      wrong_count INTEGER DEFAULT 1,
      last_wrong_at TEXT DEFAULT (datetime('now','localtime')),
      mastered INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      FOREIGN KEY (question_id) REFERENCES questions(id),
      FOREIGN KEY (exam_id) REFERENCES exams(id)
    )
  `)

  // 知识点掌握度表
  db.run(`
    CREATE TABLE IF NOT EXISTS knowledge_mastery (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      subject TEXT NOT NULL,
      knowledge_point TEXT NOT NULL,
      chapter TEXT DEFAULT '',
      weight REAL DEFAULT 0,
      total_count INTEGER DEFAULT 0,
      correct_count INTEGER DEFAULT 0,
      mastery_rate REAL DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id),
      UNIQUE(user_id, subject, knowledge_point)
    )
  `)

  // 智能组卷表
  db.run(`
    CREATE TABLE IF NOT EXISTS generated_papers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      name TEXT NOT NULL,
      subject TEXT NOT NULL,
      grade TEXT DEFAULT '高一',
      total_score REAL DEFAULT 150,
      time_limit INTEGER DEFAULT 120,
      question_count INTEGER DEFAULT 0,
      questions_json TEXT DEFAULT '[]',
      status TEXT DEFAULT 'draft',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `)


  // 学习计划表
  db.run(`
    CREATE TABLE IF NOT EXISTS study_plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      title TEXT NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      tasks TEXT DEFAULT '[]',
      status TEXT DEFAULT '进行中',
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `)

  // 配置表
  db.run(`
    CREATE TABLE IF NOT EXISTS app_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    )
  `)

  // 聊天历史表
  db.run(`
    CREATE TABLE IF NOT EXISTS chat_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp INTEGER NOT NULL,
      created_at TEXT DEFAULT (datetime('now','localtime')),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `)

  saveDb()
  console.log('[DB] Database initialized at', dbPath)
}

function saveDb() {
  if (!db) return
  const data = db.export()
  const buffer = Buffer.from(data)
  fs.writeFileSync(getDbPath(), buffer)
}

// sql.js helper: query rows
function queryAll(sql: string, params: any[] = []): any[] {
  if (!db) return []
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  const rows: any[] = []
  while (stmt.step()) {
    rows.push(stmt.getAsObject())
  }
  stmt.free()
  return rows
}

function queryOne(sql: string, params: any[] = []): any | null {
  if (!db) return null
  const stmt = db.prepare(sql)
  if (params.length > 0) stmt.bind(params)
  let row: any = null
  if (stmt.step()) {
    row = stmt.getAsObject()
  }
  stmt.free()
  return row
}

function runSql(sql: string, params: any[] = []): { changes: number; lastId: number } {
  if (!db) return { changes: 0, lastId: 0 }
  db.run(sql, params)
  const changes = db.getRowsModified()
  const lastIdRow = queryOne('SELECT last_insert_rowid() as id')
  saveDb()
  return { changes, lastId: lastIdRow?.id || 0 }
}

// ============================================================
// 配置
// ============================================================

const defaultConfig = {
  provider: 'openai',
  apiKey: '',
  baseUrl: '',
  model: '',
  maxTokens: 4096,
  theme: 'light'
}

function loadConfig(): any {
  const row = queryOne('SELECT value FROM app_config WHERE key = ?', ['config'])
  if (row) {
    try { return { ...defaultConfig, ...JSON.parse(row.value as string) } } catch {}
  }
  return { ...defaultConfig }
}

function saveConfig(config: any) {
  runSql('INSERT OR REPLACE INTO app_config (key, value) VALUES (?, ?)', ['config', JSON.stringify(config)])
}

// ============================================================
// 联网搜索
// ============================================================

interface SearchResult {
  title: string
  snippet: string
  url: string
}

async function searchWeb(query: string): Promise<SearchResult[]> {
  const encoded = encodeURIComponent(query)
  const url = `https://html.duckduckgo.com/html/?q=${encoded}`

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 10000)

  try {
  const resp = await fetch(url, {
    signal: controller.signal,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml',
      'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
    },
  })

  if (!resp.ok) throw new Error(`搜索请求失败: ${resp.status}`)

  const html = await resp.text()
  const results: SearchResult[] = []

  // 解析 DuckDuckGo HTML 结果
  const resultRegex = /<a[^>]+class="result__a"[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi
  let match: RegExpExecArray | null

  while ((match = resultRegex.exec(html)) !== null && results.length < 8) {
    const rawUrl = match[1]
    const title = match[2].replace(/<[^>]+>/g, '').trim()
    const snippet = match[3].replace(/<[^>]+>/g, '').trim()

    // DuckDuckGo 的 URL 是重定向链接，提取真实 URL
    let realUrl = rawUrl
    const uddgMatch = rawUrl.match(/uddg=([^&]+)/)
    if (uddgMatch) {
      realUrl = decodeURIComponent(uddgMatch[1])
    }

    if (title && snippet) {
      results.push({ title, snippet, url: realUrl })
    }
  }

  // 备用解析：更宽松的正则
  if (results.length === 0) {
    const simpleRegex = /<a[^>]+class="result__a"[^>]*>([\s\S]*?)<\/a>/gi
    const snippetRegex = /<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>/gi

    const titles: string[] = []
    const snippets: string[] = []
    let m: RegExpExecArray | null

    while ((m = simpleRegex.exec(html)) !== null) {
      titles.push(m[1].replace(/<[^>]+>/g, '').trim())
    }
    while ((m = snippetRegex.exec(html)) !== null) {
      snippets.push(m[1].replace(/<[^>]+>/g, '').trim())
    }

    for (let i = 0; i < Math.min(titles.length, snippets.length, 8); i++) {
      if (titles[i] && snippets[i]) {
        results.push({ title: titles[i], snippet: snippets[i], url: '' })
      }
    }
  }

  return results
  } finally {
    clearTimeout(timeout)
  }
}

// ============================================================
// 窗口
// ============================================================

let splashWindow: BrowserWindow | null = null

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 520,
    height: 400,
    frame: false,
    transparent: false,
    resizable: false,
    skipTaskbar: true,
    center: true,
    alwaysOnTop: true,
    backgroundColor: '#0f0f18',
    hasShadow: true,
    show: false,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  // 等待页面完全加载（包括图片）后再显示
  splashWindow.webContents.on('did-finish-load', () => {
    splashWindow?.show()
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    const splashUrl = process.env.VITE_DEV_SERVER_URL.endsWith('/')
      ? `${process.env.VITE_DEV_SERVER_URL}splash.html`
      : `${process.env.VITE_DEV_SERVER_URL}/splash.html`
    splashWindow.loadURL(splashUrl)
  } else {
    splashWindow.loadFile(path.join(__dirname, '../dist/splash.html'))
  }

  // 5秒后关闭封面
  setTimeout(() => {
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close()
      splashWindow = null
    }
    // 封面关闭后显示主窗口
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show()
    }
  }, 5500)
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    icon: path.join(__dirname, '../public/app-icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    show: false, // 先隐藏，等封面关闭后显示
    backgroundColor: '#0a0a0f'
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => { mainWindow = null })
}

function createMenu() {
  const template: Electron.MenuItemConstructorOptions[] = [
    {
      label: '文件',
      submenu: [
        { label: '用户管理', click: () => mainWindow?.webContents.send('menu-open-user-management') },
        { label: '切换用户', click: () => mainWindow?.webContents.send('menu-switch-user') },
        { type: 'separator' },
        { label: '设置', accelerator: 'CmdOrCtrl+,', click: () => mainWindow?.webContents.send('menu-open-settings') },
        { type: 'separator' },
        { label: '退出', accelerator: 'CmdOrCtrl+Q', click: () => app.quit() }
      ]
    },
    {
      label: '视图',
      submenu: [
        { label: '刷新', accelerator: 'CmdOrCtrl+R', role: 'reload' },
        { type: 'separator' },
        { label: '切换侧边栏', accelerator: 'CmdOrCtrl+B', click: () => mainWindow?.webContents.send('menu-toggle-sidebar') },
        { label: '切换 AI 助手', accelerator: 'CmdOrCtrl+Shift+A', click: () => mainWindow?.webContents.send('menu-toggle-chat') },
        { type: 'separator' },
        { label: '开发者工具', accelerator: 'F12', click: () => mainWindow?.webContents.toggleDevTools() }
      ]
    },
    {
      label: '帮助',
      submenu: [
        { label: '使用帮助', click: () => {
          const helpPath = path.join(app.getAppPath(), 'HELP.md')
          shell.openPath(helpPath)
        }},
        { type: 'separator' },
        { label: '关于', click: () => mainWindow?.webContents.send('menu-show-about') }
      ]
    }
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

// ============================================================
// IPC 处理器
// ============================================================

function setupIpcHandlers() {
  // ---- 用户管理 ----
  ipcMain.handle('get-users', () => queryAll('SELECT * FROM users ORDER BY id'))

  ipcMain.handle('create-user', (_, user: { name: string; grade: string; school?: string; password?: string }) => {
    const hashedPassword = user.password ? hashPassword(user.password) : ''
    const r = runSql('INSERT INTO users (name, grade, school, password) VALUES (?, ?, ?, ?)', [user.name, user.grade, user.school || '', hashedPassword])
    return { success: true, id: r.lastId }
  })

  ipcMain.handle('update-user', (_, userId: number, data: { name: string; grade: string; school?: string }) => {
    runSql('UPDATE users SET name = ?, grade = ?, school = ? WHERE id = ?', [data.name, data.grade, data.school || '', userId])
    return { success: true }
  })

  ipcMain.handle('update-user-password', (_, userId: number, newPassword: string) => {
    const hashedPassword = newPassword ? hashPassword(newPassword) : ''
    runSql('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, userId])
    return { success: true }
  })

  ipcMain.handle('verify-user-password', (_, userId: number, password: string) => {
    const user = queryOne('SELECT password, login_attempts, login_locked_until FROM users WHERE id = ?', [userId]) as any
    if (!user) return { success: false, error: '用户不存在' }
    if (!user.password) return { success: false, error: '请先设置密码' }

    // 检查是否被锁定
    if (user.login_locked_until) {
      const lockedUntil = new Date(user.login_locked_until as string)
      if (lockedUntil > new Date()) {
        const remainMin = Math.ceil((lockedUntil.getTime() - Date.now()) / 60000)
        return { success: false, error: `登录已锁定，请 ${remainMin} 分钟后重试` }
      }
      // 锁定已过期，重置计数
      runSql('UPDATE users SET login_attempts = 0, login_locked_until = ? WHERE id = ?', ['', userId])
    }

    if (verifyPassword(password, user.password)) {
      // 密码正确，重置失败计数
      runSql('UPDATE users SET login_attempts = 0, login_locked_until = ? WHERE id = ?', ['', userId])
      return { success: true }
    }

    // 密码错误，增加失败计数
    const attempts = (user.login_attempts as number || 0) + 1
    if (attempts >= 10) {
      // 锁定1小时
      const lockedUntil = new Date(Date.now() + 60 * 60 * 1000).toISOString()
      runSql('UPDATE users SET login_attempts = ?, login_locked_until = ? WHERE id = ?', [attempts, lockedUntil, userId])
      return { success: false, error: '密码错误次数过多，已锁定1小时' }
    }
    runSql('UPDATE users SET login_attempts = ? WHERE id = ?', [attempts, userId])
    return { success: false, error: `密码错误（剩余 ${10 - attempts} 次机会）` }
  })

  ipcMain.handle('delete-user', (_, userId: number) => {
    runSql('DELETE FROM users WHERE id = ?', [userId])
    return { success: true }
  })

  ipcMain.handle('get-current-user', () => {
    const config = loadConfig()
    if (!config.currentUserId) return null
    return queryOne('SELECT * FROM users WHERE id = ?', [config.currentUserId])
  })

  ipcMain.handle('set-current-user', (_, userId: number) => {
    const config = loadConfig()
    config.currentUserId = userId
    saveConfig(config)
    return { success: true }
  })

  // ---- 配置 ----
  ipcMain.handle('get-config', () => loadConfig())
  ipcMain.handle('save-config', (_, newConfig: any) => {
    const config = { ...loadConfig(), ...newConfig }
    saveConfig(config)
    return { success: true }
  })

  ipcMain.handle('select-directory', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, { properties: ['openDirectory'] })
    return !result.canceled && result.filePaths.length > 0 ? result.filePaths[0] : null
  })

  ipcMain.handle('select-images', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '图片', extensions: ['jpg', 'jpeg', 'png', 'webp'] }]
    })
    return result.canceled ? [] : result.filePaths
  })

  ipcMain.handle('select-pdf', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: 'PDF 文档', extensions: ['pdf'] }]
    })
    return result.canceled ? [] : result.filePaths
  })

  ipcMain.handle('select-text-files', async () => {
    const result = await dialog.showOpenDialog(mainWindow!, {
      properties: ['openFile', 'multiSelections'],
      filters: [{ name: '文本文件', extensions: ['txt', 'md', 'json', 'csv'] }]
    })
    return result.canceled ? [] : result.filePaths
  })

  // ---- 试卷 ----
  ipcMain.handle('get-exams', (_, userId: number) =>
    queryAll('SELECT * FROM exams WHERE user_id = ? ORDER BY date DESC', [userId])
  )

  ipcMain.handle('create-exam', (_, exam: any) => {
    const r = runSql(
      'INSERT INTO exams (user_id, name, date, subject, grade, total_score, score, question_count, image_path, type) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [exam.user_id, exam.name, exam.date, exam.subject, exam.grade || '', exam.total_score || 0, exam.score || 0, exam.question_count || 0, exam.image_path || '', exam.type || '校考']
    )
    return { success: true, id: r.lastId }
  })

  // ---- 题目 ----
  ipcMain.handle('get-questions', (_, params: { userId: number; subject?: string }) => {
    if (params.subject) {
      return queryAll('SELECT * FROM questions WHERE user_id = ? AND subject = ? ORDER BY created_at DESC', [params.userId, params.subject])
    }
    return queryAll('SELECT * FROM questions WHERE user_id = ? ORDER BY created_at DESC', [params.userId])
  })

  ipcMain.handle('search-questions', (_, params: {
    userId: number; keyword?: string; subject?: string; knowledgePoint?: string; type?: string
  }) => {
    let sql = 'SELECT * FROM questions WHERE user_id = ?'
    const args: any[] = [params.userId]
    if (params.subject) { sql += ' AND subject = ?'; args.push(params.subject) }
    if (params.knowledgePoint) { sql += ' AND knowledge_point = ?'; args.push(params.knowledgePoint) }
    if (params.type) { sql += ' AND type = ?'; args.push(params.type) }
    if (params.keyword) {
      sql += ' AND (content LIKE ? OR options LIKE ? OR answer LIKE ?)'
      const kw = `%${params.keyword}%`
      args.push(kw, kw, kw)
    }
    sql += ' ORDER BY created_at DESC'
    return queryAll(sql, args)
  })

  ipcMain.handle('create-question', (_, question: any) => {
    const r = runSql(
      'INSERT INTO questions (user_id, subject, chapter, knowledge_point, kp_weight, content, options, answer, type, difficulty, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [question.user_id, question.subject, question.chapter || '', question.knowledge_point || '', question.kp_weight || 0, question.content, question.options || '', question.answer || '', question.type || '选择', question.difficulty || 1, question.source || 'exam']
    )
    return { success: true, id: r.lastId }
  })

  ipcMain.handle('create-questions-batch', (_, questions: any[]) => {
    const ids: number[] = []
    for (const q of questions) {
      const r = runSql(
        'INSERT INTO questions (user_id, subject, chapter, knowledge_point, kp_weight, content, options, answer, type, difficulty, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [q.user_id, q.subject, q.chapter || '', q.knowledge_point || '', q.kp_weight || 0, q.content, q.options || '', q.answer || '', q.type || '选择', q.difficulty || 1, q.source || 'practice']
      )
      ids.push(r.lastId)
    }
    return { success: true, ids }
  })

  ipcMain.handle('create-answer', (_, answer: any) => {
    const r = runSql(
      'INSERT INTO answers (user_id, question_id, exam_id, user_answer, is_correct, time_spent) VALUES (?, ?, ?, ?, ?, ?)',
      [answer.user_id, answer.question_id, answer.exam_id || null, answer.user_answer || '', answer.is_correct || 0, answer.time_spent || 0]
    )
    return { success: true, id: r.lastId }
  })

  // ---- 错题 ----
  ipcMain.handle('get-wrong-questions', (_, userId: number) =>
    queryAll(`
      SELECT wq.*, q.content, q.options, q.answer, q.type, q.subject, q.knowledge_point
      FROM wrong_questions wq
      JOIN questions q ON wq.question_id = q.id
      WHERE wq.user_id = ? AND wq.mastered = 0
      ORDER BY wq.last_wrong_at DESC
    `, [userId])
  )

  ipcMain.handle('add-wrong-question', (_, data: { userId: number; questionId: number; examId?: number }) => {
    const existing = queryOne('SELECT * FROM wrong_questions WHERE user_id = ? AND question_id = ?', [data.userId, data.questionId])
    if (existing) {
      runSql('UPDATE wrong_questions SET wrong_count = wrong_count + 1, last_wrong_at = datetime("now","localtime") WHERE id = ?', [existing.id])
    } else {
      runSql('INSERT INTO wrong_questions (user_id, question_id, exam_id) VALUES (?, ?, ?)', [data.userId, data.questionId, data.examId || null])
    }
    return { success: true }
  })

  ipcMain.handle('master-wrong-question', (_, id: number) => {
    runSql('UPDATE wrong_questions SET mastered = 1 WHERE id = ?', [id])
    return { success: true }
  })

  // ---- 智能组卷 ----
  ipcMain.handle('create-generated-paper', (_, paper: any) => {
    try {
      const result = db.exec(`
        INSERT INTO generated_papers (user_id, name, subject, grade, total_score, time_limit, question_count, questions_json, status)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `, [paper.user_id, paper.name, paper.subject, paper.grade, paper.total_score, paper.time_limit, paper.question_count, paper.questions_json, paper.status])
      const lastId = db.exec('SELECT last_insert_rowid() as id')[0]?.[0]?.[0] || 0
      return { success: true, id: lastId }
    } catch (error: any) {
      return { success: false, error: error.message }
    }
  })

  // ---- 知识点掌握度 ----
  ipcMain.handle('get-knowledge-mastery', (_, params: { userId: number; subject?: string }) => {
    if (params.subject) {
      return queryAll('SELECT * FROM knowledge_mastery WHERE user_id = ? AND subject = ? ORDER BY weight DESC', [params.userId, params.subject])
    }
    return queryAll('SELECT * FROM knowledge_mastery WHERE user_id = ? ORDER BY subject, weight DESC', [params.userId])
  })

  ipcMain.handle('update-knowledge-mastery', (_, data: { userId: number; subject: string; knowledgePoint: string; chapter: string; weight: number; correct: boolean }) => {
    const existing = queryOne('SELECT * FROM knowledge_mastery WHERE user_id = ? AND subject = ? AND knowledge_point = ?', [data.userId, data.subject, data.knowledgePoint])
    if (existing) {
      const newTotal = (existing.total_count as number) + 1
      const newCorrect = (existing.correct_count as number) + (data.correct ? 1 : 0)
      const newRate = newTotal > 0 ? newCorrect / newTotal : 0
      runSql('UPDATE knowledge_mastery SET total_count = ?, correct_count = ?, mastery_rate = ?, weight = ?, updated_at = datetime("now","localtime") WHERE id = ?', [newTotal, newCorrect, newRate, data.weight, existing.id])
    } else {
      runSql('INSERT INTO knowledge_mastery (user_id, subject, knowledge_point, chapter, weight, total_count, correct_count, mastery_rate) VALUES (?, ?, ?, ?, ?, 1, ?, ?)', [data.userId, data.subject, data.knowledgePoint, data.chapter, data.weight, data.correct ? 1 : 0, data.correct ? 1 : 0])
    }
    return { success: true }
  })

  // ---- AI ----
  ipcMain.handle('test-connection', async (_, testConfig: any) => {
    try {
      if (testConfig.provider === 'anthropic') {
        const url = `${testConfig.baseUrl.replace(/\/$/, '')}/v1/messages`
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': testConfig.apiKey, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({ model: testConfig.model, max_tokens: 10, messages: [{ role: 'user', content: 'Hi' }] }),
        })
        if (!resp.ok) return { success: false, error: `${resp.status} ${await resp.text()}` }
      } else {
        const url = `${testConfig.baseUrl.replace(/\/$/, '')}/chat/completions`
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${testConfig.apiKey}` },
          body: JSON.stringify({ model: testConfig.model, messages: [{ role: 'user', content: 'Hi' }], max_tokens: 10 }),
        })
        if (!resp.ok) return { success: false, error: `API (${resp.status}): ${await resp.text()}` }
      }
      return { success: true }
    } catch (error: any) {
      return { success: false, error: error.message || '连接失败' }
    }
  })

  ipcMain.handle('ai-chat', async (event, params: {
    provider: string; baseUrl: string; apiKey: string; model: string
    messages: { role: string; content: string | any[] }[]
    requestId: string
  }) => {
    const requestId = params.requestId || Date.now().toString()
    const { provider, baseUrl, apiKey, model, messages } = params

    try {
      if (provider === 'anthropic') {
        const url = `${baseUrl.replace(/\/$/, '')}/v1/messages`
        const systemMsg = messages.find(m => m.role === 'system')
        const otherMsgs = messages.filter(m => m.role !== 'system')

        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' },
          body: JSON.stringify({ model, max_tokens: 4096, system: systemMsg?.content || undefined, messages: otherMsgs.map(m => ({ role: m.role, content: m.content })), stream: true }),
        })

        if (!resp.ok) {
          event.sender.send('ai-stream-error', { requestId, error: `${resp.status} ${await resp.text()}` })
          return
        }

        const reader = resp.body?.getReader()
        if (!reader) {
          event.sender.send('ai-stream-error', { requestId, error: '响应体为空' })
          return
        }
        const decoder = new TextDecoder()
        let buffer = ''

        let streamDone = false
        while (!streamDone) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''
          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed || trimmed.startsWith('event:')) continue
            if (!trimmed.startsWith('data:')) continue
            const data = trimmed.slice(5).trim()
            if (data === '[DONE]') { streamDone = true; break }
            try {
              const parsed = JSON.parse(data)
              if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
                event.sender.send('ai-stream-token', { requestId, token: parsed.delta.text })
              }
            } catch {}
          }
        }
      } else {
        const url = `${baseUrl.replace(/\/$/, '')}/chat/completions`
        const resp = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
          body: JSON.stringify({ model, messages, max_tokens: 4096, stream: true }),
        })

        if (!resp.ok) {
          event.sender.send('ai-stream-error', { requestId, error: `API (${resp.status}): ${await resp.text()}` })
          return
        }

        const reader = resp.body?.getReader()
        if (!reader) {
          event.sender.send('ai-stream-error', { requestId, error: '响应体为空' })
          return
        }
        const decoder = new TextDecoder()
        let buffer = ''

        let streamDone = false
        while (!streamDone) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || ''
          for (const line of lines) {
            const trimmed = line.trim()
            if (!trimmed.startsWith('data:')) continue
            const data = trimmed.slice(5).trim()
            if (data === '[DONE]') { streamDone = true; break }
            try {
              const parsed = JSON.parse(data)
              const content = parsed.choices?.[0]?.delta?.content
              if (content) event.sender.send('ai-stream-token', { requestId, token: content })
            } catch {}
          }
        }
      }

      event.sender.send('ai-stream-done', { requestId })
    } catch (error: any) {
      event.sender.send('ai-stream-error', { requestId, error: error.message })
    }

    return requestId
  })

  // ---- 看板数据聚合 ----
  ipcMain.handle('get-dashboard-stats', (_, userId: number) => {
    const examCount = queryOne('SELECT COUNT(*) as c FROM exams WHERE user_id = ?', [userId])?.c || 0
    const questionCount = queryOne('SELECT COUNT(*) as c FROM questions WHERE user_id = ?', [userId])?.c || 0
    const wrongCount = queryOne('SELECT COUNT(*) as c FROM wrong_questions WHERE user_id = ? AND mastered = 0', [userId])?.c || 0
    const masteredCount = queryOne('SELECT COUNT(*) as c FROM wrong_questions WHERE user_id = ? AND mastered = 1', [userId])?.c || 0
    const avgMastery = queryOne('SELECT COALESCE(AVG(mastery_rate), 0) as avg FROM knowledge_mastery WHERE user_id = ?', [userId])?.avg || 0
    return { examCount, questionCount, wrongCount, masteredCount, avgMastery }
  })

  ipcMain.handle('get-score-trend', (_, userId: number) => {
    return queryAll(
      'SELECT name, date, subject, score, total_score FROM exams WHERE user_id = ? ORDER BY date ASC',
      [userId]
    )
  })

  ipcMain.handle('get-radar-data', (_, params: { userId: number; subject?: string }) => {
    let sql = 'SELECT subject, knowledge_point, mastery_rate, weight FROM knowledge_mastery WHERE user_id = ?'
    const p: any[] = [params.userId]
    if (params.subject) {
      sql += ' AND subject = ?'
      p.push(params.subject)
    }
    sql += ' ORDER BY weight DESC LIMIT 12'
    return queryAll(sql, p)
  })

  ipcMain.handle('get-wrong-distribution', (_, userId: number) => {
    return queryAll(
      `SELECT q.subject, COUNT(*) as count
       FROM wrong_questions wq
       JOIN questions q ON wq.question_id = q.id
       WHERE wq.user_id = ? AND wq.mastered = 0
       GROUP BY q.subject
       ORDER BY count DESC`,
      [userId]
    )
  })

  ipcMain.handle('get-kp-wrong-distribution', (_, params: { userId: number; subject?: string }) => {
    let sql = `
      SELECT q.knowledge_point, q.subject, COUNT(*) as count
      FROM wrong_questions wq
      JOIN questions q ON wq.question_id = q.id
      WHERE wq.user_id = ? AND wq.mastered = 0 AND q.knowledge_point != ''
    `
    const p: any[] = [params.userId]
    if (params.subject) {
      sql += ' AND q.subject = ?'
      p.push(params.subject)
    }
    sql += ' GROUP BY q.knowledge_point ORDER BY count DESC LIMIT 10'
    return queryAll(sql, p)
  })

  // ---- 学习计划 ----
  ipcMain.handle('get-study-plans', (_, userId: number) => {
    return queryAll('SELECT * FROM study_plans WHERE user_id = ? ORDER BY created_at DESC', [userId])
  })

  ipcMain.handle('create-study-plan', (_, plan: any) => {
    const r = runSql(
      'INSERT INTO study_plans (user_id, title, start_date, end_date, tasks, status) VALUES (?, ?, ?, ?, ?, ?)',
      [plan.user_id, plan.title, plan.start_date, plan.end_date, JSON.stringify(plan.tasks || []), plan.status || '进行中']
    )
    return { success: true, id: r.lastId }
  })

  ipcMain.handle('update-study-plan', (_, params: { id: number; tasks?: string; status?: string }) => {
    if (params.tasks !== undefined) {
      runSql('UPDATE study_plans SET tasks = ? WHERE id = ?', [params.tasks, params.id])
    }
    if (params.status !== undefined) {
      runSql('UPDATE study_plans SET status = ? WHERE id = ?', [params.status, params.id])
    }
    return { success: true }
  })

  ipcMain.handle('delete-study-plan', (_, id: number) => {
    runSql('DELETE FROM study_plans WHERE id = ?', [id])
    return { success: true }
  })

  // ---- 文件读取 ----
  ipcMain.handle('read-image-base64', (_, imagePath: string) => {
    try {
      const buffer = fs.readFileSync(imagePath)
      return buffer.toString('base64')
    } catch (error: any) {
      throw new Error(`读取图片失败: ${error.message}`)
    }
  })

  ipcMain.handle('read-text-file', (_, filePath: string) => {
    try {
      return fs.readFileSync(filePath, 'utf-8')
    } catch (error: any) {
      throw new Error(`读取文本文件失败: ${error.message}`)
    }
  })

  // ---- 联网搜索 ----
  ipcMain.handle('web-search', async (_, query: string) => {
    try {
      const results = await searchWeb(query)
      return { success: true, results }
    } catch (error: any) {
      return { success: false, error: error.message, results: [] }
    }
  })

  // ---- 系统 ----
  ipcMain.handle('open-external', (_, url: string) => shell.openExternal(url))
  ipcMain.handle('get-app-version', () => app.getVersion())

  // ---- 聊天历史 ----
  ipcMain.handle('get-chat-history', (_, userId: number) => {
    return queryAll('SELECT * FROM chat_history WHERE user_id = ? ORDER BY timestamp ASC', [userId])
  })

  ipcMain.handle('save-chat-history', (_, params: { userId: number; messages: { role: string; content: string; timestamp: number }[] }) => {
    runSql('DELETE FROM chat_history WHERE user_id = ?', [params.userId])
    for (const msg of params.messages) {
      runSql('INSERT INTO chat_history (user_id, role, content, timestamp) VALUES (?, ?, ?, ?)',
        [params.userId, msg.role, msg.content, msg.timestamp])
    }
    return { success: true }
  })

  ipcMain.handle('clear-chat-history', (_, userId: number) => {
    runSql('DELETE FROM chat_history WHERE user_id = ?', [userId])
    return { success: true }
  })
}

// ============================================================
// 启动
// ============================================================

app.whenReady().then(async () => {
  await initDatabase()
  setupIpcHandlers()
  createWindow()
  createMenu()
  createSplashWindow()
})

app.on('window-all-closed', () => {
  // 退出时清理用户状态
  if (db) {
    try {
      // 清理 currentUserId，确保下次启动需要重新登录
      const config = loadConfig()
      delete config.currentUserId
      saveConfig(config)
    } catch (e) {
      console.error('Failed to clear user state:', e)
    }
    db.close()
  }
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

process.on('uncaughtException', (error) => console.error('[Main] Uncaught exception:', error))
process.on('unhandledRejection', (reason) => console.error('[Main] Unhandled rejection:', reason))
