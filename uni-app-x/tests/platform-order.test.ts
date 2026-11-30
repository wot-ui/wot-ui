// @vitest-environment node
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { initPreContext, preJs } from '@dcloudio/uni-cli-shared'

const filename = fileURLToPath(new URL('../uni_modules/wot-ui-x/components/wd-tabs/wd-tabs.vue', import.meta.url))
const source = fs.readFileSync(filename, 'utf8')

describe('Tabs 平台依赖隔离（预处理检查，不代替目标编译）', () => {
  it.each(['app', 'h5', 'mp-weixin', 'mp-alipay'] as const)('%s 只留下对应的排序模块', (platform) => {
    initPreContext(platform, {}, undefined, true)
    const code = preJs(source, filename)
    if (platform === 'app') {
      expect(code).toContain('done(readElementOrder(panels.value))')
      expect(code).not.toContain('order-vnode')
      expect(code).not.toContain('readVNodeOrder')
    } else if (platform === 'mp-weixin' || platform === 'mp-alipay') {
      expect(code).toMatch(/strategy = 'registration'/)
      expect(code).toContain('done(registry.collection.snapshot().map((entry) => entry.id))')
      expect(code).not.toContain('order-vnode')
      expect(code).not.toContain('readVNodeOrder')
      expect(code).not.toContain('readElementOrder')
    } else {
      expect(code).toContain('./order-vnode')
      expect(code).toContain('done(readVNodeOrder(instance))')
      expect(code).not.toContain('readElementOrder')
    }
  })
})
