import { readFileSync } from 'node:fs'
import path from 'node:path'
import { compileString } from 'sass'
import { initPreContext, preCss } from '@dcloudio/uni-cli-shared'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type ComponentMountingOptions } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdFab from '../uni_modules/wot-ui-x/components/wd-fab/wd-fab.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import {
  clampFabPosition,
  normalizeFabGap,
  reanchorFabValue,
  resolveFabBounds,
  resolveFabPosition,
  resolveFabSnap
} from '../uni_modules/wot-ui-x/components/wd-fab/geometry'
import { createFabMeasurement, readFabWindow, resolveFabTriggerSize } from '../uni_modules/wot-ui-x/components/wd-fab/measure'
import type { FabPosition } from '../uni_modules/wot-ui-x/components/wd-fab/types'

enableAutoUnmount(afterEach)

type QueryMode = 'ok' | 'fail' | 'delay'
let windowInfo = { windowWidth: 375, windowHeight: 667, windowTop: 0 }
let rect = { width: 60, height: 60 }
let queryMode: QueryMode = 'ok'
let pendingQueries: (() => void)[] = []
let resizeHandler: (() => void) | undefined
const currentPage = { name: 'fab-test-page' }

function stubUni() {
  vi.stubGlobal('getCurrentPages', () => [currentPage])
  vi.stubGlobal('uni', {
    getWindowInfo: () => windowInfo,
    createSelectorQuery() {
      let selector = ''
      const query: any = {
        in() {
          return query
        },
        select(value: string) {
          selector = value
          return query
        },
        boundingClientRect() {
          return query
        },
        exec(callback?: (rects: unknown) => void) {
          const rects = queryMode === 'fail' ? null : [{ width: rect.width, height: rect.height }]
          const run = () => callback?.(rects)
          if (queryMode === 'delay') pendingQueries.push(run)
          else run()
        }
      }
      void selector
      return query
    },
    onWindowResize(handler: () => void) {
      resizeHandler = handler
    },
    offWindowResize() {
      resizeHandler = undefined
    }
  })
}

beforeEach(() => {
  windowInfo = { windowWidth: 375, windowHeight: 667, windowTop: 0 }
  rect = { width: 60, height: 60 }
  queryMode = 'ok'
  pendingQueries = []
  resizeHandler = undefined
  stubUni()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountFab(props: Record<string, unknown> = {}, slots: ComponentMountingOptions<typeof WdFab>['slots'] = {}) {
  return mount(WdFab, { props, slots, attachTo: document.body })
}

function styleOf(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-fab').attributes('style') || ''
}

function positionOf(wrapper: ReturnType<typeof mount>) {
  const style = styleOf(wrapper)
  const top = /top:\s*(-?[\d.]+)px/.exec(style)
  const left = /left:\s*(-?[\d.]+)px/.exec(style)
  return { top: top ? Number(top[1]) : NaN, left: left ? Number(left[1]) : NaN }
}

function clickTrigger(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-fab__trigger-wrap button').trigger('click')
}

describe('Fab 基础契约与八位置', () => {
  it('默认 props 与旧版一致，根节点带自定义类/样式与层级', async () => {
    const wrapper = mountFab({ customClass: 'page-fab__custom', customStyle: 'opacity:0.9;', zIndex: 0 })
    await settle()
    expect(wrapper.find('.wd-fab').classes()).toEqual(expect.arrayContaining(['wd-fab', 'page-fab__custom']))
    expect(wrapper.props()).toMatchObject({
      active: false,
      type: 'primary',
      position: 'right-bottom',
      direction: 'top',
      disabled: false,
      inactiveIcon: 'plus',
      activeIcon: 'close',
      zIndex: 0,
      draggable: false,
      expandable: true
    })
    expect(wrapper.props('gap')).toEqual({})
    expect(styleOf(wrapper)).toContain('z-index: 0')
    expect(styleOf(wrapper)).toContain('opacity: 0.9;')
    expect(styleOf(wrapper)).toContain('visibility: visible')
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 299 })

    const button = wrapper.findComponent(WdButton)
    expect(button.props('size')).toBe('large')
    expect(button.props('round')).toBe(true)
    expect(button.find('.wd-button').attributes('style')).toContain('width: 60px')
    expect(button.find('.wd-button').attributes('style')).toContain('height: 60px')
    expect(button.findComponent(WdIcon).props('size')).toBe('32px')
  })

  it('八个位置全部按 gap 与真实触发器尺寸计算', async () => {
    const expected: Record<FabPosition, { top: number; left: number }> = {
      'left-top': { top: 16, left: 16 },
      'right-top': { top: 16, left: 299 },
      'left-bottom': { top: 591, left: 16 },
      'right-bottom': { top: 591, left: 299 },
      'left-center': { top: 303.5, left: 16 },
      'right-center': { top: 303.5, left: 299 },
      'top-center': { top: 16, left: 157.5 },
      'bottom-center': { top: 591, left: 157.5 }
    }
    for (const position of Object.keys(expected) as FabPosition[]) {
      const wrapper = mountFab({ position })
      await settle()
      expect(positionOf(wrapper)).toEqual(expected[position])
      wrapper.unmount()
    }
  })

  it('gap 显式 0 有效，未提供的边仍为 16', async () => {
    const wrapper = mountFab({ gap: { top: 0, left: 0, right: 0, bottom: 0 } })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 607, left: 315 })
    expect(normalizeFabGap({ top: 0, left: 0 })).toEqual({ top: 0, left: 0, right: 16, bottom: 16 })
  })

  it('大 gap / 小视口不产生负边界，中间位置仍居中', async () => {
    windowInfo = { windowWidth: 100, windowHeight: 100, windowTop: 0 }
    const gap = normalizeFabGap({ top: 100, right: 100, bottom: 100, left: 100 })
    const bounds = resolveFabBounds({ width: 100, height: 100, top: 0 }, gap, { width: 60, height: 60 })
    expect(bounds).toEqual({ minTop: 100, minLeft: 100, maxTop: 100, maxLeft: 100 })
    expect(resolveFabPosition('right-bottom', bounds)).toEqual({ top: 100, left: 100 })
    expect(clampFabPosition(-50, -50, bounds)).toEqual({ top: 100, left: 100 })
    expect(resolveFabSnap(100, 60, 100, bounds)).toEqual({ left: 100, direction: 'left' })

    const wrapper = mountFab({ position: 'left-top', gap: { top: 100, right: 100, bottom: 100, left: 100 } })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 100, left: 100 })
  })

  it('窗口尺寸变化后按声明位置重算八位置，中间位置重新居中', async () => {
    const wrapper = mountFab({ position: 'top-center' })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 16, left: 157.5 })

    windowInfo = { windowWidth: 500, windowHeight: 667, windowTop: 0 }
    resizeHandler?.()
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 16, left: 220 })
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')('H5 实际分支把 windowTop 并入固定定位', async () => {
    windowInfo = { windowWidth: 375, windowHeight: 667, windowTop: 24 }
    const wrapper = mountFab({ position: 'right-bottom' })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 615, left: 299 })
  })

  it('H5 windowTop 校准：includeTop=true 才并入顶部与总高度', () => {
    windowInfo = { windowWidth: 375, windowHeight: 667, windowTop: 24 }
    expect(readFabWindow(false)).toEqual({ width: 375, height: 667, top: 0 })
    expect(readFabWindow(true)).toEqual({ width: 375, height: 667, top: 24 })
    const bounds = resolveFabBounds(readFabWindow(true), normalizeFabGap({}), { width: 60, height: 60 })
    expect(bounds).toEqual({ minTop: 40, minLeft: 16, maxTop: 615, maxLeft: 299 })
    expect(reanchorFabValue(615, 40, 615, 40, 700)).toBe(700)
    expect(reanchorFabValue(300, 40, 615, 40, 700)).toBe(300)
  })
})

describe('Fab 测量失败、迟到与尺寸变化', () => {
  it('测量失败使用 56 兜底但仍可在后续真实测量后恢复', async () => {
    queryMode = 'fail'
    const wrapper = mountFab({ position: 'right-bottom' })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 595, left: 303 })

    queryMode = 'ok'
    rect = { width: 60, height: 60 }
    await wrapper.setProps({ position: 'right-top' })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 16, left: 299 })
  })

  it('触发器尺寸变化后重算并保持原贴边语义', async () => {
    const wrapper = mountFab({ position: 'right-bottom' })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 299 })

    rect = { width: 80, height: 80 }
    await wrapper.setProps({ disabled: true })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 571, left: 279 })
  })

  it('已成功测量后瞬时失败保留上次真实尺寸，不退回 56', async () => {
    const wrapper = mountFab({ position: 'right-bottom' })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 299 })

    queryMode = 'fail'
    await wrapper.setProps({ disabled: true })
    await settle()
    expect(positionOf(wrapper)).toEqual({ top: 591, left: 299 })
  })

  it('测量控制器丢弃超时后的迟到结果，新请求取消旧请求', async () => {
    vi.useFakeTimers()
    const pending: ((size: { width: number; height: number } | null) => void)[] = []
    const controller = createFabMeasurement((done) => pending.push(done), 500)

    const first = controller.measure()
    await vi.advanceTimersByTimeAsync(500)
    expect(await first).toBeNull()
    pending[0]?.({ width: 60, height: 60 })
    expect(await first).toBeNull()

    const second = controller.measure()
    const third = controller.measure()
    pending[2]?.({ width: 80, height: 80 })
    expect(await third).toEqual({ width: 80, height: 80 })
    expect(await second).toBeNull()

    controller.dispose()
    expect(await controller.measure()).toBeNull()
  })

  it('零尺寸、缺失节点与非法矩形都按测量失败处理', () => {
    expect(resolveFabTriggerSize(null)).toBeNull()
    expect(resolveFabTriggerSize([])).toBeNull()
    expect(resolveFabTriggerSize([null])).toBeNull()
    expect(resolveFabTriggerSize([{ width: 0, height: 60 }])).toBeNull()
    expect(resolveFabTriggerSize([{ width: 60, height: 0 }])).toBeNull()
    expect(resolveFabTriggerSize([{ width: 60, height: 60 }])).toEqual({ width: 60, height: 60 })
  })
})

describe('Fab 激活、插槽与公开方法', () => {
  it('普通点击切换内部状态并只派发 update:active，不派发 click', async () => {
    const wrapper = mountFab()
    await settle()
    expect(wrapper.findComponent(WdButton).props('icon')).toBe('plus')

    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.emitted('update:active')).toEqual([[true]])
    expect(wrapper.emitted('click')).toBeFalsy()
    expect(wrapper.findComponent(WdButton).props('icon')).toBe('close')
    expect(wrapper.find('.wd-fab__actions').exists()).toBe(true)

    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.emitted('update:active')).toEqual([[true], [false]])
  })

  it('expandable=false 时点击只派发 click，不展开也不写 active', async () => {
    const wrapper = mountFab({ expandable: false })
    await settle()
    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(wrapper.emitted('update:active')).toBeFalsy()
    expect(wrapper.find('.wd-fab__actions').exists()).toBe(false)
  })

  it('disabled 阻止默认 trigger，公共 open/close 不受限制且重复调用仍派发', async () => {
    const wrapper = mountFab({ disabled: true })
    await settle()
    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.emitted('click')).toBeFalsy()
    expect(wrapper.emitted('update:active')).toBeFalsy()
    expect(wrapper.findComponent(WdButton).props('disabled')).toBe(true)

    const vm = wrapper.vm as unknown as { open: () => void; close: () => void }
    vm.open()
    vm.open()
    vm.close()
    vm.close()
    expect(wrapper.emitted('update:active')).toEqual([[true], [true], [false], [false]])
  })

  it('trigger slot 接收 disabled，但组件不自动切换，用户自行接线', async () => {
    let slotDisabled: boolean | undefined
    const wrapper = mountFab(
      { disabled: true },
      {
        trigger: (scope: { disabled: boolean }) => {
          slotDisabled = scope.disabled
          return h('button', { class: 'slot-trigger' }, 'slot')
        }
      }
    )
    await settle()
    expect(slotDisabled).toBe(true)
    expect(wrapper.find('.slot-trigger').exists()).toBe(true)
    expect(wrapper.find('.wd-fab__trigger-wrap button.wd-fab__trigger').exists()).toBe(false)

    await wrapper.find('.slot-trigger').trigger('click')
    await settle()
    expect(wrapper.emitted('update:active')).toBeFalsy()
    expect(wrapper.find('.wd-fab__actions').exists()).toBe(false)
  })

  it('外部 active 只同步内部状态；内部切换不回写 props，形成非完全受控', async () => {
    const wrapper = mountFab({ active: false })
    await settle()
    await wrapper.setProps({ active: true })
    await settle()
    expect(wrapper.findComponent(WdButton).props('icon')).toBe('close')
    expect(wrapper.emitted('update:active')).toBeFalsy()

    await wrapper.setProps({ active: false })
    await settle()
    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.props('active')).toBe(false)
    expect(wrapper.findComponent(WdButton).props('icon')).toBe('close')
    expect(wrapper.emitted('update:active')).toEqual([[true]])
  })

  it('四方向类名齐全，默认插槽菜单只在展开后挂载', async () => {
    const slots = { default: () => h('view', { class: 'menu-item' }, [h('text', '菜单')]) }
    const wrapper = mountFab({ active: true, direction: 'top' }, slots)
    await settle()
    expect(wrapper.find('.wd-fab__actions').classes()).toContain('wd-fab__actions--top')
    expect(wrapper.find('.menu-item').exists()).toBe(true)

    for (const direction of ['right', 'bottom', 'left'] as const) {
      await wrapper.setProps({ direction })
      await settle()
      expect(wrapper.find('.wd-fab__actions').classes()).toContain(`wd-fab__actions--${direction}`)
    }
  })

  it('首次展开保留隐藏起始态，关闭后迟到的进入任务不能重新显示', async () => {
    vi.useFakeTimers()
    const wrapper = mountFab()
    await settle()
    const vm = wrapper.vm as unknown as { open: () => void; close: () => void }
    vm.open()
    await settle()
    const actions = () => wrapper.find('.wd-fab__actions').element as HTMLElement
    expect(actions().style.opacity).toBe('0')
    expect(actions().style.transform).toBe('translateY(40px)')
    await vi.advanceTimersByTimeAsync(32)
    expect(actions().style.opacity).toBe('1')
    expect(actions().style.transform).toBe('translateY(0px)')
    vm.close()
    await settle()
    await vi.advanceTimersByTimeAsync(300)
    expect(wrapper.find('.wd-fab__actions').exists()).toBe(false)

    vm.open()
    await settle()
    vm.close()
    await settle()
    await vi.advanceTimersByTimeAsync(32)
    expect(actions().style.opacity).toBe('0')
    await vi.advanceTimersByTimeAsync(268)
    expect(wrapper.find('.wd-fab__actions').exists()).toBe(false)
  })

  it('快速反向与卸载清理 local 动画定时器', async () => {
    vi.useFakeTimers()
    const wrapper = mountFab()
    await settle()
    await clickTrigger(wrapper)
    await settle()
    await clickTrigger(wrapper)
    await clickTrigger(wrapper)
    await vi.advanceTimersByTimeAsync(299)
    expect(wrapper.find('.wd-fab__actions').exists()).toBe(true)

    await clickTrigger(wrapper)
    await vi.advanceTimersByTimeAsync(300)
    await settle()
    expect(wrapper.find('.wd-fab__actions').exists()).toBe(false)

    await clickTrigger(wrapper)
    await settle()
    expect(wrapper.find('.wd-fab__actions').exists()).toBe(true)
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})

it('初始 active 的新实例会关闭同页已展开实例', async () => {
  const first = mountFab({ active: true })
  await settle()
  const second = mountFab({ active: true })
  await settle()
  expect(first.emitted('update:active')).toContainEqual([false])
  expect(second.find('.wd-fab__actions').exists()).toBe(true)
})

it('组件主题覆盖实际进入触发器尺寸、图标、菜单间距和层级', async () => {
  const wrapper = mount(WdConfigProvider, {
    props: {
      themeVars: { fabTriggerWidth: '72px', fabTriggerHeight: '64px', fabTriggerIconSize: '28px', fabActionsPadding: '21px', fabZIndex: '123' }
    },
    slots: { default: () => h(WdFab, { active: true }, { default: () => h('text', '菜单') }) }
  })
  await settle()
  expect(wrapper.findComponent(WdButton).props('customStyle')).toContain('width:72px')
  expect(wrapper.find('.wd-fab').attributes('style')).toContain('z-index: 123')
  expect(wrapper.find('.wd-fab__actions').attributes('style')).toContain('padding: 21px 0')
})

describe('Fab 动作区按钮居中上下文（#362）', () => {
  it('仅 default 动作区内的非 block wd-button 获得 wd-button--fab-action', async () => {
    const standalone = mount(WdButton, { props: { icon: 'heart-fill', round: true } })
    expect(standalone.find('.wd-button').classes()).not.toContain('wd-button--fab-action')
    standalone.unmount()

    const wrapper = mountFab(
      { active: true },
      {
        default: () => [
          h(WdButton, { class: 'action-a', icon: 'heart-fill', type: 'primary', round: true }),
          h(WdButton, { class: 'action-b', icon: 'star', type: 'success', round: true }),
          h(WdButton, { class: 'action-block', block: true, text: '块级' })
        ]
      }
    )
    await settle()
    expect(wrapper.find('.wd-fab__trigger').classes()).not.toContain('wd-button--fab-action')
    expect(wrapper.find('.action-a').classes()).toContain('wd-button--fab-action')
    expect(wrapper.find('.action-b').classes()).toContain('wd-button--fab-action')
    expect(wrapper.find('.action-block').classes()).toContain('wd-button--block')
    expect(wrapper.find('.action-block').classes()).not.toContain('wd-button--fab-action')
    wrapper.unmount()

    const customTrigger = mountFab(
      { active: true },
      {
        trigger: () => h(WdButton, { class: 'custom-trigger-btn', icon: 'menu', round: true }),
        default: () => h(WdButton, { class: 'slot-action-btn', icon: 'plus', round: true })
      }
    )
    await settle()
    expect(customTrigger.find('.custom-trigger-btn').classes()).not.toContain('wd-button--fab-action')
    expect(customTrigger.find('.slot-action-btn').classes()).toContain('wd-button--fab-action')
  })

  it('嵌套 wd-fab 不将外层动作区上下文泄漏给自身 trigger 或自定义 trigger', async () => {
    const wrapper = mountFab(
      { active: true },
      {
        default: () => [
          h(
            WdFab,
            { class: 'inner-default-fab', active: true },
            { default: () => h(WdButton, { class: 'inner-action-btn', icon: 'plus', round: true }) }
          ),
          h(
            WdFab,
            { class: 'inner-slot-fab', active: true },
            {
              trigger: () => h(WdButton, { class: 'inner-custom-trigger', icon: 'menu', round: true }),
              default: () => h(WdButton, { class: 'inner-slot-action', icon: 'star', round: true })
            }
          )
        ]
      }
    )
    await settle()
    expect(wrapper.find('.inner-default-fab .wd-fab__trigger').classes()).not.toContain('wd-button--fab-action')
    expect(wrapper.find('.inner-action-btn').classes()).toContain('wd-button--fab-action')
    expect(wrapper.find('.inner-custom-trigger').classes()).not.toContain('wd-button--fab-action')
    expect(wrapper.find('.inner-slot-action').classes()).toContain('wd-button--fab-action')
  })

  it('显式 custom-style align-self 保留在内联样式中', async () => {
    const wrapper = mountFab(
      { active: true },
      {
        default: () => h(WdButton, { class: 'action-explicit', icon: 'heart-fill', round: true, customStyle: 'align-self: flex-end;' })
      }
    )
    await settle()
    const el = wrapper.find('.action-explicit').element as HTMLElement
    expect(el.classList.contains('wd-button--fab-action')).toBe(true)
    expect(el.style.alignSelf).toBe('flex-end')
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'app')('App 条件分支下动态状态更新后重放显式 align-self', async () => {
    const Host = defineComponent({
      data: () => ({ disabled: false }),
      render() {
        return h(
          WdFab,
          { active: true },
          {
            default: () =>
              h(WdButton, {
                class: 'action-app-explicit',
                icon: 'heart-fill',
                round: true,
                disabled: this.disabled,
                customStyle: 'align-self: flex-end;'
              })
          }
        )
      }
    })
    const wrapper = mount(Host, { attachTo: document.body })
    await settle()
    const button = wrapper.find('.action-app-explicit').element as HTMLElement
    button.style.removeProperty('align-self')
    expect(button.style.getPropertyValue('align-self')).toBe('')
    await wrapper.setData({ disabled: true })
    await settle()
    expect(button.style.getPropertyValue('align-self')).toBe('flex-end')
  })

  it('四方向、不等尺寸按钮、非按钮插槽子节点与 fabActionsPadding 保持既有契约', async () => {
    const Host = defineComponent({
      data: () => ({ direction: 'top' as 'top' | 'right' | 'bottom' | 'left' }),
      render() {
        return h(
          WdConfigProvider,
          { themeVars: { fabActionsPadding: '20px' } },
          {
            default: () =>
              h(
                WdFab,
                { active: true, direction: this.direction },
                {
                  default: () => [
                    h(WdButton, { class: 'btn-sm', customStyle: 'width:32px;height:32px;padding:0;', icon: 'plus', round: true }),
                    h(WdButton, { class: 'btn-lg', customStyle: 'width:48px;height:48px;padding:0;', icon: 'star', round: true }),
                    h('view', { class: 'plain-slot-view' }, [h('text', '自定义')])
                  ]
                }
              )
          }
        )
      }
    })
    const wrapper = mount(Host)
    await settle()
    for (const direction of ['top', 'right', 'bottom', 'left'] as const) {
      await wrapper.setData({ direction })
      await settle()
      const horizontal = direction === 'left' || direction === 'right'
      expect(wrapper.find('.wd-fab__actions').classes()).toContain(`wd-fab__actions--${direction}`)
      expect(wrapper.find('.wd-fab__actions').attributes('style')).toContain(horizontal ? 'padding: 0px 20px' : 'padding: 20px 0px')
      expect(wrapper.find('.btn-sm').classes()).toContain('wd-button--fab-action')
      expect(wrapper.find('.btn-lg').classes()).toContain('wd-button--fab-action')
      expect(wrapper.find('.plain-slot-view').classes()).not.toContain('wd-button--fab-action')
    }
  })

  it('wd-button--fab-action 与 wd-fab/index.scss 在 app/mp-weixin/h5 下编译为平坦 BEM', () => {
    const componentsRoot = path.resolve(__dirname, '../uni_modules/wot-ui-x/components')
    const buttonFile = path.join(componentsRoot, 'wd-button/index.scss')
    const buttonScss = readFileSync(buttonFile, 'utf8')
    const fabFile = path.join(componentsRoot, 'wd-fab/index.scss')
    const fabScss = readFileSync(fabFile, 'utf8')
    const originalPlatform = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') as 'app' | 'mp-weixin' | 'h5'
    const originalUts = process.env.WOT_X_TEST_UTS_PLATFORM as 'app-android' | 'app-ios' | undefined
    const singleBem = /^\.wd-[a-z0-9_-]+$/
    const extractSelectors = (css: string) =>
      [
        ...css
          .replace(/@charset\s+[^;]+;/g, '')
          .replace(/\/\*[\s\S]*?\*\//g, '')
          .matchAll(/(?:^|\})\s*([^{}]+?)\s*\{/g)
      ].flatMap(([, group]) => group.split(',').map((s) => s.trim()))
    try {
      for (const platform of ['app', 'mp-weixin', 'h5'] as const) {
        initPreContext(platform, {}, undefined, true)
        const buttonCss = compileString(preCss(buttonScss, buttonFile), { loadPaths: [path.dirname(buttonFile)] }).css
        const fabActionMatch = buttonCss.match(/\.wd-button--fab-action\s*\{[^}]*\}/)
        expect(fabActionMatch?.[0]).toContain('align-self: center')
        const blockIndex = buttonCss.indexOf('.wd-button--block')
        const fabActionIndex = buttonCss.indexOf('.wd-button--fab-action')
        expect(fabActionIndex).toBeGreaterThan(-1)
        expect(fabActionIndex).toBeLessThan(blockIndex)
        const buttonInvalid = extractSelectors(buttonCss).filter((sel) => !singleBem.test(sel))
        expect(buttonInvalid).toEqual(platform === 'app' ? [] : ['.wd-button__native::after'])

        const fabCss = compileString(preCss(fabScss, fabFile), { loadPaths: [path.dirname(fabFile)] }).css
        for (const direction of ['top', 'right', 'bottom', 'left'] as const) {
          expect(fabCss).toContain(`.wd-fab__actions--${direction}`)
        }
        const fabInvalid = extractSelectors(fabCss).filter((sel) => !singleBem.test(sel))
        expect(fabInvalid).toEqual([])
      }
    } finally {
      initPreContext(originalPlatform, {}, originalUts, true)
    }
  })
})
