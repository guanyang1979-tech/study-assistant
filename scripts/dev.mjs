/**
 * 开发模式启动脚本
 * - 构建 Electron 主进程 + Preload
 * - 启动 Vite 开发服务器
 * - 启动 Electron
 */
import { spawn } from 'child_process'

// 构建 Electron 主进程
const tscMain = spawn('npx', ['tsc', 'electron/main.ts', '--outDir', 'dist-electron', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--esModuleInterop', '--allowSyntheticDefaultImports', '--skipLibCheck'], {
  stdio: ['inherit', 'inherit', 'inherit'],
  shell: true
})
await new Promise((resolve) => tscMain.on('exit', resolve))
console.log('[dev] Built main.js')

// 构建 preload
const tscPreload = spawn('npx', ['tsc', 'electron/preload.ts', '--outDir', 'dist-electron', '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--esModuleInterop', '--allowSyntheticDefaultImports', '--skipLibCheck'], {
  stdio: ['inherit', 'inherit', 'inherit'],
  shell: true
})
await new Promise((resolve) => tscPreload.on('exit', resolve))
console.log('[dev] Built preload.js')

// 启动 Vite
const vite = spawn('npx', ['vite'], {
  stdio: ['inherit', 'pipe', 'inherit'],
  shell: true
})

let electronStarted = false

vite.stdout.on('data', (data) => {
  const output = data.toString()
  process.stdout.write(output)

  const cleanOutput = output.replace(/\x1B\[[0-9;]*[mK]/g, '')
  if (!electronStarted && /Local:.*localhost:\d+/.test(cleanOutput)) {
    electronStarted = true

    setTimeout(() => {
      const portMatch = cleanOutput.match(/localhost:(\d+)/)
      const port = portMatch ? portMatch[1] : '5173'
      const url = `http://localhost:${port}`

      console.log(`[dev] Starting Electron with ${url}...`)

      const electronEnv = { ...process.env, VITE_DEV_SERVER_URL: url }
      delete electronEnv.ELECTRON_RUN_AS_NODE

      const electron = spawn('npx', ['electron', '.', '--no-sandbox'], {
        stdio: ['inherit', 'inherit', 'inherit'],
        shell: true,
        env: electronEnv
      })

      electron.on('exit', (code) => {
        vite.kill()
        process.exit(0)
      })
    }, 2000)
  }
})

vite.on('exit', () => process.exit(0))
