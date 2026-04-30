import katex from 'katex'

// 渲染 LaTeX 公式为 HTML
function renderLatex(text: string): string {
  // 匹配 $$...$$ 和 $...$ 格式的 LaTeX 公式
  return text.replace(/\$\$([\s\S]+?)\$\$/g, (_, formula) => {
    try {
      return katex.renderToString(formula.trim(), { displayMode: true, throwOnError: false })
    } catch {
      return `<code>${formula}</code>`
    }
  }).replace(/\$([^\n$]+?)\$/g, (_, formula) => {
    try {
      return katex.renderToString(formula.trim(), { displayMode: false, throwOnError: false })
    } catch {
      return `<code>${formula}</code>`
    }
  })
}

// 转义 HTML 特殊字符
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

// 将题目内容渲染为 HTML（支持 LaTeX 公式）
function renderQuestionContent(content: string): string {
  const escaped = escapeHtml(content)
  return renderLatex(escaped).replace(/\n/g, '<br>')
}

interface PaperQuestion {
  index: number
  content: string
  options?: string
  answer?: string
  type: string
  score: number
  knowledgePoint?: string
}

interface PaperData {
  title: string
  subject: string
  totalScore: number
  timeLimit: number
  questions: PaperQuestion[]
  knowledgeRange?: string
  createdAt?: string
}

// 生成试卷 HTML
function generatePaperHTML(data: PaperData): string {
  const questionsHTML = data.questions.map(q => {
    const content = renderQuestionContent(q.content)
    const options = q.options ? renderQuestionContent(q.options) : ''

    return `
      <div class="question">
        <div class="question-header">
          <span class="question-index">Q${q.index}</span>
          <span class="question-type">${q.type}</span>
          <span class="question-score">${q.score}分</span>
        </div>
        <div class="question-content">${content}</div>
        ${options ? `<div class="question-options">${options}</div>` : ''}
        <div class="answer-line"></div>
      </div>
    `
  }).join('')

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="UTF-8">
      <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
          font-family: "SimSun", "宋体", "Noto Serif CJK SC", serif;
          font-size: 14px;
          line-height: 1.8;
          color: #000;
          background: #fff;
        }
        .page-wrapper {
          padding: 25mm 20mm;
        }
        .header {
          text-align: center;
          margin-bottom: 24px;
          padding-bottom: 16px;
          border-bottom: 2px solid #000;
        }
        .header h1 {
          font-size: 22px;
          font-weight: bold;
          margin-bottom: 10px;
          letter-spacing: 2px;
          color: #000;
        }
        .header .info {
          font-size: 13px;
          color: #000;
        }
        .header .info span {
          margin: 0 12px;
        }
        .header .meta {
          font-size: 12px;
          color: #000;
          margin-top: 8px;
          line-height: 1.6;
        }
        .header .meta div {
          margin-top: 2px;
        }
        .question {
          margin-bottom: 20px;
          page-break-inside: avoid;
        }
        .question-header {
          display: flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 6px;
        }
        .question-index {
          font-weight: bold;
          font-size: 15px;
          color: #000;
        }
        .question-type {
          font-size: 12px;
          color: #000;
          border: 1px solid #999;
          padding: 1px 6px;
          border-radius: 3px;
        }
        .question-score {
          font-size: 12px;
          color: #000;
          margin-left: auto;
        }
        .question-content {
          font-size: 14px;
          line-height: 1.8;
          margin-left: 4px;
          color: #000;
        }
        .question-options {
          margin-top: 6px;
          margin-left: 4px;
          font-size: 14px;
          line-height: 1.8;
          color: #000;
        }
        .answer-line {
          margin-top: 12px;
          border-bottom: 1px dashed #ccc;
        }
        .katex { font-size: 1em; }
        .katex-display { margin: 8px 0; }
      </style>
    </head>
    <body>
      <div class="page-wrapper">
        <div class="header">
          <h1>${escapeHtml(data.title)}</h1>
          <div class="info">
            <span>科目：${escapeHtml(data.subject)}</span>
            <span>满分：${data.totalScore}分</span>
            ${data.timeLimit > 0 ? `<span>时间：${data.timeLimit}分钟</span>` : ''}
          </div>
          ${(data.knowledgeRange || data.createdAt) ? `
          <div class="meta">
            ${data.knowledgeRange ? `<div>知识点：${escapeHtml(data.knowledgeRange)}</div>` : ''}
            ${data.createdAt ? `<div>生成时间：${escapeHtml(data.createdAt)}</div>` : ''}
          </div>` : ''}
        </div>
        ${questionsHTML}
      </div>
    </body>
    </html>
  `
}

// 导出为 PDF
export async function exportPaperToPDF(data: PaperData, filename?: string): Promise<void> {
  const html2canvas = (await import('html2canvas-pro')).default
  const { jsPDF } = await import('jspdf')

  // 创建隐藏容器
  const container = document.createElement('div')
  container.style.position = 'fixed'
  container.style.left = '-9999px'
  container.style.top = '0'
  container.style.width = '794px' // A4 宽度约 794px (210mm)
  container.style.background = '#fff'
  container.innerHTML = generatePaperHTML(data)
  document.body.appendChild(container)

  // 等待 KaTeX 渲染完成
  await new Promise(resolve => setTimeout(resolve, 500))

  try {
    const canvas = await html2canvas(container, {
      scale: 2,
      useCORS: true,
      logging: false,
      backgroundColor: '#ffffff',
    })

    const imgWidth = 210 // A4 宽度 mm
    const imgHeight = (canvas.height * imgWidth) / canvas.width
    if (imgHeight <= 0) throw new Error('PDF 生成失败：内容为空')

    const pdf = new jsPDF('p', 'mm', 'a4')
    const pageHeight = 297 // A4 高度 mm

    let heightLeft = imgHeight
    let position = 0

    // 第一页
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, position, imgWidth, imgHeight)
    heightLeft -= pageHeight

    // 后续页
    while (heightLeft > 0) {
      position = heightLeft - imgHeight
      pdf.addPage()
      pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, position, imgWidth, imgHeight)
      heightLeft -= pageHeight
    }

    const name = filename || `${data.title}_${new Date().toISOString().split('T')[0]}`
    pdf.save(`${name}.pdf`)
  } finally {
    document.body.removeChild(container)
  }
}

// 导出练习题为 PDF
export async function exportPracticeToPDF(
  questions: PaperQuestion[],
  title: string,
  opts?: { subject?: string; knowledgeRange?: string; createdAt?: string },
  filename?: string
): Promise<void> {
  await exportPaperToPDF({
    title,
    subject: opts?.subject || '',
    totalScore: questions.reduce((sum, q) => sum + q.score, 0),
    timeLimit: 0,
    questions,
    knowledgeRange: opts?.knowledgeRange,
    createdAt: opts?.createdAt,
  }, filename)
}
