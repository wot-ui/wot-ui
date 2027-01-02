import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { nextTick, h } from 'vue'
import fs from 'node:fs'
import path from 'node:path'
import sass from 'sass'
import ConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import Popover from '../uni_modules/wot-ui-x/components/wd-popover/wd-popover.vue'
import Tooltip from '../uni_modules/wot-ui-x/components/wd-tooltip/wd-tooltip.vue'
import { createFloatingQueue, floatingQueueKey } from '../uni_modules/wot-ui-x/components/wd-popover/queue'
import { resolvePopoverPosition, type PlacementType } from '../uni_modules/wot-ui-x/components/wd-popover/position'
const lifecycle = vi.hoisted(() => ({ hide: [] as (() => void)[], show: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({ onHide: (fn: () => void) => lifecycle.hide.push(fn), onShow: (fn: () => void) => lifecycle.show.push(fn) }))
enableAutoUnmount(afterEach)
let pending: (() => void)[] = []
let defer = false
let invalid = false
let contentWidth = 180
let targetWidth = 100
let targetHeight = 40
let queryCalls = 0
const rect = (width: number, height: number) => ({ width, height, top: 100, left: 50, bottom: 100 + height, right: 50 + width })
beforeEach(() => {
  vi.useFakeTimers()
  lifecycle.hide = []
  lifecycle.show = []
  pending = []
  defer = false
  invalid = false
  contentWidth = 180
  targetWidth = 100
  targetHeight = 40
  queryCalls = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      queryCalls++
      let selector = '',
        callback: (value: unknown) => void
      const query = {
        in() {
          return query
        },
        select(value: string) {
          selector = value
          return query
        },
        boundingClientRect(fn: typeof callback) {
          callback = fn
          return query
        },
        exec() {
          const value = invalid ? null : selector.includes('target') ? rect(targetWidth, targetHeight) : rect(contentWidth, 60)
          const complete = () => callback(value)
          if (defer) pending.push(complete)
          else complete()
        }
      }
      return query
    }
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})
async function settle() {
  for (let i = 0; i < 8; i++) await nextTick()
}
for (const [name, component] of [
  ['popover', Popover],
  ['tooltip', Tooltip]
] as const) {
  describe(name, () => {
    const factory = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
      mount(component, { props: { content: '提示文字', ...props }, slots: { default: '<text>触发</text>', ...slots } })
    it('Provider 生成组件键覆盖落到实际浮层，切换暗色重新解析', async () => {
      const wrapper = mount(ConfigProvider, {
        props: { themeVars: { [`${name}Bg`]: '#123456', [`${name}Color`]: '#abcdef', [`${name}ArrowSize`]: '6px', [`${name}ZIndex`]: '0' } },
        slots: { default: () => h(component, { content: '主题提示' }, { default: () => h('text', '触发') }) }
      })
      await settle()
      const floating = wrapper.findComponent(component)
      expect(floating.find(`.wd-${name}__container`).attributes('style')).toContain('background-color: rgb(18, 52, 86)')
      expect(floating.find(`.wd-${name}__inner`).attributes('style')).toContain('color: rgb(171, 205, 239)')
      const arrow = floating.get(`.wd-${name}__arrow`).element as HTMLElement
      expect(arrow.style.borderWidth).toBe('6px')
      expect(arrow.style.boxShadow).toBe('none')
      expect(floating.find(`.wd-${name}__pos`).attributes('style')).toContain('z-index: 0')
      const customArrowShadow = '0 2px 4px red'
      await wrapper.setProps({ themeVars: { [`${name}ArrowBoxShadow`]: customArrowShadow } })
      expect(arrow.style.boxShadow).toBe(customArrowShadow)
      await wrapper.setProps({ theme: 'dark', themeVars: {} })
      await settle()
      expect(arrow.style.boxShadow).toBe('none')
      expect((floating.find(`.wd-${name}__container`).element as HTMLElement).style.backgroundColor).toBe(
        (() => {
          const el = document.createElement('div')
          el.style.backgroundColor = resolveTheme('dark')[`${name}-bg`]
          return el.style.backgroundColor
        })()
      )
    })
    it('默认隐藏，点击同步 model 后才发 change/open；重复 open 不重复生命周期', async () => {
      const wrapper = factory()
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('display: none')
      await wrapper.find(`.wd-${name}__target`).trigger('click')
      await settle()
      expect(wrapper.emitted('update:modelValue')).toEqual([[true]])
      expect(wrapper.emitted('change')).toEqual([[{ show: true }]])
      expect(wrapper.emitted('open')).toHaveLength(1)
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('top: 54px')
      wrapper.vm.open()
      await settle()
      expect(wrapper.emitted('open')).toHaveLength(1)
    })
    it('初始 true、外部受控 false、离场完成隐藏且保留插槽', async () => {
      const wrapper = factory({ modelValue: true }, { content: '<text>自定义内容</text>' })
      await settle()
      expect(wrapper.text()).toContain('自定义内容')
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('opacity: 1')
      await wrapper.setProps({ modelValue: false })
      await settle()
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      await vi.advanceTimersByTimeAsync(350)
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('display: none')
      expect(wrapper.text()).toContain('自定义内容')
    })
    it('disabled 仅阻止用户切换，公开 open/close 仍可用', async () => {
      const wrapper = factory({ disabled: true, showClose: true })
      await wrapper.find(`.wd-${name}__target`).trigger('click')
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      wrapper.vm.open()
      await settle()
      await wrapper.find(`.wd-${name}__close`).trigger('click')
      expect(wrapper.emitted('close')).toBeUndefined()
      wrapper.vm.close()
      await settle()
      expect(wrapper.emitted('close')).toHaveLength(1)
    })
    it('动态方位、箭头和插槽尺寸使用最新测量', async () => {
      const wrapper = factory({ modelValue: true, placement: 'top-start' })
      await settle()
      contentWidth = 40
      wrapper.vm.updatePosition()
      await settle()
      expect(wrapper.find(`.wd-${name}__arrow`).attributes('style')).toContain('left: 15px')
      await wrapper.setProps({ placement: 'right-end', visibleArrow: false, offset: { x: 0, y: 7 } })
      await settle()
      expect(wrapper.find(`.wd-${name}__arrow`).exists()).toBe(false)
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('left: 105px')
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('bottom: 7px')
    })
    it('查询失败不显示错误位置；再次 updatePosition 能恢复', async () => {
      invalid = true
      const wrapper = factory({ modelValue: true })
      await settle()
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('opacity: 0')
      invalid = false
      wrapper.vm.updatePosition()
      await settle()
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('opacity: 1')
    })
    it('关闭后迟到测量不重新展示', async () => {
      defer = true
      const wrapper = factory({ modelValue: true })
      await settle()
      wrapper.vm.close()
      await settle()
      pending.forEach((fn) => fn())
      await settle()
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('display: none')
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('opacity: 0')
    })
    it('新测量先返回时，旧响应不能覆盖新方位', async () => {
      defer = true
      const wrapper = factory({ modelValue: true })
      await settle()
      const old = pending.splice(0)
      await wrapper.setProps({ placement: 'right' })
      await settle()
      pending.splice(0).forEach((fn) => fn())
      await settle()
      old.forEach((fn) => fn())
      await settle()
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('left: 114px')
    })
    it('页面隐藏使测量失效，恢复重测，快速开关不被旧离场隐藏', async () => {
      const wrapper = factory({ modelValue: true })
      await settle()
      lifecycle.hide.forEach((fn) => fn())
      await settle()
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('opacity: 0')
      lifecycle.show.forEach((fn) => fn())
      await settle()
      wrapper.vm.close()
      await settle()
      wrapper.vm.open()
      await settle()
      await vi.advanceTimersByTimeAsync(400)
      expect(wrapper.find(`.wd-${name}__pos`).attributes('style')).toContain('display: flex')
    })
    it('卸载注销队列并忽略迟到测量', async () => {
      const queue = createFloatingQueue(),
        spy = vi.spyOn(queue, 'add')
      defer = true
      const wrapper = mount(component, { props: { modelValue: true }, global: { provide: { [floatingQueueKey as symbol]: queue } } })
      await settle()
      wrapper.unmount()
      pending.forEach((fn) => fn())
      await settle()
      expect(spy).toHaveBeenCalledOnce()
      const count = wrapper.emitted('update:modelValue')?.length || 0
      queue.closeOther()
      expect(wrapper.emitted('update:modelValue')?.length || 0).toBe(count)
    })
  })
}
it('菜单 payload 与事件顺序为 model → menuclick → change → close', async () => {
  const events: string[] = []
  const content = [{ content: '已读', iconClass: 'check' }, { content: '清空' }]
  const wrapper = mount(Popover, {
    props: {
      modelValue: true,
      mode: 'menu',
      content,
      'onUpdate:modelValue': () => events.push('model'),
      onMenuclick: () => events.push('menuclick'),
      onChange: () => events.push('change'),
      onClose: () => events.push('close')
    }
  })
  await settle()
  await wrapper.findAll('.wd-popover__menu-item')[1].trigger('click')
  await settle()
  expect(events).toEqual(['model', 'menuclick', 'change', 'close'])
  expect(wrapper.emitted('menuclick')).toEqual([[{ item: content[1], index: 1 }]])
})
it('Popover 与 Tooltip 共用互斥队列，不跨局部提供者关闭', async () => {
  const queue = createFloatingQueue(),
    other = createFloatingQueue()
  const a = mount(Popover, { global: { provide: { [floatingQueueKey as symbol]: queue } } })
  const b = mount(Tooltip, { global: { provide: { [floatingQueueKey as symbol]: queue } } })
  const c = mount(Popover, { global: { provide: { [floatingQueueKey as symbol]: other } } })
  a.vm.open()
  c.vm.open()
  await settle()
  b.vm.open()
  await settle()
  expect(a.emitted('close')).toHaveLength(1)
  expect(c.emitted('close')).toBeUndefined()
})
describe('旧定位契约', () => {
  it.each([
    'top',
    'top-start',
    'top-end',
    'bottom',
    'bottom-start',
    'bottom-end',
    'left',
    'left-start',
    'left-end',
    'right',
    'right-start',
    'right-end'
  ] as PlacementType[])('%s 输出有限尺寸且不丢失方向', (placement) => {
    const result = resolvePopoverPosition(100, 40, 180, 60, placement, 0, true)
    expect(result.pop).not.toMatch(/NaN|undefined/)
    const side = placement.split('-')[0]
    expect(result.pop).toContain(
      ({ top: 'bottom: 54px', bottom: 'top: 54px', left: 'right: 114px', right: 'left: 114px' } as Record<string, string>)[side]
    )
  })
  it('保留居中忽略 offset 和数组第二项 0 的旧语义；对象 0 保留', () => {
    expect(resolvePopoverPosition(100, 40, 180, 60, 'bottom', 99, true).pop).toContain('left: 50px')
    expect(resolvePopoverPosition(100, 40, 180, 60, 'right-start', [7, 0], true).pop).toContain('top: 7px')
    expect(resolvePopoverPosition(100, 40, 180, 60, 'right-start', { x: 7, y: 0 }, true).pop).toContain('top: 0px')
  })
})
describe('Popover 锚点收紧与竞态取消回归 (#369)', () => {
  it('anchor 包裹 target 在前与 pos 在后，空白根节点不吞没外部点击', async () => {
    const onParentClick = vi.fn()
    const wrapper = mount({
      components: { Popover },
      template: '<view class="outer" @click="onParentClick"><popover content="提示"><text>按钮</text></popover></view>',
      setup: () => ({ onParentClick })
    })
    const anchor = wrapper.get('.wd-popover__anchor')
    const children = Array.from(anchor.element.children)
    expect(children).toHaveLength(2)
    expect(children[0].classList.contains('wd-popover__target')).toBe(true)
    expect(children[1].classList.contains('wd-popover__pos')).toBe(true)

    await wrapper.get('.wd-popover__target').trigger('click')
    await settle()
    expect(onParentClick).toHaveBeenCalledTimes(0)
    await wrapper.get('.wd-popover__pos').trigger('click')
    await settle()
    expect(onParentClick).toHaveBeenCalledTimes(0)
    await wrapper.get('.wd-popover').trigger('click')
    await settle()
    expect(onParentClick).toHaveBeenCalledTimes(1)
  })
  it('SCSS 契约：根节点左收紧、anchor 独立定位、兼容 block 与无显式宽度插槽且保留默认 z-index: 500', () => {
    const scssPath = path.resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-popover/index.scss')
    const raw = fs.readFileSync(scssPath, 'utf8')
    const css = sass.compile(scssPath).css
    expect(css).toMatch(/\.wd-popover\s*\{[^}]*align-items:\s*flex-start/)
    expect(css).toMatch(/\.wd-popover__anchor\s*\{[^}]*position:\s*relative/)
    expect(css).toMatch(/\.wd-popover__anchor\s*\{[^}]*display:\s*flex/)
    expect(css).toMatch(/\.wd-popover__anchor\s*\{[^}]*flex-direction:\s*column/)
    expect(css).toMatch(/\.wd-popover__anchor\s*\{[^}]*overflow:\s*visible/)
    expect(css).toMatch(/\.wd-popover__pos\s*\{[^}]*z-index:\s*500/)
    expect(css).toMatch(/\.wd-popover__anchor:has\(>\s*\.wd-popover__target\s*>\s*\.wd-button--block\)\s*\{[^}]*align-self:\s*stretch/)
    expect(css).toMatch(/\.wd-popover__anchor:has\(>\s*\.wd-popover__target\s*>\s*\.wd-button--block\)\s*\{[^}]*width:\s*100%/)
    expect(css).toMatch(/\.wd-popover__pos\s*\{[^}]*width:\s*max-content/)
    expect(css).toMatch(/\.wd-popover__pos\s*\{[^}]*max-width:\s*100vw/)
    // 确认仅在对应平台条件编译块内输出，避免 App Vapor 编译不支持的选择器或宽度关键字。
    expect(raw).toMatch(
      /\/\*\s*#ifdef WEB\s*\*\/[\s\S]*?\.wd-popover__anchor:has\(>\s*\.wd-popover__target\s*>\s*\.wd-button--block\)[\s\S]*?\/\*\s*#endif\s*\*\//
    )
    expect(raw).toMatch(
      /\/\*\s*#ifdef WEB \|\| MP-WEIXIN\s*\*\/[\s\S]*?\.wd-popover__pos[\s\S]*?width:\s*max-content[\s\S]*?max-width:\s*100vw[\s\S]*?\/\*\s*#endif\s*\*\//
    )
  })
  it('不同触发器宽度与四向/边角定位均按真实触发器尺寸计算并支持重测', async () => {
    targetWidth = 64
    targetHeight = 36
    const wrapper = mount(Popover, { props: { modelValue: true, placement: 'bottom', content: '提示' } })
    await settle()
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('left: 32px')
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('top: 50px')

    targetWidth = 120
    targetHeight = 44
    await wrapper.setProps({ placement: 'top-start' })
    await settle()
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('bottom: 58px')
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('left: 0px')

    await wrapper.setProps({ placement: 'right-end' })
    await settle()
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('left: 134px')

    targetWidth = 160
    await wrapper.setProps({ placement: 'left-start' })
    await settle()
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('right: 174px')

    targetWidth = 88
    wrapper.vm.updatePosition()
    await settle()
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('right: 102px')
  })
  it('在 nextTick 期间关闭、隐藏、重测或卸载不会发起过期查询或回写', async () => {
    const wrapper = mount(Popover, { props: { modelValue: true, content: '提示' } })
    await settle()
    queryCalls = 0
    wrapper.vm.updatePosition()
    wrapper.vm.close()
    await settle()
    expect(queryCalls).toBe(0)
    await vi.advanceTimersByTimeAsync(350)
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('display: none')

    wrapper.vm.open()
    await settle()
    queryCalls = 0
    wrapper.vm.updatePosition()
    lifecycle.hide.forEach((fn) => fn())
    await settle()
    expect(queryCalls).toBe(0)
    expect(wrapper.find('.wd-popover__pos').attributes('style')).toContain('opacity: 0')

    lifecycle.show.forEach((fn) => fn())
    await settle()
    queryCalls = 0
    wrapper.vm.updatePosition()
    wrapper.vm.updatePosition()
    await settle()
    // 每次读 target + content 两次；两次并发只应执行最新一次。
    expect(queryCalls).toBe(2)

    queryCalls = 0
    wrapper.vm.updatePosition()
    wrapper.unmount()
    await settle()
    expect(queryCalls).toBe(0)
  })
})
