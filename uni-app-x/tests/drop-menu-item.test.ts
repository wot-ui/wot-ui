import { mockPageRoot } from './helpers/page-root'
import type { DropMenuItemChange } from '../uni_modules/wot-ui-x/components/wd-drop-menu-item/types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdDropMenuItem from '../uni_modules/wot-ui-x/components/wd-drop-menu-item/wd-drop-menu-item.vue'
import WdDropMenu from '../uni_modules/wot-ui-x/components/wd-drop-menu/wd-drop-menu.vue'
import { providePagePortal, type PagePortal } from '../uni_modules/wot-ui-x/composables/use-page-portal'
import type { DropMenuItemBeforeToggle } from '../uni_modules/wot-ui-x/components/wd-drop-menu-item/types'
import { createAnimationClock } from './animation-clock'

enableAutoUnmount(afterEach)

const ScrollView = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const globalOptions = { components: { 'scroll-view': ScrollView } }

let contentHeight = 200
let menuMeasureFails = false
let contentMeasureFails = false
let animationClock: ReturnType<typeof createAnimationClock>
const menuRect = { top: 100, bottom: 148, width: 390, height: 48 }

mockPageRoot()
beforeEach(() => {
  vi.useFakeTimers()
  animationClock = createAnimationClock()
  contentHeight = 200
  menuMeasureFails = false
  contentMeasureFails = false
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let selector = ''
      let scoped = false
      let callback: ((rect: unknown) => void) | undefined
      const query = {
        in(scope: object) {
          scoped = Boolean(scope)
          return query
        },
        select(value: string) {
          selector = value
          return query
        },
        boundingClientRect(value: (rect: unknown) => void) {
          callback = value
          return query
        },
        exec() {
          if (!callback) return
          const content = selector.includes('-content')
          if (!scoped || (content ? contentMeasureFails : menuMeasureFails)) {
            callback(null)
            return
          }
          callback(content ? { width: 390, height: contentHeight } : menuRect)
        }
      }
      return query
    },
    getWindowInfo: () => ({ windowHeight: 800 })
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function finish(ms = 200) {
  await animationClock.advance(ms)
  await settle(4)
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function mountItem(props: Record<string, unknown> = {}, slots?: Record<string, () => unknown>) {
  return mount(WdDropMenuItem, {
    props: {
      options: [
        { label: '全部', value: 0 },
        { label: '新款', value: 1, tip: '补充' }
      ],
      modelValue: 1,
      ...props
    },
    slots,
    global: globalOptions,
    attachTo: document.body
  })
}

describe('DropMenuItem 选项与值', () => {
  it('渲染 label、tip 和当前选中图标；空字符串与 0 都能命中', async () => {
    const wrapper = mountItem({
      options: [
        { label: '空字符串', value: '' },
        { label: '零', value: 0, tip: '零提示' }
      ],
      modelValue: 0
    })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    const options = wrapper.findAll('.wd-drop-item__option')
    expect(options).toHaveLength(2)
    expect(options[0].text()).toContain('空字符串')
    expect(options[1].text()).toContain('零')
    expect(options[1].text()).toContain('零提示')
    // 只有 value===0 的项显示选中图标。
    expect(options[0].find('.wd-icon').exists()).toBe(false)
    expect(options[1].find('.wd-icon').exists()).toBe(true)
  })

  it('valueKey/labelKey/tipKey 自定义时标题、选项与选择保持一致', async () => {
    const wrapper = mountItem({
      options: [
        { name: 'a', text: 'A 文本', hint: 'A 提示' },
        { name: 'b', text: 'B 文本', hint: 'B 提示' }
      ],
      modelValue: 'b',
      valueKey: 'name',
      labelKey: 'text',
      tipKey: 'hint'
    })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    const options = wrapper.findAll('.wd-drop-item__option')
    expect(options[1].text()).toContain('B 文本')
    expect(options[1].text()).toContain('B 提示')
    expect(options[0].find('.wd-icon').exists()).toBe(false)
    expect(options[1].find('.wd-icon').exists()).toBe(true)
    await options[0].trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['a'])
    expect(wrapper.emitted('change')?.[0]).toEqual([{ value: 'a', selectedItem: { name: 'a', text: 'A 文本', hint: 'A 提示' } }])
  })

  it('选择同值仍先 update:modelValue/change，再尝试关闭', async () => {
    const wrapper = mountItem({ modelValue: 1 })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    await wrapper.findAll('.wd-drop-item__option')[1].trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([1])
    expect(wrapper.emitted('change')?.[0]).toEqual([{ value: 1, selectedItem: { label: '新款', value: 1, tip: '补充' } }])
    expect((wrapper.vm as { getShowPop: () => boolean }).getShowPop()).toBe(false)
  })

  it('选择空字符串与 0 使用实际 valueKey，不再退回整个对象', async () => {
    const wrapper = mountItem({
      options: [
        { label: '空字符串', value: '' },
        { label: '零', value: 0 }
      ],
      modelValue: 1
    })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    await wrapper.findAll('.wd-drop-item__option')[0].trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([''])
    expect(wrapper.emitted('change')?.[0]).toEqual([{ value: '', selectedItem: { label: '空字符串', value: '' } }])
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    await wrapper.findAll('.wd-drop-item__option')[1].trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([0])
    expect(wrapper.emitted('change')?.[1]).toEqual([{ value: 0, selectedItem: { label: '零', value: 0 } }])
  })

  it('disabled 阻止选项选择，但 expose.open 不检查 disabled', async () => {
    const wrapper = mountItem({ disabled: true, modelValue: 1 })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    expect((wrapper.vm as { getShowPop: () => boolean }).getShowPop()).toBe(true)
    await wrapper.findAll('.wd-drop-item__option')[1].trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })
})

describe('DropMenuItem beforeToggle 异步否决', () => {
  it('同步 false、Promise reject 和抛错都阻止打开', async () => {
    const cases: DropMenuItemBeforeToggle[] = [
      () => false,
      () => Promise.reject(new Error('no')),
      () => {
        throw new Error('no')
      }
    ]
    for (const beforeToggle of cases) {
      const wrapper = mountItem({ beforeToggle })
      ;(wrapper.vm as { open: () => void }).open()
      await settle()
      expect((wrapper.vm as { getShowPop: () => boolean }).getShowPop()).toBe(false)
      expect(wrapper.find('.wd-drop-item__popup').exists()).toBe(false)
      expect(wrapper.emitted('open')).toBeUndefined()
    }
  })

  it('关闭钩子返回 false 时保持展开，且不回滚已提交的选择值', async () => {
    const calls: boolean[] = []
    const wrapper = mountItem({
      beforeToggle: ({ status }: { status: boolean }) => {
        calls.push(status)
        return status ? true : false
      }
    })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    await wrapper.findAll('.wd-drop-item__option')[0].trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([0])
    expect(wrapper.emitted<[DropMenuItemChange]>('change')?.[0]?.[0].value).toBe(0)
    expect(calls).toEqual([true, false])
    expect((wrapper.vm as { getShowPop: () => boolean }).getShowPop()).toBe(true)
  })

  it('已在目标状态时 open/close 不再执行钩子', async () => {
    const calls: boolean[] = []
    const wrapper = mountItem({
      beforeToggle: ({ status }: { status: boolean }) => {
        calls.push(status)
        return true
      }
    })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    expect(calls).toEqual([true])
    ;(wrapper.vm as { close: () => void }).close()
    await settle()
    ;(wrapper.vm as { close: () => void }).close()
    await settle()
    expect(calls).toEqual([true, false])
  })

  it('连续 toggle 只保留最新意图，旧 Promise 结果失效后仍完成关闭', async () => {
    const first = deferred<boolean>()
    const second = deferred<boolean>()
    const queue = [first, second]
    const calls: boolean[] = []
    const wrapper = mountItem({
      beforeToggle: ({ status }: { status: boolean }) => {
        calls.push(status)
        return queue.shift()!.promise
      }
    })
    ;(wrapper.vm as { toggle: () => void }).toggle()
    await settle()
    ;(wrapper.vm as { toggle: () => void }).toggle()
    await settle()
    expect(calls).toEqual([true])

    first.resolve(true)
    await settle()
    // 旧打开结果被丢弃；最新意图是关闭且当前本就未展开，无需再执行关闭钩子。
    expect(calls).toEqual([true])
    expect((wrapper.vm as { getShowPop: () => boolean }).getShowPop()).toBe(false)
    expect(wrapper.emitted('open')).toBeUndefined()

    // 未被消费的第二次 Promise 不再改变状态。
    second.resolve(true)
    await settle()
    expect((wrapper.vm as { getShowPop: () => boolean }).getShowPop()).toBe(false)
  })

  it('离场动画中重新打开时不被迟到的 afterLeave 隐藏，closed 不触发', async () => {
    const value = ref<string | number>(0)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdDropMenu,
              {},
              {
                default: () =>
                  h(WdDropMenuItem, {
                    title: '菜单',
                    options: [{ label: '一', value: 0 }],
                    modelValue: value.value,
                    'onUpdate:modelValue': (next: string | number) => (value.value = next)
                  })
              }
            )
        }
      }),
      { global: globalOptions, attachTo: document.body }
    )
    await settle()
    await wrapper.find('.wd-drop-menu__option').trigger('click')
    await settle()
    await finish(200)
    const item = wrapper.findComponent(WdDropMenuItem)
    expect(item.emitted('opened')).toHaveLength(1)
    ;(item.vm as { close: () => void }).close()
    await settle()
    expect(item.emitted('close')).toHaveLength(1)
    await finish(100)
    ;(item.vm as { open: () => void }).open()
    await settle()
    await finish(300)

    expect((item.vm as { getShowPop: () => boolean }).getShowPop()).toBe(true)
    expect(item.emitted('closed')).toBeUndefined()
    expect(item.emitted('opened')).toHaveLength(2)
  })

  it('关闭请求被最新钩子拒绝时保持展开', async () => {
    const wrapper = mountItem({ beforeToggle: ({ status }: { status: boolean }) => (status ? true : Promise.resolve(false)) })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    ;(wrapper.vm as { close: () => void }).close()
    await settle()
    expect((wrapper.vm as { getShowPop: () => boolean }).getShowPop()).toBe(true)
    expect(wrapper.emitted('close')).toBeUndefined()
  })

  it('卸载时未完成的钩子不会在之后提交状态或事件', async () => {
    const pending = deferred<boolean>()
    const wrapper = mountItem({ beforeToggle: () => pending.promise })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    wrapper.unmount()
    pending.resolve(true)
    await settle()
    expect(document.querySelector('.wd-drop-item__popup')).toBeNull()
  })
})

describe('DropMenuItem 面板、滚动与外移', () => {
  it('customPopupClass/Style 与显式 popupHeight 生效', async () => {
    const wrapper = mountItem({
      customPopupClass: 'custom-popup',
      customPopupStyle: 'border-bottom-left-radius:8px;',
      popupHeight: '300px'
    })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    const popup = wrapper.find('.wd-drop-item__popup')
    expect(popup.classes()).toContain('custom-popup')
    expect((popup.element as HTMLElement).style.borderBottomLeftRadius).toBe('8px')
    expect((popup.element as HTMLElement).style.maxHeight).toBe('300px')
    const scroll = wrapper.find('.wd-drop-item__scroll')
    expect((scroll.element as HTMLElement).style.height).toBe('300px')
  })

  it('长选项按可用高度滚动；内容测量失败时仍回退到有效高度', async () => {
    contentHeight = 1200
    const value = ref<string | number>(0)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdDropMenu,
              {},
              {
                default: () =>
                  h(WdDropMenuItem, {
                    title: '长列表',
                    options: Array.from({ length: 12 }, (_, index) => ({ label: `选项 ${index}`, value: index })),
                    modelValue: value.value,
                    'onUpdate:modelValue': (next: string | number) => (value.value = next)
                  })
              }
            )
        }
      }),
      { global: globalOptions, attachTo: document.body }
    )
    await settle()
    await wrapper.find('.wd-drop-menu__option').trigger('click')
    await settle()
    const scroll = wrapper.find('.wd-drop-item__scroll')
    // down 可用高度 800-148=652，默认 80% = 521.6px。
    expect((scroll.element as HTMLElement).style.height).toBe('521.6px')

    contentMeasureFails = true
    ;(wrapper.findComponent(WdDropMenuItem).vm as { close: () => void }).close()
    await settle()
    await finish(200)
    ;(wrapper.findComponent(WdDropMenuItem).vm as { open: () => void }).open()
    await settle()
    // 内容高度不可读时回退到有效可用高度，长列表仍可滚动而不是无限撑开。
    expect((wrapper.find('.wd-drop-item__scroll').element as HTMLElement).style.height).toBe('521.6px')
  })

  it('rootPortal 开启时遮罩与面板一起外移到页面宿主，层级保持 12/13', async () => {
    let page!: PagePortal
    const value = ref<string | number>(0)
    const wrapper = mount(
      defineComponent({
        setup() {
          page = providePagePortal({ usePageRoot: true })
          return () =>
            h('view', { id: page.targetId }, [
              h(
                WdDropMenu,
                {},
                {
                  default: () =>
                    h(WdDropMenuItem, {
                      title: '菜单',
                      options: [{ label: '一', value: 0 }],
                      modelValue: value.value,
                      rootPortal: true,
                      'onUpdate:modelValue': (next: string | number) => (value.value = next)
                    })
                }
              )
            ])
        }
      }),
      { global: globalOptions, attachTo: document.body }
    )
    await settle()
    await wrapper.find('.wd-drop-menu__option').trigger('click')
    await settle(24)
    const host = document.getElementById(page.targetId)!
    expect(host.querySelector('.wd-overlay')).toBeTruthy()
    expect(host.querySelector('.wd-drop-item__popup')).toBeTruthy()
    const layers = Array.from(host.querySelectorAll<HTMLElement>('.wd-root-portal')).map((node) => node.style.zIndex)
    expect(layers).toContain(['mp-weixin', 'mp-alipay'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') ? '12' : '1012')
    expect(layers).toContain(['mp-weixin', 'mp-alipay'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') ? '13' : '1013')
  })

  it('rootPortal 缺少页面宿主时明确失败，不静默退回页内', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mountItem({ rootPortal: true })
    ;(wrapper.vm as { open: () => void }).open()
    await settle()
    expect((wrapper.vm as { getShowPop: () => boolean }).getShowPop()).toBe(true)
    expect(wrapper.find('.wd-drop-item__popup').exists()).toBe(false)
    expect(warn.mock.calls.some((call) => String(call[0]).includes('missing-provider'))).toBe(true)
  })

  it('卸载后遮罩、面板和待处理测量都被清理', async () => {
    const value = ref<string | number>(0)
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdDropMenu,
              {},
              {
                default: () =>
                  h(WdDropMenuItem, {
                    title: '菜单',
                    options: [{ label: '一', value: 0 }],
                    modelValue: value.value,
                    'onUpdate:modelValue': (next: string | number) => (value.value = next)
                  })
              }
            )
        }
      }),
      { global: globalOptions, attachTo: document.body }
    )
    await settle()
    await wrapper.find('.wd-drop-menu__option').trigger('click')
    await settle()
    expect(wrapper.find('.wd-drop-item__popup').exists()).toBe(true)
    wrapper.unmount()
    await settle()
    expect(document.querySelector('.wd-drop-item__popup')).toBeNull()
    expect(document.querySelector('.wd-overlay')).toBeNull()
  })
})

it('开关开后旧打开决议不能授权新的打开请求', async () => {
  const old = deferred<boolean>()
  const fresh = deferred<boolean>()
  const hook = vi.fn().mockReturnValueOnce(old.promise).mockReturnValueOnce(fresh.promise)
  const wrapper = mountItem({ beforeToggle: hook })
  wrapper.vm.open()
  await settle()
  wrapper.vm.close()
  wrapper.vm.open()
  old.resolve(true)
  await settle()
  expect(hook).toHaveBeenCalledTimes(2)
  expect(wrapper.vm.getShowPop()).toBe(false)
  fresh.resolve(false)
  await settle()
  expect(wrapper.vm.getShowPop()).toBe(false)
})
