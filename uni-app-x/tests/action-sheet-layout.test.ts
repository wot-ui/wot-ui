import { expectThemeBackground } from './theme-pilot/platform'
import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdTransition from '../uni_modules/wot-ui-x/components/wd-transition/wd-transition.vue'
import {
  ACTION_SHEET_ACTIONS_MAX_HEIGHT_RATIO,
  ACTION_SHEET_FALLBACK_WINDOW_HEIGHT
} from '../uni_modules/wot-ui-x/components/wd-action-sheet/safe-area'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

// vitest 的 jsdom 环境里 import.meta.url 不是 file 协议，改用工作区相对路径。
const workspaceRoot = process.cwd().endsWith('uni-app-x') ? path.resolve(process.cwd(), '..') : process.cwd()
const componentDir = path.resolve(workspaceRoot, 'uni-app-x/uni_modules/wot-ui-x/components/wd-action-sheet')
const theme = resolveTheme('light')
const panelWidth = theme['action-sheet-panel-width']

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: { direction: { type: String, default: 'vertical' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub', 'data-direction': props.direction }, slots.default?.())
  }
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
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

async function mountSheet(props: Record<string, unknown> = {}) {
  const wrapper = mount(WdActionSheet, {
    props: { duration: 0, modelValue: true, safeAreaInsetBottom: false, ...props },
    global: { stubs: { 'scroll-view': ScrollViewStub } },
    attachTo: document.body
  })
  await settle()
  await vi.advanceTimersByTimeAsync(0)
  await settle()
  return wrapper
}

const actions = [{ name: 'A' }, { name: 'B' }]
const singlePanels = [
  { icon: 'user', title: 'P1' },
  { icon: 'star-fill', title: 'P2' },
  { icon: 'save', title: 'P3' }
]
const multiPanels = [
  [
    { icon: 'user', title: 'P1' },
    { icon: 'star-fill', title: 'P2' }
  ],
  [{ icon: 'save', title: 'P3' }]
]

describe('ActionSheet 布局：真实滚动容器与可测尺寸', () => {
  it('actions 使用纵向 scroll-view，高度约为窗口一半（不依赖 vh）', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowHeight: 812, safeAreaInsets: { bottom: 0 } }) })
    const wrapper = await mountSheet({ actions })
    const scroll = wrapper.get('.wd-action-sheet__actions')
    expect(scroll.attributes('data-direction')).toBe('vertical')
    expect((scroll.element as HTMLElement).style.maxHeight).toBe(`${Math.round(812 * ACTION_SHEET_ACTIONS_MAX_HEIGHT_RATIO)}px`)
    expect((scroll.element as HTMLElement).style.maxHeight).toBe('406px')
    // 旧实现用 overflow-y:auto；x 必须有真实 scroll-view。
    expect((scroll.element as HTMLElement).style.overflowY).toBe('')
  })

  it('无窗口信息时使用集中回退的半屏像素值，不输出 vh', async () => {
    const wrapper = await mountSheet({ actions })
    const scroll = wrapper.get('.wd-action-sheet__actions')
    expect((scroll.element as HTMLElement).style.maxHeight).toBe(
      `${Math.round(ACTION_SHEET_FALLBACK_WINDOW_HEIGHT * ACTION_SHEET_ACTIONS_MAX_HEIGHT_RATIO)}px`
    )
    expect((scroll.element as HTMLElement).style.maxHeight).not.toContain('vh')
  })

  it('每个 panels 行使用横向 scroll-view，单面板宽度 88px；一维只有一行', async () => {
    const oneRow = await mountSheet({ panels: singlePanels })
    const rowScrolls = oneRow.findAll('.wd-action-sheet__panels')
    expect(rowScrolls).toHaveLength(1)
    expect(rowScrolls[0].attributes('data-direction')).toBe('horizontal')
    expect((rowScrolls[0].get('.wd-action-sheet__panels-content').element as HTMLElement).style.width).toBe('264px')
    expect(oneRow.findAll('.wd-action-sheet__panel').map((panel) => (panel.element as HTMLElement).style.width)).toEqual([
      panelWidth,
      panelWidth,
      panelWidth
    ])

    const twoRows = await mountSheet({ panels: multiPanels })
    const scrolls = twoRows.findAll('.wd-action-sheet__panels')
    expect(scrolls).toHaveLength(2)
    expect(scrolls.map((scroll) => scroll.attributes('data-direction'))).toEqual(['horizontal', 'horizontal'])
    expect(twoRows.findAll('.wd-action-sheet__panel')).toHaveLength(3)
  })

  it('空 panels 不渲染滚动容器；一维/二维切换会重建行结构', async () => {
    const wrapper = await mountSheet({ panels: [] })
    expect(wrapper.find('.wd-action-sheet__panels-wrap').exists()).toBe(false)
    await wrapper.setProps({ panels: singlePanels })
    expect(wrapper.findAll('.wd-action-sheet__panels')).toHaveLength(1)
    await wrapper.setProps({ panels: multiPanels })
    expect(wrapper.findAll('.wd-action-sheet__panels')).toHaveLength(2)
  })
})

describe('ActionSheet 安全区与底部占位', () => {
  it('safeAreaInsetBottom 由组件局部按窗口 insets 补一次，不伪造 Popup prop', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowHeight: 812, safeAreaInsets: { bottom: 34 } }) })
    const wrapper = await mountSheet({ actions, cancelText: '取消', safeAreaInsetBottom: true })
    const root = wrapper.get('.wd-action-sheet')
    expect((root.element as HTMLElement).style.paddingBottom).toBe('34px')
    // 不能同时给 Popup 面板和子项留白，否则重复计入。
    const transition = wrapper.findComponent(WdTransition)
    expect((transition.element as HTMLElement).style.paddingBottom).toBe('')
    // 取消按钮的 padding-bottom 只来自自身内边距令牌，不叠加安全区。
    expect((wrapper.get('.wd-action-sheet__cancel').element as HTMLElement).style.paddingBottom).toBe(theme['padding-extra-loose'])
    expect(wrapper.findComponent(WdPopup).props()).not.toHaveProperty('safeAreaInsetBottom')
  })

  it('safeAreaInsetBottom=false 时底部占位为 0，不读取 insets', async () => {
    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowHeight: 812, safeAreaInsets: { bottom: 34 } }) })
    const wrapper = await mountSheet({ actions, safeAreaInsetBottom: false })
    expect((wrapper.get('.wd-action-sheet').element as HTMLElement).style.paddingBottom).toBe('0px')
  })

  it('只认 safeAreaInsets.bottom；不用 screenHeight - safeArea.bottom 跨端猜测', async () => {
    vi.stubGlobal('uni', { getSystemInfoSync: () => ({ screenHeight: 812, safeArea: { bottom: 778 } }) })
    const missing = await mountSheet({ actions, safeAreaInsetBottom: true })
    expect((missing.get('.wd-action-sheet').element as HTMLElement).style.paddingBottom).toBe('0px')

    vi.stubGlobal('uni', { getWindowInfo: () => ({ windowHeight: 812, safeAreaInsets: { bottom: 20 } }) })
    const present = await mountSheet({ actions, safeAreaInsetBottom: true })
    expect((present.get('.wd-action-sheet').element as HTMLElement).style.paddingBottom).toBe('20px')
  })

  it('窗口 resize 后重新读取底部安全区', async () => {
    let handler: (() => void) | undefined
    const info = { windowHeight: 812, safeAreaInsets: { bottom: 34 } }
    vi.stubGlobal('uni', {
      getWindowInfo: () => info,
      onWindowResize: (callback: () => void) => {
        handler = callback
      },
      offWindowResize: () => {
        handler = undefined
      }
    })
    const wrapper = await mountSheet({ actions, safeAreaInsetBottom: true })
    expect((wrapper.get('.wd-action-sheet').element as HTMLElement).style.paddingBottom).toBe('34px')
    info.safeAreaInsets = { bottom: 0 }
    handler?.()
    await settle()
    expect((wrapper.get('.wd-action-sheet').element as HTMLElement).style.paddingBottom).toBe('0px')
  })
})

describe('ActionSheet 视觉结构', () => {
  it('外层透明、内容自带背景与顶部圆角，标题高度/字重来自令牌', async () => {
    const wrapper = await mountSheet({ actions, title: '标题' })
    const transition = wrapper.findComponent(WdTransition)
    expect((transition.element as HTMLElement).style.backgroundColor).toBe('transparent')
    const root = wrapper.get('.wd-action-sheet')
    expectThemeBackground((root.element as HTMLElement).style.backgroundColor, 'action-sheet-bg', '#FFFFFFFF')
    expect((root.element as HTMLElement).style.borderRadius).toBe(`${theme['radius-large']} ${theme['radius-large']} 0 0`)
    expect((root.element as HTMLElement).style.overflow).toBe('hidden')
    const title = wrapper.get('.wd-action-sheet__title')
    expect((title.element as HTMLElement).style.height).toBe(theme['n-56'])
    expect((title.element as HTMLElement).style.backgroundColor).toBe('rgb(255, 255, 255)')
    expect((wrapper.get('.wd-action-sheet__title-text').element as HTMLElement).style.fontWeight).toBe(theme['font-weight-medium'])
  })

  it('无标题时 action 使用真实底边，替代旧伪元素；有标题时不画分隔线', async () => {
    const plain = await mountSheet({ actions })
    const borderBottom = (plain.findAll('.wd-action-sheet__action')[0].element as HTMLElement).style.borderBottom
    expect(borderBottom).toContain('1px')
    expect(borderBottom).toContain('solid')
    const titled = await mountSheet({ actions, title: '标题' })
    expect((titled.findAll('.wd-action-sheet__action')[0].element as HTMLElement).style.borderBottom).toBe('')
  })
})

describe('ActionSheet 令牌映射与原生样式约束', () => {
  it('41 个组件键及两处分隔线键全部解析为具体值，复合 padding 完整保留', () => {
    const tokens = Object.fromEntries(
      Object.entries(theme).filter(([name]) => name.startsWith('action-sheet-') || name === 'border-main' || name === 'stroke-main')
    )
    expect(Object.keys(tokens)).toHaveLength(43)
    for (const [name, value] of Object.entries(tokens)) {
      expect(value, `${name} 不应为空`).toBeTruthy()
      expect(String(value), `${name} 不应嵌套变量`).not.toMatch(/var\(|\$[a-z]/)
    }
    expect(tokens['action-sheet-panel-width']).toBe('88px')
    expect(tokens['action-sheet-bg']).toBe(theme['filled-oppo'])
    expect(tokens['action-sheet-radius']).toBe(theme['radius-large'])
    expect(tokens['action-sheet-action-padding']).toBe(`${theme['padding-extra-loose']} ${theme['padding-loose']}`)
    expect(tokens['action-sheet-gap-bg']).toBe(theme['filled-bottom'])
    expect(tokens['action-sheet-active-bg']).toBe(theme['filled-content'])
    expect(tokens['action-sheet-disabled-color']).toBe(theme['text-disabled'])
    expect(tokens['action-sheet-loading-size']).toBe(theme['n-20'])
    expect(tokens['border-main']).toBe(theme['coolgrey-3'])
    expect(tokens['stroke-main']).toBe(theme['n-1'])
  })

  it('样式与组件源码不使用伪元素、deep、overflow:auto 或 env 安全区', () => {
    const scss = fs.readFileSync(path.join(componentDir, 'index.scss'), 'utf8')
    const vue = fs.readFileSync(path.join(componentDir, 'wd-action-sheet.vue'), 'utf8')
    for (const source of [scss, vue]) {
      expect(source).not.toMatch(/::?(before|after)/)
      expect(source).not.toMatch(/:deep|>>>|\/deep\//)
      expect(source).not.toMatch(/overflow-y\s*:\s*auto|overflow\s*:\s*auto/)
      expect(source).not.toMatch(/env\(safe-area-inset-bottom\)/)
      expect(source).not.toMatch(/var\(--wot-/)
    }
  })
})
