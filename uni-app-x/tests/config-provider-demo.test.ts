import { readPublishedCss } from './theme-pilot/published-css'
import { mockPageRoot } from './helpers/page-root'
import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import DemoGroup from '../components/demo-group/demo-group.vue'
import DemoGroupItem from '../components/demo-group-item/demo-group-item.vue'
import ConfigProviderPage from '../pages/config-provider/index.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCalendar from '../uni_modules/wot-ui-x/components/wd-calendar/wd-calendar.vue'
import WdCascader from '../uni_modules/wot-ui-x/components/wd-cascader/wd-cascader.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdDatetimePicker from '../uni_modules/wot-ui-x/components/wd-datetime-picker/wd-datetime-picker.vue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdInputNumber from '../uni_modules/wot-ui-x/components/wd-input-number/wd-input-number.vue'
import WdPicker from '../uni_modules/wot-ui-x/components/wd-picker/wd-picker.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import WdRate from '../uni_modules/wot-ui-x/components/wd-rate/wd-rate.vue'
import WdSelectPicker from '../uni_modules/wot-ui-x/components/wd-select-picker/wd-select-picker.vue'
import WdSlider from '../uni_modules/wot-ui-x/components/wd-slider/wd-slider.vue'
import WdSwitch from '../uni_modules/wot-ui-x/components/wd-switch/wd-switch.vue'
import WdTag from '../uni_modules/wot-ui-x/components/wd-tag/wd-tag.vue'
import WdUpload from '../uni_modules/wot-ui-x/components/wd-upload/wd-upload.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['direction'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})

const PickerView = defineComponent({
  name: 'picker-view',
  props: {
    value: { type: Array, default: () => [] },
    indicatorStyle: { type: String, default: '' },
    maskStyle: { type: String, default: '' },
    maskTopStyle: { type: String, default: '' },
    maskBottomStyle: { type: String, default: '' },
    immediateChange: { type: Boolean, default: false }
  },
  emits: ['change', 'pickstart', 'pickend'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'picker-view-stub' }, slots.default?.())
})

const PickerViewColumn = defineComponent({
  name: 'picker-view-column',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'picker-view-column-stub' }, slots.default?.())
})

const pageGlobal = {
  components: {
    DemoGroup,
    DemoGroupItem,
    'scroll-view': ScrollView,
    'picker-view': PickerView,
    'picker-view-column': PickerViewColumn
  }
}

mockPageRoot()
beforeEach(() => {
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  vi.stubGlobal('uni', {
    navigateTo: vi.fn(),
    createSelectorQuery() {
      const query = {
        in: () => query,
        select: () => query,
        boundingClientRect: (callback: (rect: unknown) => void) => {
          callback({ width: 390, height: 800, top: 0, left: 0, right: 390, bottom: 800 })
          return query
        },
        exec: () => {}
      }
      return query
    }
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function flush(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountPage() {
  return mount(ConfigProviderPage, { global: pageGlobal, attachTo: document.body })
}

function providerByClass(wrapper: ReturnType<typeof mount>, className: string) {
  const provider = wrapper.findAllComponents(WdConfigProvider).find((item) => item.classes().includes(className))
  expect(provider, `未找到 Provider：${className}`).toBeTruthy()
  return provider!
}

function cellByTitle(wrapper: ReturnType<typeof mount>, title: string) {
  const cell = wrapper.findAllComponents(WdCell).find((item) => item.props('title') === title)
  expect(cell, `未找到单元格：${title}`).toBeTruthy()
  return cell!
}

function formItems(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdFormItem)
}

function formItem(wrapper: ReturnType<typeof mount>, title: string) {
  const item = formItems(wrapper).find((entry) => {
    const cell = entry.findComponent(WdCell)
    return cell.exists() && cell.props('title') === title
  })
  expect(item, `未找到表单项：${title}`).toBeTruthy()
  return item!
}

function togglesInCell(wrapper: ReturnType<typeof mount>, title: string) {
  const toggle = cellByTitle(wrapper, title).findComponent(WdSwitch)
  expect(toggle.exists(), `${title} 内未找到 Switch`).toBeTruthy()
  return toggle
}

async function clickRadioInCell(wrapper: ReturnType<typeof mount>, cellTitle: string, label: string) {
  const radio = cellByTitle(wrapper, cellTitle)
    .findAllComponents(WdRadio)
    .find((item) => item.text().indexOf(label) > -1)
  expect(radio, `${cellTitle} 内未找到选项：${label}`).toBeTruthy()
  await radio!.get('.wd-radio').trigger('click')
  await flush()
}

async function clickButton(wrapper: ReturnType<typeof mount>, text: string) {
  const button = wrapper.findAllComponents(WdButton).find((item) => item.text().indexOf(text) > -1)
  expect(button, `未找到按钮：${text}`).toBeTruthy()
  const native = button!.find('button')
  await (native.exists() ? native : button!.find('.wd-button')).trigger('click')
  await flush()
}

function toastText(wrapper: ReturnType<typeof mount>): string {
  const msg = wrapper.find('.wd-toast__msg')
  return msg.exists() ? msg.text() : ''
}

describe('ConfigProvider 正式 Demo：全局配置 Playground', () => {
  it('保留旧页两个正式分组，并把 x 嵌套验证放在最后', async () => {
    const wrapper = mountPage()
    await flush()
    const groups = wrapper.findAll('.demo-group__title').map((node) => node.text())
    expect(groups).toEqual(['全局配置 Playground', '表单示例', 'uni-app x 扩展与验证'])
    const items = wrapper.findAll('.demo-group-item__title').map((node) => node.text())
    expect(items.slice(0, 3)).toEqual(['控制面板', '实时预览', '当前生效配置'])
  })

  it('控制面板七个单元格与旧 options 完整保留，Radio/Switch 均为真实组件', async () => {
    const wrapper = mountPage()
    await flush()
    const titles = ['Button.size', 'Button.variant', 'Button.type', 'Button.round', 'Tag.size', 'Tag.variant', 'Tag.round']
    for (const title of titles) expect(cellByTitle(wrapper, title).exists()).toBe(true)

    const optionsOf = (cellTitle: string) =>
      cellByTitle(wrapper, cellTitle)
        .findAllComponents(WdRadio)
        .map((item) => item.props('value'))
    expect(optionsOf('Button.size')).toEqual(['unset', 'mini', 'small', 'medium', 'large'])
    expect(optionsOf('Button.variant')).toEqual(['unset', 'base', 'plain', 'dashed', 'soft', 'text'])
    expect(optionsOf('Button.type')).toEqual(['unset', 'primary', 'success', 'info', 'warning', 'danger'])
    expect(optionsOf('Tag.size')).toEqual(['unset', 'small', 'medium', 'large', 'extra-large', 'default'])
    expect(optionsOf('Tag.variant')).toEqual(['unset', 'light', 'dark', 'plain', 'dashed', 'text'])
    expect(cellByTitle(wrapper, 'Button.round').findComponent(WdSwitch).props('size')).toBe('20')
    expect(cellByTitle(wrapper, 'Tag.round').findComponent(WdSwitch).props('size')).toBe('20')

    const playground = providerByClass(wrapper, 'page-config-provider__playground')
    expect(playground.props('button')).toEqual({})
    expect(playground.props('tag')).toEqual({})
    expect(wrapper.get('.page-config-provider__config-preview').text()).toBe('{}')
  })

  it('Tag 三个配置项实时写入 Provider，并作用于预览与 JSON', async () => {
    const wrapper = mountPage()
    await flush()
    const playground = providerByClass(wrapper, 'page-config-provider__playground')
    const previewTags = () => playground.findAllComponents(WdTag)

    expect(previewTags()).toHaveLength(3)
    expect(previewTags().map((item) => item.props('type'))).toEqual(['default', 'primary', 'success'])

    await clickRadioInCell(wrapper, 'Tag.size', 'large')
    expect(playground.props('tag')).toEqual({ size: 'large' })
    expect(previewTags().every((item) => item.classes().includes('is-large'))).toBe(true)

    await clickRadioInCell(wrapper, 'Tag.variant', 'light')
    expect(playground.props('tag')).toEqual({ size: 'large', variant: 'light' })
    expect(previewTags().every((item) => item.classes().includes('is-light'))).toBe(true)

    await togglesInCell(wrapper, 'Tag.round').get('.wd-switch').trigger('click')
    await flush()
    expect(playground.props('tag')).toEqual({ size: 'large', variant: 'light', round: true })
    expect(previewTags().every((item) => item.classes().includes('is-round'))).toBe(true)

    const preview = JSON.parse(wrapper.get('.page-config-provider__config-preview').text())
    expect(preview.tag).toEqual({ size: 'large', variant: 'light', round: true })

    // 关闭开关时不再写 round，而不是写入显式 false。
    await togglesInCell(wrapper, 'Tag.round').get('.wd-switch').trigger('click')
    await flush()
    expect(playground.props('tag')).toEqual({ size: 'large', variant: 'light' })
    expect(JSON.parse(wrapper.get('.page-config-provider__config-preview').text()).tag.round).toBeUndefined()
  })

  it('Button 配置写入 Provider：size/variant/type/round 与旧 options 一致', async () => {
    const wrapper = mountPage()
    await flush()
    const playground = providerByClass(wrapper, 'page-config-provider__playground')
    const previewButtons = () => playground.findAllComponents(WdButton)

    await clickRadioInCell(wrapper, 'Button.size', 'large')
    expect(playground.props('button')).toEqual({ size: 'large' })
    expect(previewButtons().every((item) => item.element.style.height === resolveTheme('light')['button-height-large'])).toBe(true)

    await clickRadioInCell(wrapper, 'Button.variant', 'plain')
    expect(playground.props('button')).toEqual({ size: 'large', variant: 'plain' })

    await clickRadioInCell(wrapper, 'Button.type', 'danger')
    expect(playground.props('button')).toEqual({ size: 'large', variant: 'plain', type: 'danger' })

    await togglesInCell(wrapper, 'Button.round').get('.wd-switch').trigger('click')
    await flush()
    expect(playground.props('button')).toEqual({ size: 'large', variant: 'plain', type: 'danger', round: true })
    expect(previewButtons().every((item) => item.element.style.borderRadius === '9999px')).toBe(true)

    const preview = JSON.parse(wrapper.get('.page-config-provider__config-preview').text())
    expect(preview.button).toEqual({ size: 'large', variant: 'plain', type: 'danger', round: true })
  })

  it('root-portal popup 外移到页面宿主，内容保留按钮/标签与关闭动作', async () => {
    const wrapper = mountPage()
    await flush()
    await clickButton(wrapper, '打开 popup')
    await flush()

    const popup = wrapper.findAllComponents(WdPopup).find((item) => item.props('rootPortal') === true)
    expect(popup, '未找到 root-portal popup').toBeTruthy()
    expect(popup!.props('modelValue')).toBe(true)
    expect(wrapper.element.id.startsWith('wot-x-host-')).toBe(true)
    expect(wrapper.get('.page-config-provider__popup-content').text()).toContain('popup 内')

    const popupContent = wrapper.get('.page-config-provider__popup-content')
    expect(popupContent.findAllComponents(WdButton).map((item: { text: () => string }) => item.text())).toEqual(['button', '关闭'])
    expect(popupContent.findAllComponents(WdTag).map((item: { text: () => string }) => item.text())).toEqual(['tag'])

    await clickButton(wrapper, '关闭')
    expect(popup!.props('modelValue')).toBe(false)
  })
})

describe('ConfigProvider 正式 Demo：表单示例', () => {
  it('表单分组、22 个表单项、Picker/Radio/Switch 组合与旧页一致', async () => {
    const wrapper = mountPage()
    await flush()
    for (const title of ['布局切换示例', '基础信息', '时间和地址', '其他信息', '组合示例']) {
      expect(wrapper.text()).toContain(title)
    }
    expect(formItems(wrapper)).toHaveLength(22)
    expect(wrapper.findAllComponents(WdSelectPicker)).toHaveLength(1)
    expect(wrapper.findAllComponents(WdPicker)).toHaveLength(1)
    expect(wrapper.findAllComponents(WdDatetimePicker)).toHaveLength(1)
    expect(wrapper.findAllComponents(WdCalendar)).toHaveLength(1)
    expect(wrapper.findAllComponents(WdCascader)).toHaveLength(1)
    expect(formItem(wrapper, '投放优先级').findComponent(WdRadioGroup).findAllComponents(WdRadio)).toHaveLength(3)
    expect(formItem(wrapper, '预算强度').findComponent(WdSlider).exists()).toBe(true)
    expect(formItem(wrapper, '滑块验证').exists()).toBe(true)
    expect(formItem(wrapper, '活动图片').findComponent(WdUpload).props('action')).toBe('https://69bd04402bc2a25b22ad0a49.mockapi.io/upload')
    expect(wrapper.text()).toContain('已阅读并同意')
    expect(wrapper.text()).toContain('《巴拉巴拉吧啦协议》')
  })

  it('旧初值保持：空券名、数量 1、折扣开启、优先级 2、评分 3.5、预算 35、未同意', async () => {
    const wrapper = mountPage()
    await flush()
    const firstInput = formItem(wrapper, '优惠券名称').find('input').element as HTMLInputElement
    expect(firstInput.value).toBe('')
    expect(formItem(wrapper, '发货数量').findComponent(WdInputNumber).props('modelValue')).toBe(1)
    expect(formItem(wrapper, '活动评分').findComponent(WdRate).props('modelValue')).toBe(3.5)
    expect(formItem(wrapper, '预算强度').findComponent(WdSlider).props('modelValue')).toBe(35)
    expect(wrapper.findAllComponents(WdSwitch).length).toBe(5)
    expect(formItem(wrapper, '表单项布局').findComponent(WdSwitch).props('modelValue')).toBe(false)
    expect(formItem(wrapper, '校验引擎').findComponent(WdSwitch).props('modelValue')).toBe(true)
    expect(formItem(wrapper, '开启折扣').findComponent(WdSwitch).props('modelValue')).toBe(true)
    expect(cellByTitle(wrapper, 'Button.round').findComponent(WdSwitch).props('modelValue')).toBe(false)
    expect(cellByTitle(wrapper, 'Tag.round').findComponent(WdSwitch).props('modelValue')).toBe(false)
    expect(formItem(wrapper, '投放优先级').findComponent(WdRadioGroup).props('modelValue')).toBe(2)
  })

  it('布局开关切换 Form layout，并保留输入', async () => {
    const wrapper = mountPage()
    await flush()
    const input = formItem(wrapper, '优惠券名称').find('input')
    await input.trigger('input', { detail: { value: '秋季优惠' } })
    await flush()
    expect(wrapper.text()).toContain('左右布局')
    expect(wrapper.findComponent(WdForm).props('layout')).toBe('horizontal')

    await formItem(wrapper, '表单项布局').findComponent(WdSwitch).get('.wd-switch').trigger('click')
    await flush()
    expect(wrapper.text()).toContain('上下布局')
    expect(wrapper.findComponent(WdForm).props('layout')).toBe('vertical')
    expect((formItem(wrapper, '优惠券名称').find('input').element as HTMLInputElement).value).toBe('秋季优惠')
  })

  it('Picker/SelectPicker/Cascader 回写展示文案与地址', async () => {
    const wrapper = mountPage()
    await flush()
    wrapper.findComponent(WdSelectPicker).vm.$emit('update:modelValue', ['1', '2'])
    wrapper.findComponent(WdPicker).vm.$emit('update:modelValue', ['2'])
    const timestamp = new Date(2026, 10, 2, 9, 30).getTime()
    wrapper.findComponent(WdDatetimePicker).vm.$emit('update:modelValue', timestamp)
    wrapper.findComponent(WdCalendar).vm.$emit('update:modelValue', timestamp)
    await flush()
    expect(wrapper.text()).toContain('京东、开普勒')
    expect(wrapper.text()).toContain('无门槛')
    expect(wrapper.text()).toContain('2026-11-02 09:30')
    expect(wrapper.text()).toContain('2026-11-02')

    wrapper.findComponent(WdCascader).vm.$emit('confirm', {
      value: ['110000', '110100', '110101'],
      selectedOptions: [
        { text: '北京市', value: '110000' },
        { text: '北京市', value: '110100' },
        { text: '东城区', value: '110101' }
      ]
    })
    await flush()
    expect(wrapper.text()).toContain('北京市/北京市/东城区')
  })

  it('折扣开关隐藏字段但保留取值，图标点击与提交反馈使用真实 Toast', async () => {
    const wrapper = mountPage()
    await flush()
    expect(formItem(wrapper, '折扣').find('input').element.value).toBe('1')

    await formItem(wrapper, '开启折扣').findComponent(WdSwitch).get('.wd-switch').trigger('click')
    await flush()
    expect(formItems(wrapper).some((item) => item.text().indexOf('折扣') > -1 && item.text().indexOf('开启折扣') === -1)).toBe(false)

    await formItem(wrapper, '优惠券名称').find('.wd-input__suffix > view').trigger('click')
    await flush()
    expect(toastText(wrapper)).toBe('优惠券提示信息')
  })

  it('提交先展示 Zod 首条错误；切换自定义 schema 后文案随旧页变化', async () => {
    const wrapper = mountPage()
    await flush()
    await clickButton(wrapper, '提交')
    expect(formItem(wrapper, '优惠券名称').text()).toContain('优惠券名称6个字以上')

    await formItem(wrapper, '校验引擎').findComponent(WdSwitch).get('.wd-switch').trigger('click')
    await flush()
    await clickButton(wrapper, '提交')
    expect(formItem(wrapper, '优惠券名称').text()).toContain('请输入优惠券名称')
  })
})

describe('ConfigProvider 正式 Demo：嵌套与主题', () => {
  it('三级主题示例按依赖更新、保留父级显式组件值，撤销后恢复各自语义且不影响相邻区域', async () => {
    const wrapper = mountPage()
    await flush()
    const outer = providerByClass(wrapper, 'page-config-provider__token-outer')
    const inner = providerByClass(wrapper, 'page-config-provider__token-inner')
    const parentButton = outer.findAllComponents(WdButton)[0]
    const childButton = inner.findComponent(WdButton)
    const parentTag = outer.findAllComponents(WdTag)[0]
    const childTag = inner.findComponent(WdTag)
    const sibling = wrapper.findAllComponents(WdButton).find((item) => item.props('text') === '相邻主题按钮')!
    const siblingDefault = resolveTheme()['button-primary-bg']

    await clickButton(wrapper, '设置基础色')
    expectThemeBackground(parentButton.element.style.backgroundColor, 'button-primary-bg', '#6750a4')
    expectThemeBackground(parentTag.element.style.backgroundColor, 'tag-primary-bg', '#6750a4')
    expectThemeBackground(childButton.element.style.backgroundColor, 'button-primary-bg', '#b45309')
    expectThemeBackground(sibling.element.style.backgroundColor, 'button-primary-bg', siblingDefault)

    await clickButton(wrapper, '覆盖按钮背景')
    await clickButton(wrapper, '设置品牌主色')
    expectThemeBackground(parentButton.element.style.backgroundColor, 'button-primary-bg', '#e5484d')
    // 子级 undefined 不会抹去父级显式组件值；子级 Tag 仍使用自己的语义色。
    expectThemeBackground(childButton.element.style.backgroundColor, 'button-primary-bg', '#e5484d')
    expectThemeBackground(parentTag.element.style.backgroundColor, 'tag-primary-bg', '#0f766e')
    expectThemeBackground(childTag.element.style.backgroundColor, 'tag-primary-bg', '#b45309')

    await clickButton(wrapper, '撤销按钮覆盖')
    expectThemeBackground(parentButton.element.style.backgroundColor, 'button-primary-bg', '#0f766e')
    expectThemeBackground(childButton.element.style.backgroundColor, 'button-primary-bg', '#b45309')
    expectThemeBackground(sibling.element.style.backgroundColor, 'button-primary-bg', siblingDefault)
    expect(JSON.parse(wrapper.get('.page-config-provider__token-config').text())).toEqual({ blue6: '#6750a4', primary6: '#0f766e' })
  })

  it('三级主题示例在切换深色和恢复默认后使用最新主题，原表单输入保留', async () => {
    const wrapper = mountPage()
    await flush()
    const input = formItem(wrapper, '优惠券名称').find('input')
    await input.trigger('input', { detail: { value: '保留表单输入' } })
    await clickButton(wrapper, '覆盖按钮背景')
    await clickButton(wrapper, 'Dark')
    const outer = providerByClass(wrapper, 'page-config-provider__token-outer')
    const inner = providerByClass(wrapper, 'page-config-provider__token-inner')
    expectThemeBackground(outer.findComponent(WdButton).element.style.backgroundColor, 'button-primary-bg', '#e5484d')
    expectThemeBackground(inner.findComponent(WdButton).element.style.backgroundColor, 'button-primary-bg', '#e5484d')

    await clickButton(wrapper, '恢复默认配置')
    expect(outer.props('themeVars')).toEqual({})
    expectThemeBackground(outer.findComponent(WdButton).element.style.backgroundColor, 'button-primary-bg', resolveTheme('dark')['button-primary-bg'])
    expectThemeBackground(inner.findComponent(WdButton).element.style.backgroundColor, 'button-primary-bg', '#b45309')
    expect(wrapper.get('.page-config-provider__token-config').text()).toBe('{}')
    expect((input.element as HTMLInputElement).value).toBe('保留表单输入')
  })

  it('嵌套 Provider 合并：内层只覆盖尺寸，Tag/Button 继承外层 round', async () => {
    const wrapper = mountPage()
    await flush()
    const outer = providerByClass(wrapper, 'page-config-provider__nested-outer')
    const inner = providerByClass(wrapper, 'page-config-provider__nested-inner')
    expect(outer.props('tag')).toEqual({ round: true, size: 'large' })
    expect(inner.props('tag')).toEqual({ size: 'medium' })

    const outerTags = outer.findAllComponents(WdTag)
    expect(outerTags[0].classes()).toEqual(expect.arrayContaining(['is-large', 'is-round']))
    const innerTags = inner.findAllComponents(WdTag)
    expect(innerTags[0].classes()).toEqual(expect.arrayContaining(['is-medium', 'is-round']))
    // 显式 false 不被 Provider 的 true 覆盖。
    expect(innerTags[1].classes()).not.toContain('is-round')

    const innerButtons = inner.findAllComponents(WdButton)
    expect(innerButtons[0].element.style.borderRadius).toBe('9999px')
    expect(innerButtons[1].element.style.borderRadius).not.toBe('9999px')
  })

  it('主题切换写入根 Provider 并更新令牌样式与预览背景', async () => {
    const wrapper = mountPage()
    await flush()
    const root = providerByClass(wrapper, 'page-config-provider__provider')
    expect(root.props('theme')).toBe('light')
    expect((wrapper.get('.page-config-provider__theme-row').element as HTMLElement).style.backgroundColor).toBe(
      hexToRgb(resolveTheme('light')['filled-oppo'])
    )

    const previewTag = providerByClass(wrapper, 'page-config-provider__playground').findAllComponents(WdTag)[1]
    const lightTagBg = (previewTag.get('.wd-tag').element as HTMLElement).style.backgroundColor

    await clickButton(wrapper, 'Dark')
    expect(root.props('theme')).toBe('dark')
    const dark = resolveTheme('dark')
    expect((wrapper.get('.page-config-provider__theme-row').element as HTMLElement).style.backgroundColor).toBe(hexToRgb(dark['filled-oppo']))
    expect(root.element.style.getPropertyValue('--wot-filled-bottom')).toBe('')
    expect(readPublishedCss(root.element.style, '--wot-tag-primary-bg')).toBe(dark['tag-primary-bg'])
    expect(wrapper.get<HTMLElement>('.page-config-provider__preview').element.style.backgroundColor).toBe(hexToRgb(dark['filled-bottom']))
    // 预览组件随根 Provider 换用暗色令牌。
    expect((previewTag.get('.wd-tag').element as HTMLElement).style.backgroundColor).not.toBe(lightTagBg)
    expectThemeBackground((previewTag.get('.wd-tag').element as HTMLElement).style.backgroundColor, 'tag-primary-bg', dark['tag-primary-bg'])

    await clickButton(wrapper, 'Default')
    expect(root.props('theme')).toBe('light')
  })
})

/** jsdom 把 #RRGGBB 归一化为 rgb()。 */
function hexToRgb(value: string): string {
  const match = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(value)
  if (!match) return value
  const number = Number.parseInt(match[1], 16)
  return `rgb(${(number >> 16) & 255}, ${(number >> 8) & 255}, ${number & 255})`
}
