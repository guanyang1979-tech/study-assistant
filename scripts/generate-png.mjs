// 生成"高"字图标的 PNG 文件
import { createCanvas } from 'canvas'
import { writeFileSync } from 'fs'
import { join } from 'path'

const size = 256
const canvas = createCanvas(size, size)
const ctx = canvas.getContext('2d')

// 纯黑色背景
ctx.fillStyle = '#000000'
ctx.fillRect(0, 0, size, size)

// 纯白色"高"字
ctx.fillStyle = '#ffffff'

// 辅助函数：绘制圆角矩形
function roundRect(x, y, w, h, r) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
  ctx.fill()
}

const scale = size / 128

// 上面的点
roundRect(56 * scale, 16 * scale, 16 * scale, 12 * scale, 2 * scale)

// 上横
roundRect(28 * scale, 36 * scale, 72 * scale, 8 * scale, 2 * scale)

// 竖
roundRect(56 * scale, 36 * scale, 16 * scale, 16 * scale, 1 * scale)

// 左竖
roundRect(28 * scale, 36 * scale, 8 * scale, 32 * scale, 1 * scale)

// 右竖
roundRect(92 * scale, 36 * scale, 8 * scale, 32 * scale, 1 * scale)

// 中横
roundRect(28 * scale, 60 * scale, 72 * scale, 8 * scale, 2 * scale)

// 下框左竖
roundRect(28 * scale, 76 * scale, 8 * scale, 28 * scale, 1 * scale)

// 下框右竖
roundRect(92 * scale, 76 * scale, 8 * scale, 28 * scale, 1 * scale)

// 下框下横
roundRect(28 * scale, 96 * scale, 72 * scale, 8 * scale, 2 * scale)

// 底横
roundRect(28 * scale, 112 * scale, 72 * scale, 8 * scale, 2 * scale)

// 保存为 PNG
const buffer = canvas.toBuffer('image/png')
const outputPath = join(process.cwd(), 'public', 'icon.png')
writeFileSync(outputPath, buffer)
console.log(`Generated PNG at ${outputPath}`)
