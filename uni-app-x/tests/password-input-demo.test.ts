import { mockPageRoot } from './helpers/page-root'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import PasswordInputPage from '../pages/password-input/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { expectThemeBackground } from './theme-pilot/platform'
import WdKey from '../uni_modules/wot-ui-x/components/wd-keyboard/key/wd-key.vue'
import WdKeyboard from '../uni_modules/wot-ui-x/components/wd-keyboard/wd-keyboard.vue'
import WdPasswordInput from '../uni_modules/wot-ui-x/components/wd-password-input/wd-password-input.vue'

const isWeb = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'h5'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({
  ready: [] as (() => void)[],
  show: [] as (() => void)[],
  hide: [] as (() => void)[],
  unload: [] as (() => void)[]
}))
vi.mock('@dcloudio/uni-app', () => ({
  onReady: (callback: () => void) => pageHooks.ready.push(callback),
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: { direction: { type: String, default: 'vertical' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub', 'data-direction': props.direction }, slots.default?.())
  }
})

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    WdKey,
    WdKeyboard,
    WdPasswordInput,
    'scroll-view': ScrollViewStub
  }
}

const EXPECTED_GROUPS = ['组件类型', '组件变体', '组件样式', '内容形态', '特殊用法', 'uni-app x 扩展与验证']
const EXPECTED_ITEMS = ['基本用法', '自定义长度', '格子间距', '明文展示', '提示信息', '随机键盘', '主题验证']
const EXPECTED_VALUES = ['123', '12', '123', '123', '123', '12']

mockPageRoot()
beforeEach(() => {
  vi.useFakeTimers()
  pageHooks.ready.length = 0
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowHeight: 812, safeAreaInsets: { bottom: 34 } }),
    onWindowResize: () => {},
    offWindowResize: () => {},
    createSelectorQuery() {
      let callback: ((rect: { width: number; height: number } | null) => void) | undefined
      const query = {
        in() {
          return query
        },
        select() {
          return query
        },
        boundingClientRect(next: typeof callback) {
          callback = next
          return query
        },
        exec() {
          callback?.({ width: 390, height: 800 })
        }
      }
      return query
    }
  })
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function settle() {
  await flush()
  await vi.advanceTimersByTimeAsync(0)
  await flush()
}

function normalizeBackground(value: string) {
  const probe = document.createElement('div')
  probe.style.backgroundColor = value
  return probe.style.backgroundColor
}

function mountPage() {
  return mount(PasswordInputPage, { global: pageGlobal, attachTo: document.body })
}

type Wrapper = ReturnType<typeof mountPage>

function passwords(wrapper: Wrapper) {
  return wrapper.findAllComponents(WdPasswordInput)
}

function keyboards(wrapper: Wrapper) {
  return wrapper.findAllComponents(WdKeyboard)
}

async function focusInput(input: ReturnType<typeof passwords>[number]) {
  await input.get('.wd-password-input__security').trigger(isWeb ? 'click' : 'touchstart')
  await settle()
}

async function activateKey(
  keyboard: ReturnType<typeof keyboards>[number],
  text: string | number | undefined,
  type: '' | 'delete' | 'extra' | 'close' = ''
) {
  const key = keyboard
    .findAllComponents(WdKey)
    .find((item) => (text === undefined ? item.props('type') === type : item.props('text') === text && item.props('type') === type))
  expect(key, `缺少按键：${String(text)}`).toBeTruthy()
  const wrapperEl = key!.get('.wd-keyboard__key-wrapper')
  if (isWeb) {
    await wrapperEl.trigger('click')
  } else {
    await wrapperEl.trigger('touchstart', { touches: [{ pageX: 10, pageY: 10 }] })
    await wrapperEl.trigger('touchend')
  }
  await settle()
}

async function pressKey(keyboard: ReturnType<typeof keyboards>[number], text: string | number | undefined, type: '' | 'delete' | 'extra' = '') {
  const key = keyboard
    .findAllComponents(WdKey)
    .find((item) => (text === undefined ? item.props('type') === type : item.props('text') === text && item.props('type') === type))
  expect(key, `缺少按键：${String(text)}`).toBeTruthy()
  key!.vm.$emit('press', text, type)
  await settle()
}

describe('PasswordInput Demo 结构对齐旧六例', () => {
  it('分组、条目顺序与六例顺序逐项保持', () => {
    const wrapper = mountPage()
    expect(wrapper.findAllComponents(DemoGroup).map((item) => item.props('title'))).toEqual(EXPECTED_GROUPS)
    expect(wrapper.findAllComponents(DemoGroupItem).map((item) => item.props('title'))).toEqual(EXPECTED_ITEMS)
    expect(passwords(wrapper)).toHaveLength(6)
    expect(keyboards(wrapper)).toHaveLength(6)
  })

  it('旧初值依次为 123 / 12 / 123 / 123 / 123 / 12', () => {
    const wrapper = mountPage()
    expect(passwords(wrapper).map((item) => item.props('modelValue'))).toEqual(EXPECTED_VALUES)
    expect(keyboards(wrapper).map((item) => item.props('modelValue'))).toEqual(EXPECTED_VALUES)
  })

  it('六例 props 联动：长度 4、间距 10、明文、提示与随机键盘', () => {
    const wrapper = mountPage()
    const list = passwords(wrapper)
    expect(list[0].props('length')).toBe(6)
    expect(list[1].props('length')).toBe(4)
    expect(list[2].props('gutter')).toBe(10)
    expect(list[3].props('mask')).toBe(false)
    expect(list[4].props('info')).toBe('密码为 6 位数字')
    expect(list[4].props('errorInfo')).toBe('')
    expect(keyboards(wrapper)[1].props('maxlength')).toBe(4)
    expect(keyboards(wrapper)[5].props('randomKeyOrder')).toBe(true)
    expect(list.filter((item) => item.props('focused') === false)).toHaveLength(6)
  })
})

describe('PasswordInput Demo 交互：仅当前键盘可见与错误校验', () => {
  it('点击任一密码格只打开对应键盘，并打开光标', async () => {
    const wrapper = mountPage()
    await focusInput(passwords(wrapper)[1])
    expect(passwords(wrapper)[1].props('focused')).toBe(true)
    expect(passwords(wrapper)[1].find('.wd-password-input__cursor').exists()).toBe(true)
    expect(keyboards(wrapper)[1].props('visible')).toBe(true)
    expect(keyboards(wrapper).filter((item) => item.props('visible') === true)).toHaveLength(1)

    await focusInput(passwords(wrapper)[3])
    expect(keyboards(wrapper)[1].props('visible')).toBe(false)
    expect(keyboards(wrapper)[3].props('visible')).toBe(true)
  })

  it('6 位且非 123456 显示“密码错误”，改为正确密码后清除', async () => {
    const wrapper = mountPage()
    await focusInput(passwords(wrapper)[4])
    const keyboard = keyboards(wrapper)[4]
    await pressKey(keyboard, 4, '')
    await pressKey(keyboard, 5, '')
    await pressKey(keyboard, 6, '')
    expect(keyboards(wrapper)[4].props('modelValue')).toBe('123456')
    expect(passwords(wrapper)[4].props('modelValue')).toBe('123456')
    expect(passwords(wrapper)[4].props('errorInfo')).toBe('')

    await pressKey(keyboard, undefined, 'delete')
    await pressKey(keyboard, 9, '')
    expect(passwords(wrapper)[4].props('errorInfo')).toBe('密码错误')
  })

  it('密码格不会渲染原生输入框，也不产生 update:modelValue', async () => {
    const wrapper = mountPage()
    const first = passwords(wrapper)[0]
    expect(first.find('input').exists()).toBe(false)
    expect(first.find('textarea').exists()).toBe(false)
    await focusInput(first)
    expect(first.emitted('update:modelValue')).toBeUndefined()
  })

  it('完整轻触不会立即回缩；点击遮罩关闭并释放滚动锁；支持连续真实输入删除与重复聚焦', async () => {
    const wrapper = mountPage()
    const first = passwords(wrapper)[0]
    const security = first.get('.wd-password-input__security')
    const scrollView = wrapper.get('.scroll-view-stub')
    expect(scrollView.attributes('data-direction')).toBe('vertical')

    if (isWeb) {
      // 模拟移动端浏览器单次轻触：touchstart 后若遮罩已挂起，同一手势合成 click 会落在遮罩上。
      await security.trigger('touchstart')
      await settle()
      const prematureOverlay = document.querySelector('.wd-overlay') as HTMLElement | null
      if (prematureOverlay) {
        prematureOverlay.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
      } else {
        await security.trigger('touchend')
        await security.trigger('click')
      }
      await settle()
    } else {
      await focusInput(first)
    }

    expect(keyboards(wrapper)[0].props('visible')).toBe(true)
    expect(first.props('focused')).toBe(true)
    expect(first.find('.wd-password-input__cursor').exists()).toBe(true)
    expect(document.querySelector('.wd-overlay')).not.toBeNull()
    expect(scrollView.attributes('data-direction')).toBe('none')

    // 真实按键 DOM 事件连续输入、达上限拦截、删除与再输入
    const kb0 = keyboards(wrapper)[0]
    await activateKey(kb0, 4, '')
    await activateKey(kb0, 5, '')
    await activateKey(kb0, 6, '')
    expect(first.props('modelValue')).toBe('123456')
    await activateKey(kb0, 7, '')
    expect(first.props('modelValue')).toBe('123456')
    await activateKey(kb0, undefined, 'delete')
    await activateKey(kb0, 9, '')
    expect(first.props('modelValue')).toBe('123459')

    // 点击遮罩关闭键盘并释放滚动锁
    const overlay = document.querySelector('.wd-overlay') as HTMLElement
    expect(overlay).not.toBeNull()
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await settle()
    await vi.advanceTimersByTimeAsync(300)
    await settle()
    expect(keyboards(wrapper)[0].props('visible')).toBe(false)
    expect(document.querySelector('.wd-overlay')).toBeNull()
    expect(scrollView.attributes('data-direction')).toBe('vertical')

    // 重复聚焦第二个输入框并通过额外空键收起
    await focusInput(passwords(wrapper)[1])
    expect(keyboards(wrapper)[1].props('visible')).toBe(true)
    expect(scrollView.attributes('data-direction')).toBe('none')
    await activateKey(keyboards(wrapper)[1], '', 'extra')
    await vi.advanceTimersByTimeAsync(300)
    await settle()
    expect(keyboards(wrapper)[1].props('visible')).toBe(false)
    expect(scrollView.attributes('data-direction')).toBe('vertical')

    // 打开时卸载释放滚动锁且无遗留定时器
    await focusInput(first)
    expect(scrollView.attributes('data-direction')).toBe('none')
    wrapper.unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('受控 visible 拒绝关闭、hideOnClickOutside=false 无遮罩、custom 完成键与 loading 键可正常触发', async () => {
    const refused = mount(WdKeyboard, {
      props: { visible: true, mode: 'custom', closeText: '完成', closeButtonLoading: true },
      attachTo: document.body
    })
    await settle()
    const ov = document.querySelector('.wd-overlay') as HTMLElement
    expect(ov).not.toBeNull()
    ov.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await settle()
    expect(refused.emitted('close')).toHaveLength(1)
    expect(refused.emitted('update:visible')).toEqual([[false]])
    expect(refused.props('visible')).toBe(true)
    const closeKey = refused.findAllComponents(WdKey).find((item) => item.props('type') === 'close')
    expect(closeKey).toBeTruthy()
    await activateKey(refused, '完成', 'close')
    expect(refused.emitted('close')).toHaveLength(2)
    refused.unmount()

    const noMask = mount(WdKeyboard, {
      props: { visible: true, hideOnClickOutside: false, closeText: '完成' },
      attachTo: document.body
    })
    await settle()
    expect(document.querySelector('.wd-overlay')).toBeNull()
    await noMask.get('.wd-keyboard__close').trigger('click')
    await settle()
    expect(noMask.emitted('close')).toHaveLength(1)
    expect(noMask.emitted('update:visible')).toEqual([[false]])
    noMask.unmount()
  })

  it('页面生命周期钩子已接入且可安全调用', async () => {
    mountPage()
    await settle()
    expect(pageHooks.ready).toHaveLength(1)
    pageHooks.ready[0]()
    expect(pageHooks.show).toHaveLength(1)
    expect(pageHooks.hide).toHaveLength(1)
    expect(pageHooks.unload).toHaveLength(1)
    pageHooks.hide[0]()
    pageHooks.show[0]()
    expect(() => pageHooks.unload[0]()).not.toThrow()
  })
})

describe('PasswordInput Demo 主题验证', () => {
  it('暗色与局部覆盖应用到原六例及其联动键盘', async () => {
    const wrapper = mountPage()
    const click = async (text: string) => {
      const button = wrapper.findAllComponents(WdButton).find((item) => item.props('text') === text)
      expect(button).toBeTruthy()
      button!.vm.$emit('click')
      await settle()
    }
    await click('切换暗色')
    expect(wrapper.findComponent(WdConfigProvider).props('theme')).toBe('dark')
    const cells = passwords(wrapper)[0]
      .findAll('.wd-password-input__item--bg')
      .map((item) => item.element as HTMLElement)
    expect(cells).toHaveLength(6)
    const expected = resolveTheme('dark')['password-input-bg']
    for (const cell of cells) expect(cell.style.backgroundColor).toBe(normalizeBackground(expected))
    await click('开启局部主题')
    expect(wrapper.get('.page-password-input__theme-note').text()).toContain('当前：暗色；局部主题：开启')
    for (const cell of cells) expect(cell.style.backgroundColor).toBe('rgb(238, 229, 255)')
    await focusInput(passwords(wrapper)[0])
    expectThemeBackground(
      (keyboards(wrapper)[0].get('.wd-keyboard').element as HTMLElement).style.backgroundColor,
      'keyboard-bg',
      'rgb(238, 229, 255)'
    )
  })
})
