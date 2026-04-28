// 生成简单的 ICO 文件
// 这是一个简化版本，实际应该使用专业工具生成

import { writeFileSync } from 'fs'
import { join } from 'path'

// 创建一个简单的 16x16 ICO 文件头
function createSimpleICO() {
  // ICO 文件格式：
  // 6 bytes: 保留(2) + 类型(2) + 图片数量(2)
  // 16 bytes per image: 宽度、高度、颜色数、保留、位平面数、像素大小、偏移量
  // 然后是 BMP 格式的图像数据

  const width = 32
  const height = 32
  const pixelDataSize = width * height * 4 // RGBA
  const headerSize = 40 // BMP info header
  const maskSize = ((width + 31) >> 5) * 4 * height // AND mask
  const imageDataSize = headerSize + pixelDataSize + maskSize

  // ICO header
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // type: ICO
  header.writeUInt16LE(1, 4) // image count

  // ICO directory entry
  const entry = Buffer.alloc(16)
  entry.writeUInt8(width, 0) // width
  entry.writeUInt8(height, 1) // height
  entry.writeUInt8(0, 2) // colors
  entry.writeUInt8(0, 3) // reserved
  entry.writeUInt16LE(1, 4) // color planes
  entry.writeUInt16LE(32, 6) // bits per pixel
  entry.writeUInt32LE(imageDataSize, 8) // image size
  entry.writeUInt32LE(22, 12) // offset (6 + 16)

  // BMP info header
  const bmpHeader = Buffer.alloc(40)
  bmpHeader.writeUInt32LE(40, 0) // header size
  bmpHeader.writeInt32LE(width, 4) // width
  bmpHeader.writeInt32LE(height * 2, 8) // height (doubled for ICO)
  bmpHeader.writeUInt16LE(1, 12) // planes
  bmpHeader.writeUInt16LE(32, 14) // bits per pixel
  bmpHeader.writeUInt32LE(0, 16) // compression
  bmpHeader.writeUInt32LE(imageDataSize, 20) // image size
  bmpHeader.writeInt32LE(0, 24) // x pixels per meter
  bmpHeader.writeInt32LE(0, 28) // y pixels per meter
  bmpHeader.writeUInt32LE(0, 32) // colors used
  bmpHeader.writeUInt32LE(0, 36) // important colors

  // 生成简单的蓝色书本图标像素数据
  const pixels = Buffer.alloc(pixelDataSize)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4
      // 简单的书本形状
      const isBook = (x > 8 && x < 24 && y > 6 && y < 26) &&
                     !(x > 14 && x < 18 && y > 10 && y < 22) // 中间空心
      if (isBook) {
        pixels[idx] = 59   // B
        pixels[idx + 1] = 130 // G
        pixels[idx + 2] = 246 // R
        pixels[idx + 3] = 255 // A
      } else if (x > 6 && x < 26 && y > 4 && y < 28) {
        // 背景
        pixels[idx] = 26
        pixels[idx + 1] = 26
        pixels[idx + 2] = 46
        pixels[idx + 3] = 255
      } else {
        // 透明
        pixels[idx] = 0
        pixels[idx + 1] = 0
        pixels[idx + 2] = 0
        pixels[idx + 3] = 0
      }
    }
  }

  // AND mask (全0表示完全不透明)
  const mask = Buffer.alloc(maskSize)

  const ico = Buffer.concat([header, entry, bmpHeader, pixels, mask])
  return ico
}

const ico = createSimpleICO()
const outputPath = join(process.cwd(), 'public', 'icon.ico')
writeFileSync(outputPath, ico)
console.log(`Generated icon at ${outputPath}`)
