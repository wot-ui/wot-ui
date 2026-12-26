import fs from 'node:fs'
import path from 'node:path'

// 2026-10-28 已确认：App/Web 使用随包字体，其他平台保留旧库的在线字体。
// 只允许该文件、该 URL、该条件分支的 CSS 声明，不放开任意网络依赖。
const platformFontDeclaration =
  /\/\*\s*#ifndef APP \|\| WEB \|\| H5\s*\*\/\s*src:\s*url\('https:\/\/at\.alicdn\.com\/t\/c\/font_5024693_esasb18zrbp\.ttf\?t=1773909649753'\)\s*format\('truetype'\);\s*\/\*\s*#endif\s*\*\//

/** 检查模块内引用闭合及必需资源，使制品可脱离仓库独立复制。 */
export function checkPackage(directory: string): number {
  const root = path.resolve(directory)
  const files: string[] = []
  const walk = (dir: string) => {
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, item.name)
      if (item.isSymbolicLink()) throw new Error(`制品不能依赖符号链接：${file}`)
      if (item.isDirectory()) walk(file)
      else {
        if (item.name === 'css-tokens.json' || file === path.join(root, 'styles/_component-token.scss'))
          throw new Error(`制品包含已退役的主题维护文件：${file}`)
        files.push(file)
      }
    }
  }
  walk(root)
  for (const required of ['package.json', 'index.ts', 'global.d.ts', 'readme.md', 'changelog.md', 'license.md', 'static/app/wd-icons.ttf']) {
    if (!fs.existsSync(path.join(root, required))) throw new Error(`缺少模块文件：${required}`)
  }
  if (fs.existsSync(path.join(root, 'static/wd-icons.ttf'))) throw new Error('字体不能重复放入通用 static，否则小程序会无条件复制')
  const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'))
  if (pkg.id !== 'wot-ui-x' || !pkg.uni_modules) throw new Error('uni_modules 元数据不完整')
  for (const file of files.filter((file) => /\.(ts|vue|uvue|scss)$/.test(file))) {
    const content = fs.readFileSync(file, 'utf8')
    const imports = [...content.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|@use\s*|url\(\s*)['"]([^'"]+)['"]/g)]
    const fontDeclaration =
      path.relative(root, file).split(path.sep).join('/') === 'components/wd-icon/index.scss' ? platformFontDeclaration.exec(content) : null
    for (const match of imports) {
      const ref = match[1]
      // Vue 与 uni-app 生命周期由宿主编译器提供，不随组件制品打包。
      if (ref === 'vue' || ref === '@dcloudio/uni-app') continue
      if (fontDeclaration && match.index! >= fontDeclaration.index && match.index! < fontDeclaration.index + fontDeclaration[0].length) continue
      const sassUse = match[0].trimStart().startsWith('@use')
      // Sass 内置模块由编译器提供；仅对 Sass @use 生效。
      if (sassUse && ['sass:meta', 'sass:string', 'sass:list', 'sass:map'].includes(ref)) continue
      if (!ref.startsWith('.')) throw new Error(`非自包含引用：${file} -> ${ref}`)
      const resolved = path.resolve(path.dirname(file), ref)
      if (!resolved.startsWith(root + path.sep)) throw new Error(`引用越过模块边界：${file} -> ${ref}`)
      const candidates = [resolved, ...['.ts', '.vue', '.uvue', '.scss'].map((ext) => resolved + ext), path.join(resolved, 'index.ts')]
      if (sassUse) candidates.push(path.join(path.dirname(resolved), '_' + path.basename(resolved) + (ref.endsWith('.scss') ? '' : '.scss')))
      if (!candidates.some((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile()))
        throw new Error(`引用不存在：${file} -> ${ref}`)
    }
  }
  const font = fs.readFileSync(path.join(root, 'static/app/wd-icons.ttf'))
  if (font.readUInt32BE(0) !== 0x00010000) throw new Error('字体文件格式错误')
  return files.length
}
