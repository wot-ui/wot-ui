// @vitest-environment node
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { initPreContext, parseJson, preJs } from '@dcloudio/uni-cli-shared'

/**
 * 源码级条件编译检查：jsdom 里的行为测试跑的是单一平台分支，
 * 这里直接对真实源码做预处理，确认三端各自留下的顺序策略与 zod 选项。
 * 只证明“分支与依赖取舍”，不代替目标编译或真机运行。
 */
const formVue = fileURLToPath(new URL('../uni_modules/wot-ui-x/components/wd-form/wd-form.vue', import.meta.url))
const zodTs = fileURLToPath(new URL('../uni_modules/wot-ui-x/components/wd-form/adapters/zod.ts', import.meta.url))
const formSource = fs.readFileSync(formVue, 'utf8')
const zodSource = fs.readFileSync(zodTs, 'utf8')

/**
 * 预处理上下文是进程级全局对象，initPreContext 会整表覆盖平台标记（不是只加不清），
 * 因此测试结束后用与 harness 相同的调用形态恢复到本次运行的平台，避免影响其他测试文件。
 */
const harnessPlatform = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') as 'app' | 'h5' | 'mp-weixin'

afterAll(() => {
  initPreContext(harnessPlatform, {}, undefined, true)
})

function preprocessFor(platform: 'app' | 'h5' | 'mp-weixin' | 'mp-alipay', source: string, filename: string) {
  initPreContext(platform, {}, undefined, true)
  return preJs(source, filename)
}

describe('Form 顺序模块的平台取舍（源码预处理，不是目标编译）', () => {
  it('App 保留公开元素树读取，不引入 order-vnode', () => {
    const code = preprocessFor('app', formSource, formVue)
    expect(code).toContain('readElementOrder(root.value)')
    expect(code).not.toContain('order-vnode')
    expect(code).not.toContain('readVNodeOrder')
    expect(code).not.toContain('observeVNodeOrder')
  })

  it('Web 使用隔离的只读 VNode 读取，并保留 childList 观察', () => {
    const code = preprocessFor('h5', formSource, formVue)
    expect(code).toContain('readVNodeOrder(instance)')
    expect(code).toContain('observeVNodeOrder')
    expect(code).toContain('./order-vnode')
    expect(code).not.toContain('readElementOrder')
  })

  it('微信只留注册顺序基线，不引入元素树与 VNode 依赖', () => {
    const code = preprocessFor('mp-weixin', formSource, formVue)
    expect(code).toMatch(/strategy = 'registration'/)
    expect(code).toContain('collection.snapshot().map((entry) => entry.id)')
    expect(code).not.toContain('order-vnode')
    expect(code).not.toContain('readVNodeOrder')
    expect(code).not.toContain('readElementOrder')
  })
})

describe('zodAdapter 的 jitless 平台分支（源码预处理）', () => {
  it('浏览器目标不传 jitless 选项', () => {
    const code = preprocessFor('h5', zodSource, zodTs)
    expect(code).not.toContain('{ jitless: true }')
    // 结构类型里的 jitless 字段属于公开形状，不随条件编译删除。
    expect(code).toContain('jitless?: boolean')
  })

  it('App、微信与支付宝目标保留 jitless 选项', () => {
    expect(preprocessFor('app', zodSource, zodTs)).toContain('{ jitless: true }')
    expect(preprocessFor('mp-weixin', zodSource, zodTs)).toContain('{ jitless: true }')
    expect(preprocessFor('mp-alipay', zodSource, zodTs)).toContain('{ jitless: true }')
  })
})

it('支付宝 Demo 开启 Zod 4 初始化所需的全局对象访问', () => {
  const manifest = fs.readFileSync(new URL('../manifest.json', import.meta.url), 'utf8')
  expect(parseJson(manifest, false, 'manifest.json')['mp-alipay'].compileOptions.globalObjectMode).toBe('enable')
})
