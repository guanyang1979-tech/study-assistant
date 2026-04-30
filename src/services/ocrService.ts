import type { Config } from '../types'

// 清理 LLM 返回的 JSON 中的非法转义字符
function cleanJsonString(text: string): string {
  text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '')
  return text.replace(/\\(?!["\\/bfnrtu])/g, '')
}

// OCR 识别结果
export interface OCRQuestion {
  index: number
  content: string
  options: string
  answer: string
  studentAnswer?: string
  type: '选择' | '填空' | '解答'
  score: number
}

export interface OCRResult {
  examName: string
  subject: string
  questions: OCRQuestion[]
  rawText: string
}

// 读取文件为 base64
async function readFileAsBase64(filePath: string): Promise<string> {
  return window.electronAPI.readImageBase64(filePath)
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64)
  const len = binary.length
  const bytes = new Uint8Array(len)
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function isPdfPath(filePath: string): boolean {
  return filePath.trim().toLowerCase().endsWith('.pdf')
}

export async function generatePdfPreviews(pdfPath: string, onProgress?: (progress: string) => void): Promise<string[]> {
  return pdfToImages(pdfPath, onProgress)
}

async function pdfToImages(pdfPath: string, onProgress?: (progress: string) => void): Promise<string[]> {
  const base64 = await readFileAsBase64(pdfPath)
  const pdfBytes = base64ToUint8Array(base64)
  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf')
  pdfjsLib.GlobalWorkerOptions.disableWorker = true

  const loadingTask = pdfjsLib.getDocument({ data: pdfBytes, disableWorker: true })
  const pdf = await loadingTask.promise
  const imageUrls: string[] = []

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    onProgress?.(`正在转换 PDF (${pageNumber}/${pdf.numPages})...`)
    const page = await pdf.getPage(pageNumber)
    const viewport = page.getViewport({ scale: 2 })
    const canvas = document.createElement('canvas')
    const context = canvas.getContext('2d')
    if (!context) throw new Error('无法创建 Canvas 2D 上下文')
    canvas.width = viewport.width
    canvas.height = viewport.height

    await page.render({ canvasContext: context, viewport }).promise
    imageUrls.push(canvas.toDataURL('image/png'))
  }

  return imageUrls
}

// 构建 OCR 提取 prompt
function buildOCRPrompt(subject: string): string {
  return `你是一个专业的试卷OCR识别助手。请仔细识别这份试卷文件中的所有题目。

要求：
1. 识别科目：${subject}
2. 提取每道题的：题号、题目内容、选项（如有）、参考答案（如有）、学生手写答案（如有）、题型（选择/填空/解答）、分值
3. 输出严格的 JSON 格式，不要包含其他内容

输出格式：
{
  "examName": "考试名称（从试卷标题提取）",
  "questions": [
    {
      "index": 1,
      "content": "题目内容",
      "options": "A. xxx\nB. xxx\nC. xxx\nD. xxx（选择题必填，其他题留空）",
      "answer": "参考答案（如有）",
      "studentAnswer": "学生答案（如有）",
      "type": "选择",
      "score": 4
    }
  ]
}

注意：
- 尽量完整识别所有题目，包括题干中的数学公式（用文字描述）
- 如果图片不清晰，尽力识别并标注
- 只输出 JSON，不要输出其他解释`
}

// 调用 AI 进行 OCR
export async function recognizeExamPaper(
  imagePaths: string[],
  pdfPaths: string[],
  subject: string,
  config: Config,
  onProgress?: (progress: string) => void
): Promise<OCRResult> {
  onProgress?.('正在读取文件...')

  const allImageUrls: string[] = []
  for (const imagePath of imagePaths) {
    const base64 = await readFileAsBase64(imagePath)
    const ext = imagePath.split('.').pop()?.toLowerCase() || 'jpeg'
    const mediaType = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg'
    allImageUrls.push(`data:${mediaType};base64,${base64}`)
  }

  for (const pdfPath of pdfPaths) {
    const pages = await pdfToImages(pdfPath, onProgress)
    allImageUrls.push(...pages)
  }

  if (allImageUrls.length === 0) {
    throw new Error('请上传图片或 PDF 文件后再执行 OCR')
  }

  const imageContents: any[] = []
  for (const imageUrl of allImageUrls) {
    if (config.provider === 'anthropic') {
      const base64 = imageUrl.split(',')[1]
      const mediaType = imageUrl.match(/^data:(.*);base64,/)?.[1] || 'image/jpeg'
      imageContents.push({
        type: 'image',
        source: { type: 'base64', media_type: mediaType, data: base64 }
      })
    } else {
      imageContents.push({
        type: 'image_url',
        image_url: { url: imageUrl }
      })
    }
  }

  onProgress?.('正在调用 AI 识别...')

  // 构建请求
  const prompt = buildOCRPrompt(subject)
  let url: string
  let headers: Record<string, string>
  let body: any

  if (config.provider === 'anthropic') {
    url = `${config.baseUrl.replace(/\/$/, '')}/v1/messages`
    headers = {
      'Content-Type': 'application/json',
      'x-api-key': config.apiKey,
      'anthropic-version': '2023-06-01',
    }
    body = {
      model: config.model,

      messages: [{
        role: 'user',
        content: [
          ...imageContents,
          { type: 'text', text: prompt }
        ]
      }]
    }
  } else {
    url = `${config.baseUrl.replace(/\/$/, '')}/chat/completions`
    headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    }
    body = {
      model: config.model,

      messages: [{
        role: 'user',
        content: [
          ...imageContents,
          { type: 'text', text: prompt }
        ]
      }]
    }
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!resp.ok) {
    const err = await resp.text()
    throw new Error(`OCR 识别失败 (${resp.status}): ${err}`)
  }

  const data = await resp.json()

  // 提取文本内容
  let text: string
  if (config.provider === 'anthropic') {
    text = data.content?.[0]?.text || ''
  } else {
    text = data.choices?.[0]?.message?.content || ''
  }

  onProgress?.('正在解析结果...')

  // 解析 JSON
  try {
    // 尝试提取 JSON（可能被 markdown 代码块包裹）
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (!jsonMatch) throw new Error('未找到有效的 JSON 结果')

    const parsed = JSON.parse(cleanJsonString(jsonMatch[0]))
    const questions: OCRQuestion[] = (parsed.questions || []).map((q: any, i: number) => ({
      index: q.index || i + 1,
      content: q.content || '',
      options: q.options || '',
      answer: q.answer || '',
      studentAnswer: q.studentAnswer || '',
      type: q.type || '解答',
      score: q.score || 0,
    }))

    return {
      examName: parsed.examName || `${subject}试卷`,
      subject,
      questions,
      rawText: text,
    }
  } catch {
    // JSON 解析失败，返回原始文本
    return {
      examName: `${subject}试卷`,
      subject,
      questions: [],
      rawText: text,
    }
  }
}
