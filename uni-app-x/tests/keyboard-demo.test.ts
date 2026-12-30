import { mockPageRoot } from './helpers/page-root'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import KeyboardPage from '../pages/keyboard/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { expectThemeBackground } from './theme-pilot/platform'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCellGroup from '../uni_modules/wot-ui-x/components/wd-cell-group/wd-cell-group.vue'
import WdKeyboard from '../uni_modules/wot-ui-x/components/wd-keyboard/wd-keyboard.vue'
import WdKey from '../uni_modules/wot-ui-x/components/wd-keyboard/key/wd-key.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'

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
    WdCell,
    WdCellGroup,
    WdKeyboard,
    WdKey,
    WdPopup,
    WdToast,
    'scroll-view': ScrollViewStub
  }
}

let portalReady = true

const EXPECTED_GROUPS = ['组件类型', '组件变体', '特殊用法', 'uni-app x 扩展与验证']
const EXPECTED_ITEMS = ['键盘类型', '标题与额外按键', '绑定与弹层', '遮罩与点击外部', '根节点与安全区', '最大长度', '主题验证']
const EXPECTED_CELLS = [
  '默认键盘',
  '带右侧栏的键盘',
  '身份证键盘',
  '车牌号键盘(非受控)',
  '车牌号键盘(受控)',
  '带标题的键盘',
  '带取消按钮的键盘',
  'slot自定义标题',
  '多个额外按键',
  '随机数字键盘',
  '双向绑定',
  '展示蒙层',
  '透明遮罩（点击外部关闭）',
  '禁止点击外部收起',
  'rootPortal 外移',
  '安全区与关闭加载',
  'maxlength 3（00 可超一位）'
]

mockPageRoot(() => portalReady)
beforeEach(() => {
  portalReady = true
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
          callback?.(portalReady ? { width: 390, height: 800 } : { width: 0, height: 0 })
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

function mountPage() {
  return mount(KeyboardPage, { global: pageGlobal, attachTo: document.body })
}

type Wrapper = ReturnType<typeof mountPage>

function keyboards(wrapper: Wrapper) {
  return wrapper.findAllComponents(WdKeyboard)
}

function cells(wrapper: Wrapper) {
  return wrapper.findAllComponents(WdCell)
}

function cellByTitle(wrapper: Wrapper, title: string) {
  const cell = cells(wrapper).find((item) => item.props('title') === title)
  expect(cell, `缺少 Cell：${title}`).toBeTruthy()
  return cell!
}

async function clickCell(wrapper: Wrapper, title: string) {
  await cellByTitle(wrapper, title).get('.wd-cell').trigger('click')
  await settle()
}

async function pressKey(keyboard: ReturnType<typeof keyboards>[number], text: string | number, type: '' | 'delete' | 'extra' = '') {
  const key = keyboard.findAllComponents(WdKey).find((item) => item.props('text') === text && item.props('type') === type)
  expect(key, `缺少按键：${String(text)}`).toBeTruthy()
  key!.vm.$emit('press', text, type)
  await settle()
}

describe('Keyboard Demo 结构对齐旧页并追加平台验证', () => {
  it('分组与条目顺序逐项保持旧 Demo，诊断组放最后', () => {
    const wrapper = mountPage()
    expect(wrapper.findAllComponents(DemoGroup).map((item) => item.props('title'))).toEqual(EXPECTED_GROUPS)
    expect(wrapper.findAllComponents(DemoGroupItem).map((item) => item.props('title'))).toEqual(EXPECTED_ITEMS)
    expect(cells(wrapper).map((item) => item.props('title'))).toEqual(EXPECTED_CELLS)
    expect(keyboards(wrapper)).toHaveLength(17)
  })

  it('旧 Demo 的初值保持：绑定值均空，所有键盘初始隐藏', () => {
    const wrapper = mountPage()
    expect(cells(wrapper).filter((item) => item.props('value') === '')).toHaveLength(17)
    expect(keyboards(wrapper).every((item) => item.props('visible') === false)).toBe(true)
    expect(keyboards(wrapper).every((item) => item.props('modelValue') === '')).toBe(true)
  })

  it('旧 Demo 的 props 映射保持：模式、额外键、标题、随机、蒙层与车牌语言', () => {
    const list = keyboards(mountPage())
    expect(list[1].props('mode')).toBe('custom')
    expect(list[1].props('extraKey')).toBe('.')
    expect(list[1].props('closeText')).toBe('完成')
    expect(list[2].props('extraKey')).toBe('X')
    expect(list[3].props('title')).toBe('输入密码')
    // DOM 顺序保持旧页：第 5 个键盘是 slot 标题，随后才是多个额外按键。
    expect(list[4].props('extraKey')).toBe('.')
    expect(list[5].props('extraKey')).toEqual(['00', '.'])
    expect(list[6].props('randomKeyOrder')).toBe(true)
    expect(list[7].props('title')).toBe('键盘标题')
    expect(list[7].props('maxlength')).toBe(6)
    expect(list[8].props('modal')).toBe(true)
    expect(list[9].props('mode')).toBe('car')
    expect(list[9].props('autoSwitchLang')).toBe(true)
    expect(list[10].props('mode')).toBe('car')
    expect(list[10].props('carLang')).toBe('zh')
    expect(list[16].props('cancelText')).toBe('取消')
    expect(list[16].props('closeText')).toBe('完成')
  })
})

describe('Keyboard Demo 交互：互斥显示、Toast 反馈与受控语言', () => {
  it('点击入口只显示对应键盘；再次点击其他入口互斥', async () => {
    const wrapper = mountPage()
    await clickCell(wrapper, '默认键盘')
    expect(keyboards(wrapper)[0].props('visible')).toBe(true)
    expect(keyboards(wrapper).filter((item) => item.props('visible') === true)).toHaveLength(1)

    await clickCell(wrapper, '带右侧栏的键盘')
    expect(keyboards(wrapper)[0].props('visible')).toBe(false)
    expect(keyboards(wrapper)[1].props('visible')).toBe(true)
    expect(keyboards(wrapper).filter((item) => item.props('visible') === true)).toHaveLength(1)
  })

  it('input 与 delete 分别 Toast 输入值和“删除”', async () => {
    const wrapper = mountPage()
    await clickCell(wrapper, '默认键盘')
    keyboards(wrapper)[0].vm.$emit('input', 1)
    await settle()
    expect(wrapper.get('.wd-toast__msg').text()).toBe('1')

    keyboards(wrapper)[0].vm.$emit('delete')
    await settle()
    expect(wrapper.get('.wd-toast__msg').text()).toBe('删除')
  })

  it('关闭按钮通过 v-model:visible 收起当前键盘', async () => {
    const wrapper = mountPage()
    await clickCell(wrapper, '带标题的键盘')
    expect(keyboards(wrapper)[3].props('visible')).toBe(true)
    await keyboards(wrapper)[3].get('.wd-keyboard__close').trigger('click')
    await settle()
    expect(keyboards(wrapper)[3].props('visible')).toBe(false)
    expect(keyboards(wrapper).filter((item) => item.props('visible') === true)).toHaveLength(0)
  })

  it('取消按钮收起键盘并保留已输入值，不触发完成或清空', async () => {
    const wrapper = mountPage()
    await clickCell(wrapper, '带标题的键盘')
    await clickCell(wrapper, '带取消按钮的键盘')
    const target = keyboards(wrapper)[16]
    expect(target.props('visible')).toBe(true)
    expect(target.props('cancelText')).toBe('取消')
    await pressKey(target, 1, '')
    await pressKey(keyboards(wrapper)[16], 2, '')
    expect(keyboards(wrapper)[16].props('modelValue')).toBe('12')
    expect(cellByTitle(wrapper, '带取消按钮的键盘').props('value')).toBe('12')

    await keyboards(wrapper)[16].get('.wd-keyboard__cancel').trigger('click')
    await settle()
    expect(keyboards(wrapper)[16].props('visible')).toBe(false)
    expect(keyboards(wrapper)[16].props('modelValue')).toBe('12')
    expect(cellByTitle(wrapper, '带取消按钮的键盘').props('value')).toBe('12')
    expect(keyboards(wrapper).filter((item) => item.props('visible') === true)).toHaveLength(0)
  })

  it('车牌受控 v-model:car-lang 在页面内联动：ABC → 省份', async () => {
    const wrapper = mountPage()
    await clickCell(wrapper, '车牌号键盘(受控)')
    const car = keyboards(wrapper)[10]
    expect(car.findAllComponents(WdKey)).toHaveLength(38)
    await pressKey(car, 'ABC', 'extra')
    expect(keyboards(wrapper)[10].findAllComponents(WdKey)).toHaveLength(36)
    expect(
      keyboards(wrapper)[10]
        .findAllComponents(WdKey)
        .some((item) => item.props('text') === '省份')
    ).toBe(true)
  })

  it('maxlength=3 的 00 演示确有额外键，2 位后可追加到 4 位', async () => {
    const wrapper = mountPage()
    await clickCell(wrapper, 'maxlength 3（00 可超一位）')
    const target = keyboards(wrapper)[15]
    await pressKey(target, 1, '')
    await pressKey(target, 2, '')
    await pressKey(target, '00', 'extra')
    expect(target.props('modelValue')).toBe('1200')
  })

  it('maxlength=3 的演示：第四次按键被拒绝，值停在 3 位', async () => {
    const wrapper = mountPage()
    await clickCell(wrapper, 'maxlength 3（00 可超一位）')
    const target = keyboards(wrapper)[15]
    for (let index = 0; index < 3; index++) await pressKey(target, 1, '')
    expect(keyboards(wrapper)[15].props('modelValue')).toBe('111')
    await pressKey(target, 1, '')
    expect(keyboards(wrapper)[15].props('modelValue')).toBe('111')
  })
})

describe('Keyboard Demo 平台验证入口映射（静态 Props 与安全区）', () => {
  it('透明遮罩仍渲染 Popup 遮罩；点击可关闭；禁止点击外部时不渲染遮罩', async () => {
    const wrapper = mountPage()
    const transparent = keyboards(wrapper)[11].findComponent(WdPopup)
    expect(transparent.props('modal')).toBe(true)
    expect(transparent.props('modalStyle')).toBe('background-color:transparent;')
    expect(keyboards(wrapper)[12].findComponent(WdPopup).props('modal')).toBe(false)

    await clickCell(wrapper, '透明遮罩（点击外部关闭）')
    expect(keyboards(wrapper)[11].find('.wd-keyboard').exists()).toBe(true)
    await keyboards(wrapper)[11].findComponent(WdPopup).get('.wd-overlay').trigger('click')
    await settle()
    expect(keyboards(wrapper)[11].props('visible')).toBe(false)
  })

  it('rootPortal、关闭加载与安全区入口保持', async () => {
    const wrapper = mountPage()
    expect(keyboards(wrapper)[13].findComponent(WdPopup).props('rootPortal')).toBe(true)
    await clickCell(wrapper, 'rootPortal 外移')
    expect(keyboards(wrapper)[13].props('visible')).toBe(true)
    // rootPortal 内容外移到页面宿主，不在页面组件树内，改用文档查询确认实际渲染。
    expect(document.querySelector('.wd-keyboard')).not.toBeNull()
    await clickCell(wrapper, '安全区与关闭加载')
    expect(keyboards(wrapper)[14].props('closeButtonLoading')).toBe(true)
    expect(keyboards(wrapper)[14].find('.wd-loading').exists()).toBe(true)
    expect(keyboards(wrapper)[14].props('safeAreaInsetBottom')).toBe(true)
    expect((keyboards(wrapper)[14].get('.wd-keyboard').element as HTMLElement).style.paddingBottom).toBe('34px')
  })
})

describe('Keyboard Demo 主题验证', () => {
  it('切换暗色和局部主题会更新外移键盘实际节点', async () => {
    // 该场景只操作 rootPortal 示例，其余键盘和 Cell 列表由上面的页面交互用例覆盖。
    const ThemeKeyboard = defineComponent({
      inheritAttrs: false,
      props: { rootPortal: Boolean },
      setup(props, { attrs, slots }) {
        return () => (props.rootPortal ? h(WdKeyboard, { ...attrs, rootPortal: true }, slots) : null)
      }
    })
    const wrapper = mount(KeyboardPage, {
      attachTo: document.body,
      global: {
        components: { ...pageGlobal.components, WdKeyboard: ThemeKeyboard },
        stubs: { WdCellGroup: true, WdKey: true, WdToast: true }
      }
    })
    const click = async (text: string) => {
      const button = wrapper.findAllComponents(WdButton).find((item) => item.props('text') === text)
      expect(button).toBeTruthy()
      await button!.get('.wd-button__native').trigger('click')
      await settle()
    }
    await click('切换暗色')
    expect(wrapper.findComponent(WdConfigProvider).props('theme')).toBe('dark')
    await click('打开主题键盘')
    const root = wrapper.get('.wd-keyboard').element as HTMLElement
    const expected = resolveTheme('dark')['keyboard-bg']
    expectThemeBackground(root.style.backgroundColor, 'keyboard-bg', expected)
    await click('开启局部主题')
    expect(wrapper.get('.page-keyboard__theme-note').text()).toContain('当前：暗色；局部主题：开启')
    expectThemeBackground(root.style.backgroundColor, 'keyboard-bg', 'rgb(238, 229, 255)')
    await click('关闭局部主题')
    expectThemeBackground(root.style.backgroundColor, 'keyboard-bg', expected)
  })
})

describe('Keyboard 页面宿主就绪恢复', () => {
  it('宿主位于页面根布局，页面 ready 后重新测量初始化失败的宿主', async () => {
    portalReady = false
    const wrapper = mountPage()
    await flush()
    await vi.advanceTimersByTimeAsync(650)
    expect(document.querySelector('.wd-keyboard')).toBeNull()
    expect(wrapper.element.id).toMatch(/^wot-x-host-/)
    expect(pageHooks.ready).toHaveLength(1)
    portalReady = true
    pageHooks.ready[0]()
    await settle()
    await clickCell(wrapper, 'rootPortal 外移')
    expect(document.querySelector('.wd-keyboard')).not.toBeNull()
  })

  it('页面 ready 后仍测量失败，后续打开外移示例会重新测量', async () => {
    portalReady = false
    const wrapper = mountPage()
    await flush()
    pageHooks.ready[0]()
    await vi.advanceTimersByTimeAsync(650)
    await clickCell(wrapper, 'rootPortal 外移')
    await vi.advanceTimersByTimeAsync(650)
    expect(document.querySelector('.wd-keyboard')).toBeNull()
    portalReady = true
    await clickCell(wrapper, 'rootPortal 外移')
    expect(document.querySelector('.wd-keyboard')).not.toBeNull()
  })
})
