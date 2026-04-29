import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import path from 'node:path'

const projectRoot = process.cwd()
const exePath = path.join(projectRoot, 'release', 'win-unpacked', '云梯高中学习辅助系统.exe')
const iconPath = path.join(projectRoot, 'build', 'icon.ico')
const rceditPath = path.join(projectRoot, 'node_modules', 'rcedit', 'bin', 'rcedit.exe')

if (!existsSync(exePath)) {
  throw new Error(`Cannot find target executable: ${exePath}`)
}
if (!existsSync(iconPath)) {
  throw new Error(`Cannot find icon file: ${iconPath}`)
}
if (!existsSync(rceditPath)) {
  throw new Error(`Cannot find rcedit binary: ${rceditPath}`)
}

console.log('Updating Windows executable icon:')
console.log('  exe=', exePath)
console.log('  icon=', iconPath)
console.log('  rcedit=', rceditPath)

execFileSync(rceditPath, [exePath, '--set-icon', iconPath], { stdio: 'inherit' })
console.log('Icon update complete.')
