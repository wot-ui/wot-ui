import { readPublishedCss } from './theme-pilot/published-css'
import { mockPageRoot } from './helpers/page-root'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// 原生 root-portal 不接受 to；使用原生标签替身，保留编译后的子节点数组及业务实例。
vi.mock('vue', async (importOriginal) => {
  const vue = await importOriginal<typeof import('vue')>()
  if ((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') !== 'mp-weixin') return vue
  return {
    ...vue,
    Teleport: 'root-portal-stub'
  }
})
vi.mock('@dcloudio/uni-app', () => ({
  onShow: () => {},
  onHide: () => {},
  onUnload: () => {}
}))

import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import NotifyPage from '../pages/notify/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdNotify from '../uni_modules/wot-ui-x/components/wd-notify/wd-notify.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'

enableAutoUnmount(afterEach)
mockPageRoot()

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = {
  components: { DemoGroup, DemoGroupItem, 'scroll-view': scrollViewStub }
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowTop: 0, windowBottom: 0 }),
    createSelectorQuery() {
      let scope: { $el: Element }, selector: string, callback: (rect: unknown) => void
      const query = {
        in(value: typeof scope) {
          scope = value
          return query
        },
        select(value: string) {
          selector = value
          return query
        },
        boundingClientRect(value: typeof callback) {
          callback = value
          return query
        },
        exec() {
          const measure = () => {
            const root = scope.$el
            const element = root instanceof Element ? (root.matches(selector) ? root : root.querySelector(selector)) : null
            callback(element ? { width: 390, height: 800 } : null)
          }
          if ((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin') nextTick(measure)
          else measure()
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
  document.body.innerHTML = ''
})

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function advance(ms: number) {
  await vi.advanceTimersByTimeAsync(ms)
  await settle()
}

function mountPage() {
  return mount(NotifyPage, { global: pageGlobal, attachTo: document.body })
}

function cellByTitle(wrapper: ReturnType<typeof mount>, title: string) {
  const cell = wrapper.findAllComponents(WdCell).find((item) => item.props('title') === title)
  expect(cell, title).toBeTruthy()
  return cell!
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  const button = wrapper.findAllComponents(WdButton).find((item) => item.props('text') === text)
  expect(button, text).toBeTruthy()
  return button!
}

async function clickButton(wrapper: ReturnType<typeof mount>, text: string) {
  await buttonByText(wrapper, text).get('button').trigger('click')
}

function notifyBySelector(wrapper: ReturnType<typeof mount>, selector: string) {
  const notify = wrapper.findAllComponents(WdNotify).find((item) => item.props('selector') === selector)
  expect(notify, selector).toBeTruthy()
  return notify!
}

function popupOf(wrapper: ReturnType<typeof mount>, selector: string) {
  return notifyBySelector(wrapper, selector).getComponent(WdPopup)
}

function visibleOf(wrapper: ReturnType<typeof mount>, selector: string) {
  return popupOf(wrapper, selector).props('modelValue') as boolean
}

describe('Notify 正式 Demo（jsdom 仅验证页面结构与交互逻辑，不代表原生渲染/路由）', { timeout: 20000 }, () => {
  it('保留旧分组顺序与旧示例标题，诊断组放末尾', async () => {
    const wrapper = mountPage()
    await settle()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual([
      '组件状态',
      '组件类型',
      '组件样式',
      '内容形态',
      'uni-app x 扩展与验证'
    ])
    const itemTitles = wrapper.findAll('.demo-group-item__title').map((item) => item.text())
    for (const title of [
      '基础用法',
      '自定义配置',
      '通知类型',
      '悬浮通知',
      '使用 Notify 组件',
      '时长与默认配置',
      'selector 隔离',
      '回调替代 emit',
      '安全区与内容',
      '插槽 / 受控 / 外移',
      '页面显隐与卸载'
    ]) {
      expect(itemTitles).toContain(title)
    }
    const vm = wrapper.vm as unknown as { visible: boolean; controlledVisible: boolean }
    expect(vm.visible).toBe(false)
    expect(vm.controlledVisible).toBe(false)
    expect(wrapper.find('.wd-notify').exists()).toBe(false)
  })

  it('旧示例逐项触发：基础、类型、floating、自定义配置与关闭按钮', async () => {
    const wrapper = mountPage()
    await settle()

    await cellByTitle(wrapper, '基础用法').trigger('click')
    await settle()
    expect(visibleOf(wrapper, '')).toBe(true)
    expect(notifyBySelector(wrapper, '').find('.wd-notify__text').text()).toBe('测试')
    expect(notifyBySelector(wrapper, '').find('.wd-notify--danger').exists()).toBe(true)
    await advance(3000)
    expect(visibleOf(wrapper, '')).toBe(false)

    await cellByTitle(wrapper, '成功通知').trigger('click')
    await settle()
    expect(notifyBySelector(wrapper, '').find('.wd-notify--success').exists()).toBe(true)
    expect(notifyBySelector(wrapper, '').find('.wd-notify__text').text()).toBe('通知内容')

    await cellByTitle(wrapper, '自定义位置').trigger('click')
    await settle()
    expect(popupOf(wrapper, '').props('position')).toBe('bottom')

    await cellByTitle(wrapper, '自定义时长').trigger('click')
    await settle()
    await advance(1000)
    expect(visibleOf(wrapper, '')).toBe(false)

    await cellByTitle(wrapper, '显示关闭按钮').trigger('click')
    await settle()
    expect(notifyBySelector(wrapper, '').find('.wd-notify__close').exists()).toBe(true)
    await advance(3500)
    expect(visibleOf(wrapper, '')).toBe(true)
    await notifyBySelector(wrapper, '').get('.wd-notify__close').trigger('click')
    await settle()
    expect(visibleOf(wrapper, '')).toBe(false)

    await cellByTitle(wrapper, '主要通知').trigger('click')
    await settle()
    expect(notifyBySelector(wrapper, '').find('.wd-notify--primary').exists()).toBe(true)

    // 悬浮通知与类型共用标题，通过最后一个匹配的 cell 触发 floating 示例。
    const floatingCells = wrapper.findAllComponents(WdCell).filter((item) => item.props('title') === '主要通知')
    expect(floatingCells).toHaveLength(2)
    await floatingCells[1].trigger('click')
    await settle()
    const floating = notifyBySelector(wrapper, '').find<HTMLElement>('.wd-notify--floating')
    expect(floating.exists()).toBe(true)
    expect(floating.element.style.borderRadius).toBe('8px')
    expect(floating.element.style.boxShadow).toContain('rgba')
    expect(notifyBySelector(wrapper, '').find('.wd-notify__close').exists()).toBe(true)
    await notifyBySelector(wrapper, '').get('.wd-notify__close').trigger('click')
    await settle()
  })

  it('内容形态的受控组件在 2000ms 后由父级关闭，不使用组件自动计时', async () => {
    const wrapper = mountPage()
    await settle()
    await cellByTitle(wrapper, '使用 Notify 组件').trigger('click')
    await settle()
    const vm = wrapper.vm as unknown as { visible: boolean }
    expect(vm.visible).toBe(true)
    expect(visibleOf(wrapper, 'visible')).toBe(true)
    expect(notifyBySelector(wrapper, 'visible').find('.page-notify__slot-text').text()).toBe('成功通知')
    await advance(1999)
    expect(visibleOf(wrapper, 'visible')).toBe(true)
    await advance(1)
    expect(vm.visible).toBe(false)
    expect(visibleOf(wrapper, 'visible')).toBe(false)
  })

  it('诊断：duration 0 常驻、正值→0 清理旧 timer、默认配置 set/reset', async () => {
    const wrapper = mountPage()
    await settle()
    await clickButton(wrapper, 'duration 0')
    await settle()
    expect(notifyBySelector(wrapper, '').find('.wd-notify__text').text()).toBe('duration 0 常驻')
    await advance(4000)
    expect(visibleOf(wrapper, '')).toBe(true)

    await clickButton(wrapper, '正值→0')
    await settle()
    await advance(100)
    expect(notifyBySelector(wrapper, '').find('.wd-notify__text').text()).toBe('改为 duration 0 常驻')
    await advance(4000)
    expect(visibleOf(wrapper, '')).toBe(true)

    await clickButton(wrapper, '设置默认配置')
    await clickButton(wrapper, '用默认配置显示')
    await settle()
    expect(notifyBySelector(wrapper, '').find('.wd-notify--success').exists()).toBe(true)
    expect(notifyBySelector(wrapper, '').find('.wd-notify__close').exists()).toBe(true)
    await advance(3500)
    expect(visibleOf(wrapper, '')).toBe(true)

    await clickButton(wrapper, '恢复默认配置')
    await cellByTitle(wrapper, '基础用法').trigger('click')
    await settle()
    expect(notifyBySelector(wrapper, '').find('.wd-notify--danger').exists()).toBe(true)
  })

  it('诊断：两个 selector 各自显示与关闭，互不影响', async () => {
    const wrapper = mountPage()
    await settle()
    await clickButton(wrapper, '显示主 selector')
    await clickButton(wrapper, '显示 second')
    await settle()
    expect(visibleOf(wrapper, '')).toBe(true)
    expect(visibleOf(wrapper, 'second')).toBe(true)
    expect(notifyBySelector(wrapper, 'second').find('.wd-notify--primary').exists()).toBe(true)

    await clickButton(wrapper, '关闭 second')
    await settle()
    expect(visibleOf(wrapper, '')).toBe(true)
    expect(visibleOf(wrapper, 'second')).toBe(false)
  })

  it('诊断：回调替代 emit，前缀/关闭插槽与 safeHeight/换行/数字 0', async () => {
    const wrapper = mountPage()
    await settle()
    await clickButton(wrapper, '带回调显示')
    await settle()
    const callbacks = wrapper.vm as unknown as {
      emitOpened: number
      emitClick: number
      emitClosed: number
      callbackOpened: number
      callbackClick: number
      callbackClosed: number
    }
    expect(callbacks.callbackOpened).toBe(1)
    expect(callbacks.emitOpened).toBe(0)
    await notifyBySelector(wrapper, '').get('.wd-notify').trigger('click')
    expect(callbacks.callbackClick).toBe(1)
    expect(callbacks.emitClick).toBe(0)
    await advance(1000)
    expect(callbacks.callbackClosed).toBe(1)
    expect(callbacks.emitClosed).toBe(0)

    await clickButton(wrapper, 'safeHeight 0')
    await settle()
    expect(popupOf(wrapper, '').props('customStyle')).toContain('margin-top:0px')
    await clickButton(wrapper, 'safeHeight 24')
    await settle()
    expect(popupOf(wrapper, '').props('customStyle')).toContain('margin-top:24px')

    await clickButton(wrapper, '换行文案')
    await settle()
    expect(notifyBySelector(wrapper, '').get('.wd-notify__text').text()).toBe('第一行\n第二行')
    expect(notifyBySelector(wrapper, '').get<HTMLElement>('.wd-notify__text').element.style.whiteSpace).toBe('nowrap')

    await clickButton(wrapper, '数字 0')
    await settle()
    expect(notifyBySelector(wrapper, '').get('.wd-notify__text').text()).toBe('0')

    await clickButton(wrapper, '打开插槽通知')
    await settle()
    expect(notifyBySelector(wrapper, 'slots').find('.page-notify__prefix-slot').exists()).toBe(true)
    expect(notifyBySelector(wrapper, 'slots').find('.page-notify__close-slot').exists()).toBe(true)
    expect(notifyBySelector(wrapper, 'slots').find('.wd-notify__text').text()).toBe('插槽通知内容')
    await notifyBySelector(wrapper, 'slots').get('.page-notify__close-slot').trigger('click')
    await settle()
    expect(visibleOf(wrapper, 'slots')).toBe(false)
  })

  it('诊断：受控拒绝关闭、异步更新与卸载重建', async () => {
    const wrapper = mountPage()
    await settle()
    const vm = wrapper.vm as unknown as { controlledVisible: boolean }
    await clickButton(wrapper, '打开受控通知')
    await settle()
    expect(vm.controlledVisible).toBe(true)
    expect(visibleOf(wrapper, 'controlled')).toBe(true)

    await clickButton(wrapper, '拒绝受控关闭')
    await notifyBySelector(wrapper, 'controlled').get('.wd-notify__close').trigger('click')
    await settle()
    expect(vm.controlledVisible).toBe(true)
    expect(visibleOf(wrapper, 'controlled')).toBe(true)
    expect(wrapper.text()).toContain('受控已拒绝关闭')

    await clickButton(wrapper, '允许受控关闭')
    await clickButton(wrapper, '改为异步更新')
    await notifyBySelector(wrapper, 'controlled').get('.wd-notify__close').trigger('click')
    await settle()
    expect(vm.controlledVisible).toBe(true)
    await advance(299)
    expect(vm.controlledVisible).toBe(true)
    await advance(1)
    expect(vm.controlledVisible).toBe(false)
    expect(visibleOf(wrapper, 'controlled')).toBe(false)

    await clickButton(wrapper, '卸载受控通知')
    await settle()
    expect(wrapper.findAllComponents(WdNotify).some((item) => item.props('selector') === 'controlled')).toBe(false)
    await clickButton(wrapper, '重建受控通知')
    await settle()
    expect(wrapper.findAllComponents(WdNotify).some((item) => item.props('selector') === 'controlled')).toBe(true)
    expect(visibleOf(wrapper, 'controlled')).toBe(false)
  })

  it('诊断：rootPortal 使用目标端外移，局部主题外移前后一致', async () => {
    const wrapper = mountPage()
    await settle()
    await clickButton(wrapper, '打开 rootPortal 通知')
    await advance(60)

    const portalNotify = notifyBySelector(wrapper, 'portal')
    expect(portalNotify.emitted('error')).toBeUndefined()
    const teleported = Array.from(document.querySelectorAll<HTMLElement>('.wd-root-portal')).find((item) => item.querySelector('.wd-notify--primary'))
    expect(teleported).toBeTruthy()
    if ((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') !== 'mp-weixin') {
      expect(teleported!.parentElement).toBe(wrapper.element)
    }
    expect(teleported!.style.getPropertyValue('--wot-primary-6')).toBe('')
    expect(readPublishedCss(teleported!.style, '--wot-button-primary-bg')).toBe('#6D28D9')
    expect(teleported!.querySelector('.wd-notify__text')?.textContent).toBe('rootPortal + 局部主题')

    await clickButton(wrapper, '切换局部主题')
    await settle()
    expect(readPublishedCss(teleported!.style, '--wot-button-primary-bg')).toBe('#C2410C')

    // 从实际渲染的外移节点触发关闭，微信不要求内容进入指定 to 宿主。
    const close = teleported!.querySelector<HTMLElement>('.wd-notify__close')
    expect(close).toBeTruthy()
    close!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await settle()
    expect(visibleOf(wrapper, 'portal')).toBe(false)
  })

  it('诊断：页面显隐只切换宿主活跃状态，不重放已到期通知', async () => {
    const wrapper = mountPage()
    await settle()
    const vm = wrapper.vm as unknown as { pageActive: boolean }
    expect(vm.pageActive).toBe(true)
    await clickButton(wrapper, '模拟页面隐藏')
    expect(vm.pageActive).toBe(false)
    expect(wrapper.text()).toContain('页面隐藏：通知计时按墙钟继续')
    await clickButton(wrapper, '恢复页面显示')
    expect(vm.pageActive).toBe(true)
    expect(wrapper.text()).toContain('页面恢复：已到期通知不会重放')
  })
})
