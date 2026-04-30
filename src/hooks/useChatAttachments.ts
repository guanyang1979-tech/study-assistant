import { useState, useCallback } from 'react'
import type { Attachment } from '../types'

let attachmentCounter = 0

function genId() {
  return `att-${Date.now()}-${++attachmentCounter}`
}

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
const MAX_PDF_PAGES = 5

function getMimeType(ext: string): string {
  const map: Record<string, string> = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
  }
  return map[ext.toLowerCase()] || 'image/jpeg'
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const result = reader.result as string
      // remove data:image/xxx;base64, prefix
      const base64 = result.split(',')[1] || ''
      resolve(base64)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

async function pdfPathToImages(pdfPath: string): Promise<Attachment[]> {
  const base64 = await window.electronAPI.readImageBase64(pdfPath)
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)

  const pdfjsLib = await import('pdfjs-dist/legacy/build/pdf')
  pdfjsLib.GlobalWorkerOptions.disableWorker = true
  const loadingTask = pdfjsLib.getDocument({ data: bytes, disableWorker: true })
  const pdf = await loadingTask.promise
  const pages = Math.min(pdf.numPages, MAX_PDF_PAGES)
  const attachments: Attachment[] = []

  for (let i = 1; i <= pages; i++) {
    const page = await pdf.getPage(i)
    const viewport = page.getViewport({ scale: 1.5 })
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) continue
    canvas.width = viewport.width
    canvas.height = viewport.height
    await page.render({ canvasContext: ctx, viewport }).promise
    const dataUrl = canvas.toDataURL('image/png')
    const data = dataUrl.split(',')[1] || ''
    attachments.push({
      id: genId(),
      name: `${pdfPath.split(/[/\\]/).pop() || 'document'}_p${i}.png`,
      type: 'pdf_page',
      data,
      mimeType: 'image/png',
    })
  }
  return attachments
}

export function useChatAttachments() {
  const [attachments, setAttachments] = useState<Attachment[]>([])

  const addFromPicker = useCallback(async () => {
    const newAtts: Attachment[] = []

    // 图片
    const imagePaths = await window.electronAPI.selectImages()
    for (const p of imagePaths) {
      const ext = p.split('.').pop()?.toLowerCase() || 'jpeg'
      const base64 = await window.electronAPI.readImageBase64(p)
      if (base64.length * 0.75 > MAX_FILE_SIZE) continue
      newAtts.push({
        id: genId(),
        name: p.split(/[/\\]/).pop() || 'image',
        type: 'image',
        data: base64,
        mimeType: getMimeType(ext),
      })
    }

    // PDF
    const pdfPaths = await window.electronAPI.selectPdf()
    for (const p of pdfPaths) {
      try {
        const pdfAtts = await pdfPathToImages(p)
        newAtts.push(...pdfAtts)
      } catch {}
    }

    // 文本文件
    const textPaths = await window.electronAPI.selectTextFiles()
    for (const p of textPaths) {
      try {
        const content = await window.electronAPI.readTextFile(p)
        if (content.length > MAX_FILE_SIZE) continue
        newAtts.push({
          id: genId(),
          name: p.split(/[/\\]/).pop() || 'file.txt',
          type: 'text',
          data: content,
          mimeType: 'text/plain',
        })
      } catch {}
    }

    if (newAtts.length > 0) {
      setAttachments(prev => [...prev, ...newAtts])
    }
  }, [])

  const addFromClipboard = useCallback(async (clipboardData: DataTransfer) => {
    const files = clipboardData.files
    if (!files.length) return

    const newAtts: Attachment[] = []
    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      if (!file.type.startsWith('image/')) continue
      if (file.size > MAX_FILE_SIZE) continue
      const base64 = await fileToBase64(file)
      newAtts.push({
        id: genId(),
        name: file.name || 'clipboard.png',
        type: 'image',
        data: base64,
        mimeType: file.type || 'image/png',
      })
    }

    if (newAtts.length > 0) {
      setAttachments(prev => [...prev, ...newAtts])
    }
  }, [])

  const removeAttachment = useCallback((id: string) => {
    setAttachments(prev => prev.filter(a => a.id !== id))
  }, [])

  const clearAttachments = useCallback(() => {
    setAttachments([])
  }, [])

  return { attachments, addFromPicker, addFromClipboard, removeAttachment, clearAttachments }
}
