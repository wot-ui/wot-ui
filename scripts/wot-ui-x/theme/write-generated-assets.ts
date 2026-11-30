import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

// 当前锁定 Prettier 2，包内无类型声明；只约束生成器使用的同步入口。
const prettier = createRequire(__filename)('prettier') as { format(content: string, options: Record<string, unknown>): unknown }

export function formatGeneratedTypescript(content: string): string {
  const formatted = prettier.format(content, { parser: 'typescript', singleQuote: true, semi: false, trailingComma: 'none', printWidth: 150 })
  if (typeof formatted !== 'string') throw new Error('资产生成需要当前 Prettier 2 同步格式化接口')
  return formatted
}

/** 验证/准备全部成功后才替换生成文件；中途失败恢复本次已替换文件。 */
export function writeGeneratedAssets(directory: string, outputs: Record<string, string>, check = false): number {
  const changed: string[] = []
  const original = new Map<string, Buffer | undefined>()
  for (const [relative, content] of Object.entries(outputs)) {
    if (path.isAbsolute(relative) || relative.split(/[\\/]/).includes('..')) throw new Error('生成路径越界：' + relative)
    const target = path.join(directory, relative)
    if (fs.existsSync(target) && !fs.lstatSync(target).isFile()) throw new Error('生成目标必须是普通文件：' + relative)
    const previous = fs.existsSync(target) ? fs.readFileSync(target) : undefined
    if (!previous || !previous.equals(Buffer.from(content))) {
      changed.push(relative)
      original.set(relative, previous)
    }
  }
  if (check && changed.length) throw new Error('X 生成资产过期或缺失：' + changed.join('、'))
  if (!changed.length) return 0
  const staging = fs.mkdtempSync(path.join(path.dirname(directory), '.wot-x-assets-'))
  const committed: string[] = []
  try {
    for (const relative of changed) {
      const prepared = path.join(staging, relative)
      fs.mkdirSync(path.dirname(prepared), { recursive: true })
      fs.writeFileSync(prepared, outputs[relative])
    }
    for (const relative of changed) {
      const target = path.join(directory, relative)
      fs.mkdirSync(path.dirname(target), { recursive: true })
      fs.renameSync(path.join(staging, relative), target)
      committed.push(relative)
    }
  } catch (error) {
    for (const relative of committed.reverse()) {
      const target = path.join(directory, relative)
      const previous = original.get(relative)
      if (previous) fs.writeFileSync(target, previous)
      else fs.unlinkSync(target)
    }
    throw error
  } finally {
    fs.rmSync(staging, { recursive: true, force: true })
  }
  return changed.length
}
