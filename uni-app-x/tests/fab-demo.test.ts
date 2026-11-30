import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import FabPage from '../pages/fab/index.uvue'
import WdFab from '../uni_modules/wot-ui-x/components/wd-fab/wd-fab.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import WdToast from '../uni_modules/wot-ui-x/components/wd-toast/wd-toast.vue'
import {
  FAB_CUSTOM_OPTIONS,
  FAB_DEFAULT_ACTIONS,
  FAB_DIRECTION_OPTIONS,
  FAB_PLAIN_ACTIONS,
  FAB_POSITION_OPTIONS,
  FAB_TEXT_ACTIONS,
  FAB_TYPE_OPTIONS,
  createFabDemo
} from '../pages/fab/demo-state'

enableAutoUnmount(afterEach)

const ScrollViewStub = defineComponent({
  name: 'scroll-view-stub',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const pageGlobal = {
  stubs: {
    'scroll-view': ScrollViewStub
  }
}

beforeEach(() => {
  vi.stubGlobal('getCurrentPages', () => [{ name: 'fab-demo-page' }])
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667, windowTop: 0 }),
    createSelectorQuery() {
      const query: any = {
        in() {
          return query
        },
        select() {
          return query
        },
        boundingClientRect() {
          return query
        },
        exec(callback?: (rects: unknown) => void) {
          callback?.([{ width: 60, height: 60 }])
        }
      }
      return query
    },
    onWindowResize: vi.fn(),
    offWindowResize: vi.fn()
  })
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 16) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function mountPage() {
  const wrapper = mount(FabPage, { global: pageGlobal, attachTo: document.body })
  await settle()
  return wrapper
}

function fabs(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdFab)
}

function clickFabTrigger(component: ReturnType<typeof mount>) {
  return component.find('.wd-fab__trigger-wrap button').trigger('click')
}

describe('Fab Demo 数据与初值', () => {
  it('选项顺序、菜单图标/类型/文案与旧页一致', () => {
    expect(FAB_TYPE_OPTIONS.map((item) => item.value)).toEqual(['primary', 'success', 'warning', 'danger', 'info'])
    expect(FAB_POSITION_OPTIONS.map((item) => item.value)).toEqual([
      'left-top',
      'right-top',
      'left-center',
      'right-center',
      'top-center',
      'bottom-center',
      'left-bottom',
      'right-bottom'
    ])
    expect(FAB_DIRECTION_OPTIONS.map((item) => item.value)).toEqual(['top', 'bottom', 'right', 'left'])
    expect(FAB_CUSTOM_OPTIONS.map((item) => item.value)).toEqual(['default', 'withText', 'plain', 'text'])
    expect(FAB_DEFAULT_ACTIONS.map((item) => [item.icon, item.type, item.message])).toEqual([
      ['heart-fill', 'primary', '一键三连'],
      ['star', 'success', '我要收藏'],
      ['gift', 'danger', '我要投币'],
      ['thumb-up', 'warning', '我要点赞']
    ])
    expect(FAB_PLAIN_ACTIONS.map((item) => item.message)).toEqual(['设置', '分享', '编辑'])
    expect(FAB_TEXT_ACTIONS.map((item) => item.message)).toEqual(['复制', '删除'])
  })

  it('初值 primary / left-bottom / top / false，plain-text 切换显式接线', () => {
    const feedback = vi.fn()
    const demo = createFabDemo(feedback)
    expect(demo.type.value).toBe('primary')
    expect(demo.position.value).toBe('left-bottom')
    expect(demo.direction.value).toBe('top')
    expect(demo.disabled.value).toBe(false)
    expect(demo.draggable.value).toBe(false)
    expect(demo.active.value).toBe(false)
    expect(demo.active2.value).toBe(false)
    expect(demo.active3.value).toBe(false)
    expect(demo.useTriggerSlot.value).toBe(false)
    expect(demo.useVariantSlot.value).toBe(false)
    expect(demo.useTextSlot.value).toBe(false)

    demo.togglePlain()
    demo.togglePlain()
    demo.toggleText()
    expect(demo.active2.value).toBe(false)
    expect(demo.active3.value).toBe(true)

    demo.handleCustomClick()
    demo.showMessage('一键三连')
    expect(feedback.mock.calls).toEqual([['分享给朋友'], ['一键三连']])
  })
})

describe('Fab Demo 页面结构与正式示例', () => {
  it('分组、条目顺序与旧页一致，两个探针排在正式示例之后', async () => {
    const wrapper = await mountPage()
    expect(wrapper.findAll('.demo-group__title').map((title) => title.text())).toEqual([
      '组件类型',
      '组件变体',
      '组件状态',
      '特殊样式',
      'uni-app x 扩展与验证'
    ])
    expect(wrapper.findAll('.demo-group-item__title').map((title) => title.text())).toEqual([
      '悬浮按钮主题色',
      '悬浮按钮位置',
      '菜单弹出方向',
      '禁用',
      '可拖动',
      '切换展示',
      '自定义触发器',
      '同页两个 Fab 互斥'
    ])
    const list = fabs(wrapper)
    expect(list).toHaveLength(3)
    expect(list[0].props()).toMatchObject({
      type: 'primary',
      position: 'left-bottom',
      direction: 'top',
      disabled: false,
      draggable: false,
      active: false,
      expandable: true
    })
    expect(list[1].props()).toMatchObject({ position: 'left-center', direction: 'right', type: 'primary' })
    expect(list[2].props()).toMatchObject({ position: 'right-center', direction: 'left', type: 'info' })
    expect(wrapper.findComponent(WdToast).exists()).toBe(true)
  })

  it('默认四菜单保留图标/类型，点击菜单使用页面内 Toast 反馈', async () => {
    const wrapper = await mountPage()
    const main = fabs(wrapper)[0]
    await clickFabTrigger(main)
    await settle()
    expect(fabs(wrapper)[0].props('active')).toBe(true)

    const menus = main.findAllComponents(WdButton).filter((button) => button.classes().includes('page-fab__button'))
    expect(menus).toHaveLength(4)
    for (const menu of menus) {
      const style = (menu.find('.wd-button').element as HTMLElement).style
      expect(style.width).toBe('32px')
      expect(style.height).toBe('32px')
      expect(style.padding).toBe('0px')
      expect(style.alignSelf).toBe('center')
    }
    expect(menus.map((button) => [button.props('icon'), button.props('type')])).toEqual([
      ['heart-fill', 'primary'],
      ['star', 'success'],
      ['gift', 'danger'],
      ['thumb-up', 'warning']
    ])

    await menus[0].find('button').trigger('click')
    await settle(24)
    expect(wrapper.find('.wd-toast__msg').text()).toBe('一键三连')
  })

  it('plain/text 触发器显式绑定 active2/active3，组件本身仍不自动 toggle', async () => {
    const wrapper = await mountPage()
    const radioGroups = wrapper.findAllComponents(WdRadioGroup)
    const customTypeGroup = radioGroups[radioGroups.length - 1]

    await customTypeGroup.vm.$emit('update:modelValue', 'plain')
    await settle()
    let main = fabs(wrapper)[0]
    expect(main.props('position')).toBe('right-bottom')
    expect(main.props('active')).toBe(false)
    const plainTrigger = main.findAllComponents(WdButton)[0]
    expect(plainTrigger.props('variant')).toBe('plain')
    await plainTrigger.find('button').trigger('click')
    await settle()
    main = fabs(wrapper)[0]
    expect(main.props('active')).toBe(true)
    expect(main.find('.wd-fab__actions').exists()).toBe(true)

    await customTypeGroup.vm.$emit('update:modelValue', 'text')
    await settle()
    main = fabs(wrapper)[0]
    expect(main.props('direction')).toBe('bottom')
    expect(main.props('active')).toBe(false)
    const textTrigger = main.findAllComponents(WdButton)[0]
    expect(textTrigger.props('variant')).toBe('text')
    await textTrigger.find('button').trigger('click')
    await settle()
    expect(fabs(wrapper)[0].props('active')).toBe(true)
  })

  it('withText 触发器走用户点击职责并保留 Toast', async () => {
    const wrapper = await mountPage()
    const radioGroups = wrapper.findAllComponents(WdRadioGroup)
    await radioGroups[radioGroups.length - 1].vm.$emit('update:modelValue', 'withText')
    await settle()
    const main = fabs(wrapper)[0]
    expect(main.props('expandable')).toBe(false)
    const trigger = main.findAllComponents(WdButton)[0]
    await trigger.find('button').trigger('click')
    await settle(24)
    expect(wrapper.find('.wd-toast__msg').text()).toBe('分享给朋友')
  })

  it('点击页面空白处通过 Fab 组句柄关闭全部 Fab', async () => {
    const wrapper = await mountPage()
    await clickFabTrigger(fabs(wrapper)[0])
    await settle()
    expect(fabs(wrapper)[0].props('active')).toBe(true)

    await wrapper.find('.page-fab__body').trigger('click')
    await settle()
    expect(fabs(wrapper).every((fab) => fab.props('active') === false)).toBe(true)
  })

  it('两个探针同页互斥：先后打开 A/B 只保留一个', async () => {
    const wrapper = await mountPage()
    const probes = () => fabs(wrapper).slice(1)
    await clickFabTrigger(probes()[0])
    await settle()
    expect(probes()[0].props('active')).toBe(true)
    expect(probes()[1].props('active')).toBe(false)

    await clickFabTrigger(probes()[1])
    await settle()
    expect(probes()[0].props('active')).toBe(false)
    expect(probes()[1].props('active')).toBe(true)
  })
})
