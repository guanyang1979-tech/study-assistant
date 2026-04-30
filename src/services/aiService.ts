import type { Config, Message, Attachment } from '../types'

type ContentBlock =
  | { type: 'text'; text: string }
  | { type: 'image'; source: { type: 'base64'; media_type: string; data: string } }
  | { type: 'image_url'; image_url: { url: string } }

let currentConfig: Config | null = null

export function initAIConfig(config: Config) {
  currentConfig = config
}

export function isAIInitialized(): boolean {
  return currentConfig !== null && currentConfig.apiKey !== ''
}

// ============================================================
// 非流式 API 调用（用于一次性获取完整结果）
// ============================================================

export interface AICallOptions {
  messages: { role: string; content: any }[]
  maxTokens?: number
}

interface AIResponse {
  provider: string
  text: string
}

/**
 * 通用 AI 调用函数，支持 Anthropic 和 OpenAI 兼容 API
 */
export async function callAI(options: AICallOptions, configOverride?: Config): Promise<string> {
  const config = configOverride || currentConfig
  if (!config?.apiKey) throw new Error('请先在设置中配置 AI 模型')

  const url = config.provider === 'anthropic'
    ? `${config.baseUrl.replace(/\/$/, '')}/v1/messages`
    : `${config.baseUrl.replace(/\/$/, '')}/chat/completions`

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }

  const body: any = {
    model: config.model,
    messages: options.messages,
  }

  if (options.maxTokens) {
    body.max_tokens = options.maxTokens
  }

  if (config.provider === 'anthropic') {
    headers['x-api-key'] = config.apiKey
    headers['anthropic-version'] = '2023-06-01'
  } else {
    headers['Authorization'] = `Bearer ${config.apiKey}`
  }

  const resp = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!resp.ok) {
    const err = await resp.text()
    throw new Error(`AI 调用失败 (${resp.status}): ${err}`)
  }

  const data = await resp.json()
  let text: string

  if (config.provider === 'anthropic') {
    text = data.content?.[0]?.text || ''
  } else {
    text = data.choices?.[0]?.message?.content || ''
  }

  return text
}

let requestIdCounter = 0

async function streamViaIPC(
  messages: { role: string; content: string | ContentBlock[] }[],
  onToken: (token: string) => void,
  signal?: AbortSignal
): Promise<string> {
  if (!currentConfig?.apiKey) throw new Error('请先在设置中配置 AI 模型')

  const requestId = `req-${Date.now()}-${++requestIdCounter}`
  let acc = ''
  let done = false

  const promise = new Promise<string>((resolve, reject) => {
    function cleanup() {
      removeToken()
      removeDone()
      removeError()
    }

    const removeToken = window.electronAPI.onAiStreamToken((data) => {
      if (data.requestId === requestId) {
        acc += data.token
        onToken(data.token)
      }
    })

    const removeDone = window.electronAPI.onAiStreamDone((data) => {
      if (data.requestId === requestId) {
        done = true
        cleanup()
        resolve(acc)
      }
    })

    const removeError = window.electronAPI.onAiStreamError((data) => {
      if (data.requestId === requestId) {
        done = true
        cleanup()
        reject(new Error(data.error))
      }
    })

    signal?.addEventListener('abort', () => {
      if (!done) {
        cleanup()
        reject(new DOMException('Aborted', 'AbortError'))
      }
    })
  })

  window.electronAPI.aiChat({
    provider: currentConfig.provider,
    baseUrl: currentConfig.baseUrl,
    apiKey: currentConfig.apiKey,
    model: currentConfig.model,
    messages,
    requestId,
  })

  return promise
}

// ============================================================
// 流式对话接口
// ============================================================

export interface StreamChatOptions {
  messages: Message[]
  userInput: string
  noteContent?: string
  ragContext?: string
  signal?: AbortSignal
  onToken: (token: string) => void
  attachments?: Attachment[]
}

function buildUserContent(
  text: string,
  attachments: Attachment[] | undefined,
  provider: string
): string | ContentBlock[] {
  if (!attachments || attachments.length === 0) return text

  const blocks: ContentBlock[] = []
  for (const att of attachments) {
    if (att.type === 'text') {
      blocks.push({ type: 'text', text: `\n\n[文件 ${att.name}]:\n${att.data}` })
    } else if (att.type === 'image' || att.type === 'pdf_page') {
      if (provider === 'anthropic') {
        blocks.push({ type: 'image', source: { type: 'base64', media_type: att.mimeType, data: att.data } })
      } else {
        blocks.push({ type: 'image_url', image_url: { url: `data:${att.mimeType};base64,${att.data}` } })
      }
    }
  }
  if (text) blocks.unshift({ type: 'text', text })
  return blocks
}

export async function streamChatWithAI(options: StreamChatOptions): Promise<void> {
  if (!currentConfig?.apiKey) throw new Error('请先在设置中配置 AI 模型')

  let context = ''
  if (options.ragContext) {
    context += `以下是从知识库中检索到的相关笔记，仅供参考：\n${options.ragContext}\n\n`
  }
  if (options.noteContent) {
    context += `参考笔记内容:\n${options.noteContent}\n\n`
  }

  const conversationHistory = options.messages.map(m => ({
    role: m.role,
    content: m.content,
  }))

  const userContent = buildUserContent(
    context + options.userInput,
    options.attachments,
    currentConfig!.provider
  )

  await streamViaIPC([
    { role: 'system', content: '你是一个高中学习助手。请根据题目内容和对话历史回答学生问题。讲解要详细、易懂，适合高中生理解。' },
    ...conversationHistory,
    { role: 'user', content: userContent },
  ], options.onToken, options.signal)
}

export async function streamCallAI(
  systemPrompt: string,
  userMessage: string,
  onToken: (token: string) => void,
  signal?: AbortSignal
): Promise<void> {
  if (!currentConfig?.apiKey) throw new Error('请先在设置中配置 AI 模型')

  await streamViaIPC([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userMessage },
  ], onToken, signal)
}
