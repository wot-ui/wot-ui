import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import SwitchPage from '../pages/switch/index.uvue'
import WdDialog from '../uni_modules/wot-ui-x/components/wd-dialog/wd-dialog.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdSwitch from '../uni_modules/wot-ui-x/components/wd-switch/wd-switch.vue'
import type { Dialog, DialogOptions, DialogResult } from '../uni_modules/wot-ui-x/components/wd-dialog'
import { createSwitchDemo } from '../pages/switch/demo-state'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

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

async function settle(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function stubUni() {
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      const query = {
        in: () => query,
        select: () => query,
        boundingClientRect: (callback: (rect: unknown) => void) => {
          callback({ width: 390, height: 800 })
          return query
        },
        exec: () => {}
      }
      return query
    }
  })
}

function createFakeDialog() {
  const calls: Array<DialogOptions | string> = []
  let settleCurrent: ((result: DialogResult) => void) | null = null
  let rejectCurrent: ((result: DialogResult) => void) | null = null
  const dialog: Pick<Dialog, 'confirm'> = {
    confirm: vi.fn((options: DialogOptions | string = {}) => {
      calls.push(options)
      return new Promise<DialogResult>((resolve, reject) => {
        settleCurrent = resolve
        rejectCurrent = reject
      })
    })
  }
  return {
    dialog,
    calls,
    resolve: () => settleCurrent?.({ action: 'confirm' }),
    reject: () => rejectCurrent?.({ action: 'cancel' })
  }
}

function mountPage() {
  return mount(SwitchPage, { global: pageGlobal })
}

/** 与旧 uni-app/src/subPages/switch/Index.vue 逐一对照的初值。 */
const expectedModelValues: Array<boolean | string> = [
  true,
  '上班',
  true,
  false,
  true,
  false,
  true,
  true,
  false,
  false,
  true,
  false,
  true,
  true,
  true,
  true,
  false,
  false
]

describe('Switch Demo 状态（仅逻辑，不证明原生渲染与路由可达）', () => {
  it('13 个 v-model 初值与旧页面一致，checked4/checked9/checked10 继续共享', () => {
    const { dialog } = createFakeDialog()
    const demo = createSwitchDemo(dialog)
    expect([
      demo.checked1.value,
      demo.checked2.value,
      demo.checked3.value,
      demo.checked4.value,
      demo.checked5.value,
      demo.checked6.value,
      demo.checked7.value,
      demo.checked8.value,
      demo.checked9.value,
      demo.checked10.value,
      demo.checked11.value,
      demo.checked12.value,
      demo.checked13.value
    ]).toEqual([true, '上班', true, true, true, false, false, true, true, false, false, false, false])
    expect(demo.changes.value).toEqual([])
  })

  it('change 记录替代旧 console.log，不自行改 v-model', () => {
    const { dialog } = createFakeDialog()
    const demo = createSwitchDemo(dialog)
    demo.handleChange1({ value: false })
    demo.handleChange2({ value: '下班' })
    demo.handleChange3({ value: false })
    demo.handleChange5({ value: true })
    expect(demo.changes.value).toEqual([
      { source: 'checked1', value: false },
      { source: 'checked2', value: '下班' },
      { source: 'checked3', value: false },
      { source: 'checked7', value: true }
    ])
    expect(demo.checked1.value).toBe(true)
    expect(demo.checked2.value).toBe('上班')
  })

  it('beforeChange 走 useDialog().confirm：确认后 resolve true，取消/关闭 resolve false', async () => {
    const { dialog, calls, resolve, reject } = createFakeDialog()
    const demo = createSwitchDemo(dialog)

    const accepted = demo.beforeChange(true) as Promise<boolean>
    expect(dialog.confirm).toHaveBeenCalledWith('是否切换开关')
    expect(calls).toEqual(['是否切换开关'])
    resolve()
    await expect(accepted).resolves.toBe(true)

    const refused = demo.beforeChange(false) as Promise<boolean>
    expect(dialog.confirm).toHaveBeenCalledTimes(2)
    reject()
    await expect(refused).resolves.toBe(false)
  })

  it('异步确认：确认前 Promise 保持未决，确认后才回写允许切换', async () => {
    const { dialog, resolve } = createFakeDialog()
    const demo = createSwitchDemo(dialog)
    let settledValue: boolean | undefined
    const pending = (demo.beforeChange(true) as Promise<boolean>).then((value) => {
      settledValue = value
      return value
    })
    await settle()
    expect(settledValue).toBeUndefined()
    resolve()
    await expect(pending).resolves.toBe(true)
    expect(settledValue).toBe(true)
  })
})

describe('Switch 正式 Demo 页面（jsdom 仅验证结构与交互逻辑，不代表原生渲染）', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('保留旧版四个分组与示例顺序，搭配表单使用恢复 FormItem', () => {
    stubUni()
    const wrapper = mountPage()
    expect(wrapper.findAll('.demo-group__title').map((item) => item.text())).toEqual(['组件类型', '组件状态', '组件样式', '特殊样式'])
    expect(wrapper.findAll('.demo-group-item__title').map((item) => item.text())).toEqual([
      '基本用法',
      '修改值 active-value 、 inactive-value',
      '加载状态',
      '禁用状态',
      '自定义颜色 active-color 、 inactive-color',
      '文字描述',
      '自定义显示图标',
      '自定义动作图标',
      '形状',
      '自定义大小',
      '搭配表单使用',
      'before-change 修改前钩子函数'
    ])
    const formItem = wrapper.findComponent(WdFormItem)
    expect(formItem.exists()).toBe(true)
    expect(formItem.props('title')).toBe('搭配表单使用')
    expect(formItem.props('center')).toBe(true)
    expect(wrapper.find('.wd-cell').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Form / FormItem 尚未迁移')
  })

  it('18 个开关的初值与旧页面一致，含共享的 checked4/9/10', () => {
    stubUni()
    const wrapper = mountPage()
    const switches = wrapper.findAllComponents(WdSwitch)
    expect(switches).toHaveLength(18)
    expect(switches.map((item) => item.props('modelValue'))).toEqual(expectedModelValues)
  })

  it('状态、文案、图标、颜色、形状与尺寸属性逐一对应旧示例', () => {
    stubUni()
    const wrapper = mountPage()
    const switches = wrapper.findAllComponents(WdSwitch)
    expect(switches.map((item) => item.props('loading'))).toEqual([
      false,
      false,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false
    ])
    expect(switches.map((item) => item.props('disabled'))).toEqual([
      false,
      false,
      false,
      false,
      true,
      true,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false,
      false
    ])
    expect(switches[1].props('activeValue')).toBe('上班')
    expect(switches[1].props('inactiveValue')).toBe('下班')
    expect(switches[2].props('activeText')).toBe('上班')
    expect(switches[2].props('inactiveText')).toBe('下班')
    expect(switches[6].props('activeColor')).toBe('#12B886')
    expect(switches[6].props('inactiveColor')).toBe('#F14646')
    expect(switches[7].props('activeText')).toBe('上班')
    expect(switches[8].props('activeIcon')).toBe('check')
    expect(switches[8].props('inactiveIcon')).toBe('close')
    expect(switches[9].props('activeActionIcon')).toBe('check')
    expect(switches[9].props('inactiveActionIcon')).toBe('close')
    expect(switches[10].props('shape')).toBe('round')
    expect(switches[10].props('activeText')).toBe('全圆')
    expect(switches[10].props('inactiveText')).toBe('全圆')
    expect(switches[11].props('shape')).toBe('square')
    expect(switches[11].props('activeText')).toBe('直角')
    expect(switches[11].props('inactiveText')).toBe('直角')
    expect(switches.slice(12, 16).map((item) => item.props('size'))).toEqual([24, 32, 40, 48])
    expect(switches[12].props('modelValue')).toBe(true)
    expect(switches[16].props('size')).toBe('20')
    expect(switches[16].props('modelValue')).toBe(false)
    expect(typeof switches[17].props('beforeChange')).toBe('function')
  })

  it('加载状态与形状示例共用 checked9/checked10：任一处切换都同步', async () => {
    stubUni()
    const wrapper = mountPage()
    const switches = () => wrapper.findAllComponents(WdSwitch)
    expect(switches()[2].props('modelValue')).toBe(true)
    expect(switches()[10].props('modelValue')).toBe(true)

    await switches()[10].trigger('click')
    await settle()
    expect(switches()[10].props('modelValue')).toBe(false)
    expect(switches()[2].props('modelValue')).toBe(false)

    // 加载态示例本身被 loading 阻止点击，但共享值仍会跟随形状示例同步。
    await switches()[11].trigger('click')
    await settle()
    expect(switches()[11].props('modelValue')).toBe(true)
    expect(switches()[3].props('modelValue')).toBe(true)
  })

  it('四个尺寸共用 checked4：切换任意一个都同步到其余三个', async () => {
    stubUni()
    const wrapper = mountPage()
    const switches = () => wrapper.findAllComponents(WdSwitch)
    await switches()[14].trigger('click')
    await settle()
    expect(
      switches()
        .slice(12, 16)
        .map((item) => item.props('modelValue'))
    ).toEqual([false, false, false, false])
  })

  it('before-change 使用真实 wd-dialog：确认后切换，取消保持原值，无页面假确认区', async () => {
    stubUni()
    const wrapper = mountPage()
    const switches = () => wrapper.findAllComponents(WdSwitch)
    expect(wrapper.findComponent(WdDialog).exists()).toBe(true)
    expect(wrapper.find('.page-switch__confirm').exists()).toBe(false)
    expect(switches()[17].props('modelValue')).toBe(false)
    expect(wrapper.get('.page-switch__scroll').attributes('direction')).toBe('vertical')

    await switches()[17].trigger('click')
    await settle()
    expect(wrapper.get('.wd-dialog__title-text').text()).toBe('是否切换开关')
    expect(wrapper.get('.page-switch__scroll').attributes('direction')).toBe('none')
    expect(switches()[17].props('modelValue')).toBe(false)

    await wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__native').trigger('click')
    await settle(12)
    expect(switches()[17].props('modelValue')).toBe(true)

    await switches()[17].trigger('click')
    await settle()
    expect(wrapper.get('.wd-dialog__title-text').text()).toBe('是否切换开关')
    await wrapper.get('.wd-dialog__actions-btn--cancel .wd-button__native').trigger('click')
    await settle(12)
    expect(switches()[17].props('modelValue')).toBe(true)
  })

  it('离页触发 onUnload 时释放页面 Portal 宿主且不抛错', async () => {
    stubUni()
    const wrapper = mountPage()
    const switches = await switchesReady(wrapper)
    const unload = pageHooks.unload.at(-1)
    expect(typeof unload).toBe('function')
    expect(() => unload!()).not.toThrow()
    await settle()
    expect(switches).toHaveLength(18)

    for (const hide of pageHooks.hide) hide()
    pageHooks.show.length = 0
    pageHooks.hide.length = 0
    pageHooks.unload.length = 0
  })
})

async function switchesReady(wrapper: ReturnType<typeof mountPage>) {
  await settle()
  return wrapper.findAllComponents(WdSwitch)
}
