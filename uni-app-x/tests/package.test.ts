// @vitest-environment node
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { checkPackage } from '../../scripts/wot-ui-x/release/check-package'

const source = fileURLToPath(new URL('../uni_modules/wot-ui-x', import.meta.url))
const directories: string[] = []
afterEach(() => {
  for (const directory of directories.splice(0)) fs.rmSync(directory, { recursive: true, force: true })
})
function copyModule() {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'wot-ui-x-package-'))
  directories.push(directory)
  fs.cpSync(source, directory, { recursive: true })
  return directory
}
describe('独立 uni_modules 制品', () => {
  it('复制到仓库外仍保持引用闭合', () => {
    const directory = copyModule()
    expect(checkPackage(directory)).toBe(checkPackage(source))
  })
  it('模板中的 wd-* 标签都能被 npm 快速上手的 easycom 规则解析', () => {
    const components = path.join(source, 'components')
    const unresolved: string[] = []
    for (const file of fs.readdirSync(components, { encoding: 'utf8', recursive: true }).filter((file) => /\.u?vue$/.test(file))) {
      const content = fs.readFileSync(path.join(components, file), 'utf8')
      // 公开前缀保留给能按默认规则找到同名目录和入口的组件。
      const markup = content.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, '')
      for (const [, tag] of markup.matchAll(/<(wd-[a-z0-9-]+)(?=[\s/>])/g)) {
        if (!fs.existsSync(path.join(components, tag, tag + '.vue'))) unresolved.push(file + ': ' + tag)
      }
    }
    expect([...new Set(unresolved)]).toEqual([])
  })
  it('阻止引用外层仓库文件', () => {
    const directory = copyModule()
    const externalModule = '../../../uni-app/src/uni_modules/wot-ui/index'
    fs.appendFileSync(path.join(directory, 'index.ts'), `\nexport * from '${externalModule}'\n`)
    expect(() => checkPackage(directory)).toThrow('引用越过模块边界')
  })
  it('缺失字体时拒绝生成不完整制品', () => {
    const directory = copyModule()
    fs.rmSync(path.join(directory, 'static/app/wd-icons.ttf'))
    expect(() => checkPackage(directory)).toThrow('缺少模块文件')
  })
  it('拒绝将本地图标字体重复放入通用 static', () => {
    const directory = copyModule()
    fs.copyFileSync(path.join(directory, 'static/app/wd-icons.ttf'), path.join(directory, 'static/wd-icons.ttf'))
    expect(() => checkPackage(directory)).toThrow('字体不能重复放入通用 static')
  })
  it('框架内置模块之外的 npm 引用仍被拦截', () => {
    const directory = copyModule()
    const externalPackage = 'external-package'
    fs.appendFileSync(path.join(directory, 'index.ts'), `\nexport * from '${externalPackage}'\n`)
    expect(() => checkPackage(directory)).toThrow('非自包含引用')
  })
  it('Sass 内置 map/list 与本地生成 partial 可解析，TS 导入同名模块仍不豁免', () => {
    const directory = copyModule()
    const builtin = 'sass:map'
    fs.writeFileSync(
      path.join(directory, 'styles/local.generated.scss'),
      `@use '${builtin}'; @use 'sass:list'; @use './generated/theme-style.generated';`
    )
    expect(checkPackage(directory)).toBe(checkPackage(source) + 1)
    fs.appendFileSync(path.join(directory, 'index.ts'), `\nimport value from '${builtin}'\n`)
    expect(() => checkPackage(directory)).toThrow('非自包含引用')
  })
  it.each(['https://example.com/font.ttf', 'http://at.alicdn.com/t/c/font_5024693_esasb18zrbp.ttf?t=1773909649753'])(
    '拒绝未批准的在线字体地址 %s',
    (url) => {
      const directory = copyModule()
      const file = path.join(directory, 'components/wd-icon/index.scss')
      fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace('https://at.alicdn.com/t/c/font_5024693_esasb18zrbp.ttf?t=1773909649753', url))
      expect(() => checkPackage(directory)).toThrow('非自包含引用')
    }
  )
  it('已批准 URL 移入 App 分支或其他文件也不豁免', () => {
    const directory = copyModule()
    const file = path.join(directory, 'components/wd-icon/index.scss')
    const original = fs.readFileSync(file, 'utf8')
    fs.writeFileSync(file, original.replace('#ifndef APP || WEB || H5', '#ifdef APP'))
    expect(() => checkPackage(directory)).toThrow('非自包含引用')
    fs.writeFileSync(file, original)
    fs.writeFileSync(path.join(directory, 'components/wd-popup/unexpected.scss'), original)
    expect(() => checkPackage(directory)).toThrow('非自包含引用')
  })
})
