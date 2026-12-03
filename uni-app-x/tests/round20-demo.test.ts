import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const read = (file: string) => fs.readFileSync(path.join(root, file), 'utf8')
const locale = JSON.parse(read('uni-app/src/locale/zh-CN.json')) as Record<string, string>
function titles(source: string) {
  return [...source.matchAll(/<demo-group(?:-item)?\s+:title="([^"]+)"/g)].map((match) => {
    const key = /\$t\('([^']+)'\)/.exec(match[1])
    return key ? locale[key[1]] : match[1].replace(/^'|'$/g, '')
  })
}
describe('正式 Demo 对照，源码层面不替代视觉验收', () => {
  it.each([
    ['imagePreview', 'image-preview'],
    ['videoPreview', 'video-preview'],
    ['upload', 'upload']
  ])('%s 保留旧分组/条目顺序、单脚本、真实宿主', (oldName, name) => {
    const old = read(`uni-app/src/subPages/${oldName}/Index.vue`)
    const current = read(`uni-app-x/pages/${name}/index.uvue`)
    expect(titles(current)).toEqual(titles(old))
    expect(current.match(/<script/g)).toHaveLength(1)
    expect(current).toContain(':id="page.targetId"')
    expect(current).toContain('providePagePortal({ usePageRoot: true })')
    expect(current).toContain('onHide(() => page.setActive(false))')
    expect(current).not.toMatch(/<\/?page-wraper(?:\s|>)/)
    expect(current).not.toContain(':deep(')
    expect(current).not.toContain('mockapi.io')
  })
  it('公开媒体、测试接收端、未迁移授权组合明示，不保留无效 PrivacyPopup', () => {
    const upload = read('uni-app-x/pages/upload/index.uvue')
    expect(upload).toContain('http://127.0.0.1:18720/upload')
    expect(upload).toContain('Form 禁用由第一行继承')
    expect(upload).toContain('PrivacyPopup（旧工程 src/components/wd-privacy-popup')
    expect(upload).not.toContain('<wd-privacy-popup')
    expect(upload).toContain('upload14?.abort()')
  })
})
