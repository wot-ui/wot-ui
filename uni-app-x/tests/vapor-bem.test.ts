// @vitest-environment node
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { compileString } from 'sass'
import { describe, expect, it } from 'vitest'
import { initPreContext, preCss } from '@dcloudio/uni-cli-shared'

const moduleRoot = path.resolve(__dirname, '../uni_modules/wot-ui-x')
function compile(body: string) {
  return compileString('@use "bem" as *;' + body, { loadPaths: [path.join(moduleRoot, 'styles')] }).css
}
// 夹具和 Button 均为普通规则，无关键帧；只对规则头进行选择器检查。
function selectors(css: string) {
  return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|\})\s*([^{}]+?)\s*\{/g)].flatMap(([, group]) =>
    group.split(',').map((s) => s.trim())
  )
}
describe('Vapor BEM 编译契约', () => {
  it('按原顺序输出块、元素和各自修饰符；不同块互不污染', () => {
    expect(
      selectors(
        compile(`@include b(input-number) { display: flex;
      @include e(icon) { width: 8px; @include m(active) { opacity: 1; } }
      @include m(block) { width: 100%; } }
      @include b(tag) { @include e(icon) { width: 6px; } }`)
      )
    ).toEqual(['.wd-input-number', '.wd-input-number__icon', '.wd-input-number__icon--active', '.wd-input-number--block', '.wd-tag__icon'])
  })
  it.each([
    '@include e(label) { color:red; }',
    '@include m(active) { color:red; }',
    '@include b(button) { @include b(tag) { color:red; } }',
    '@include b(button) { @include e(icon) { @include e(label) { color:red; } } }',
    '@include b(button) { @include m(block) { @include e(label) { color:red; } } }',
    '@include b(button) { @include m(block) { @include m(red) { color:red; } } }',
    '.wd-button { @include e(icon) { color:red; } }',
    '@include b(button) { &:hover { @include e(content) { color:red; } } }',
    '@include b(wd-button) { color:red; }',
    '@include b("a, .b") { color:red; }',
    '@include b(button) { @include e(foo--bar) { color:red; } }',
    '@include b(button) { @include e(foo, bar) { color:red; } }',
    '@include b(button) { @include m("a b") { color:red; } }',
    '@include b("") { color:red; }',
    '@include b(42) { color:red; }'
  ])('拒绝非法调用 %s', (scss) => expect(() => compile(scss)).toThrow())
  it('识别绕过 mixin 的关系选择器；Button 端专用边框不进入原生共用 CSS', () => {
    const single = /^\.wd-[a-z0-9_-]+$/
    const invalid = selectors(compile('@include b(button) { .child { color:red; } }')).filter((s) => !single.test(s))
    expect(invalid).toEqual(['.wd-button .child'])
    const file = path.join(moduleRoot, 'components/wd-button/index.scss')
    const scss = readFileSync(file, 'utf8')
    for (const platform of ['app', 'mp-weixin', 'h5'] as const) {
      initPreContext(platform, {}, undefined, true)
      const css = compileString(preCss(scss, file), { loadPaths: [path.dirname(file)] }).css
      expect(selectors(css).filter((s) => !single.test(s))).toEqual(platform === 'app' ? [] : ['.wd-button__native::after'])
    }
  })
})
