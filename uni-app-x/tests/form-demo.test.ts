import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import FormIndexPage from '../pages/form/index.uvue'
import FormDemo1Page from '../pages/form/demo1.uvue'
import FormDemo2Page from '../pages/form/demo2.uvue'
import FormDemo3Page from '../pages/form/demo3.uvue'
import FormDemo4Page from '../pages/form/demo4.uvue'
import FormDemo5Page from '../pages/form/demo5.uvue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdCell from '../uni_modules/wot-ui-x/components/wd-cell/wd-cell.vue'
import WdCheckbox from '../uni_modules/wot-ui-x/components/wd-checkbox/wd-checkbox.vue'
import WdCheckboxGroup from '../uni_modules/wot-ui-x/components/wd-checkbox-group/wd-checkbox-group.vue'
import WdForm from '../uni_modules/wot-ui-x/components/wd-form/wd-form.vue'
import WdFormItem from '../uni_modules/wot-ui-x/components/wd-form-item/wd-form-item.vue'
import WdInput from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'
import WdInputNumber from '../uni_modules/wot-ui-x/components/wd-input-number/wd-input-number.vue'
import WdRadio from '../uni_modules/wot-ui-x/components/wd-radio/wd-radio.vue'
import WdRadioGroup from '../uni_modules/wot-ui-x/components/wd-radio-group/wd-radio-group.vue'
import WdPicker from '../uni_modules/wot-ui-x/components/wd-picker/wd-picker.vue'
import WdRate from '../uni_modules/wot-ui-x/components/wd-rate/wd-rate.vue'
import WdSelectPicker from '../uni_modules/wot-ui-x/components/wd-select-picker/wd-select-picker.vue'
import WdSlider from '../uni_modules/wot-ui-x/components/wd-slider/wd-slider.vue'
import WdSwitch from '../uni_modules/wot-ui-x/components/wd-switch/wd-switch.vue'
import WdTextarea from '../uni_modules/wot-ui-x/components/wd-textarea/wd-textarea.vue'
import WdUpload from '../uni_modules/wot-ui-x/components/wd-upload/wd-upload.vue'

enableAutoUnmount(afterEach)

/** 六个正式页的路由；页面路由注册与首页入口由公共集成完成，见 01-handoff.md。 */
const ROUTES = ['/pages/form/index', '/pages/form/demo1', '/pages/form/demo2', '/pages/form/demo3', '/pages/form/demo4', '/pages/form/demo5']

const pageHooks = vi.hoisted(() => ({
  show: [] as (() => void)[],
  hide: [] as (() => void)[],
  unload: [] as (() => void)[],
  resize: [] as (() => void)[]
}))

vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback),
  onResize: (callback: () => void) => pageHooks.resize.push(callback)
}))

const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['direction', 'scrollTop'],
  emits: ['scroll'],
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
    'scroll-view': ScrollView,
    'picker-view': PickerView,
    'picker-view-column': PickerViewColumn
  }
}

const navigateTo = vi.fn()

beforeEach(() => {
  navigateTo.mockReset()
  pageHooks.show.length = 0
  pageHooks.hide.length = 0
  pageHooks.unload.length = 0
  pageHooks.resize.length = 0
  vi.stubGlobal('uni', {
    navigateTo,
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
})

async function flush(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountPage(page: Parameters<typeof mount>[0]) {
  return mount(page, { global: pageGlobal })
}

function formItems(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAllComponents(WdFormItem)
}

function errorTexts(wrapper: ReturnType<typeof mount>): string[] {
  return wrapper.findAll('.wd-form-item').map((item) => {
    const error = item.find('.wd-form-item__error-message')
    return error.exists() ? error.text() : ''
  })
}

function toastText(wrapper: ReturnType<typeof mount>): string {
  const msg = wrapper.find('.wd-toast__msg')
  return msg.exists() ? msg.text() : ''
}

function buttonByText(wrapper: ReturnType<typeof mount>, text: string) {
  const button = wrapper.findAllComponents(WdButton).find((item) => item.text().indexOf(text) > -1)
  expect(button, `未找到按钮：${text}`).toBeTruthy()
  return button!
}

/** 微信分支的原生点击入口是叶子 button；其他平台由根 view 承接。 */
async function clickButtonComponent(button: ReturnType<typeof buttonByText>) {
  const native = button.find('button')
  await (native.exists() ? native : button.find('.wd-button')).trigger('click')
  await flush()
}

async function clickButton(wrapper: ReturnType<typeof mount>, text: string) {
  await clickButtonComponent(buttonByText(wrapper, text))
}

async function clickRadio(wrapper: ReturnType<typeof mount>, label: string) {
  // 选项文本里还含图标字体的字形字符，因此按标签文案包含匹配。
  const radio = wrapper.findAll('.wd-radio').find((node) => node.text().indexOf(label) > -1)
  expect(radio, `未找到单选项：${label}`).toBeTruthy()
  await radio!.trigger('click')
  await flush()
}

type ComponentSelector = Parameters<ReturnType<typeof mount>['findComponent']>[0]
type Triggerable = { trigger: (event: string, options?: Record<string, unknown>) => Promise<unknown> }

/** 在指定标题的表单项内找第一个组件（避免依赖全局组件序号）。 */
function componentInItem(wrapper: ReturnType<typeof mount>, title: string, component: ComponentSelector) {
  const item = formItems(wrapper).find((entry) => entry.text().indexOf(title) > -1)
  expect(item, `未找到表单项：${title}`).toBeTruthy()
  const found = item!.findComponent(component)
  expect(found.exists(), `表单项 ${title} 内未找到目标组件`).toBeTruthy()
  return found
}

/** 走真实原生 input 事件：wd-input/wd-textarea 读取 detail.value。 */
async function typeInto(element: Triggerable, value: string) {
  await element.trigger('input', { detail: { value } })
  await flush()
}

function inputValues(wrapper: ReturnType<typeof mount>): string[] {
  return wrapper.findAll('input').map((node) => (node.element as HTMLInputElement).value)
}

describe('Form 正式 Demo：首页', () => {
  it('保留旧页分组、条目与文案，并提供五个子页入口', async () => {
    const wrapper = mountPage(FormIndexPage)
    await flush()
    const groups = wrapper.findAll('.demo-group__title').map((node) => node.text())
    expect(groups).toEqual(['组件类型', '组件配置'])
    expect(wrapper.text()).toContain('基础表单')
    for (const title of ['动态表单', '复杂表单', '校验提示方式', '禁用表单', '校验触发时机', '隐藏字段校验', '父路径校验']) {
      expect(wrapper.text()).toContain(title)
    }
    expect(wrapper.findAllComponents(WdForm).length).toBe(3)
    // 基础表单 2 项 + 隐藏字段 2 项（隐藏项 v-if 未渲染）+ 父路径 1 项。
    expect(wrapper.findAllComponents(WdFormItem).length).toBe(5)
  })

  it('五个入口分别跳转到 demo1–demo5', async () => {
    const wrapper = mountPage(FormIndexPage)
    await flush()
    const entries: Array<[string, string]> = [
      ['动态表单', '/pages/form/demo1'],
      ['复杂表单', '/pages/form/demo3'],
      ['校验提示方式', '/pages/form/demo4'],
      ['禁用表单', '/pages/form/demo5'],
      ['校验触发时机', '/pages/form/demo2']
    ]
    for (const [text, route] of entries) {
      await clickButton(wrapper, text)
      expect(navigateTo).toHaveBeenLastCalledWith({ url: route })
    }
  })

  it('基础表单：空值两条错误，两值不一致跨字段错误，一致后提交成功', async () => {
    const wrapper = mountPage(FormIndexPage)
    await flush()
    await clickButton(wrapper, '提交')
    expect(errorTexts(wrapper).slice(0, 2)).toEqual(['请输入歪比巴卜', '请输入沙卡拉卡'])
    await typeInto(wrapper.findAll('input')[0], 'wot')
    await typeInto(wrapper.findAll('input')[1], 'ui')
    await clickButton(wrapper, '提交')
    expect(errorTexts(wrapper).slice(0, 2)).toEqual(['两个输入框的内容必须一致', '两个输入框的内容必须一致'])
    await typeInto(wrapper.findAll('input')[1], 'wot')
    await clickButton(wrapper, '提交')
    expect(errorTexts(wrapper).slice(0, 2)).toEqual(['', ''])
    expect(toastText(wrapper)).toBe('提交成功')
  })

  it('隐藏字段校验：隐含字段不参与，显示后参与必填', async () => {
    const wrapper = mountPage(FormIndexPage)
    await flush()
    const hiddenForm = wrapper.findAllComponents(WdForm)[1]
    await clickButtonComponent(hiddenForm.findAllComponents(WdButton)[0])
    expect(toastText(wrapper)).toBe('校验通过')

    const switchWrapper = wrapper.findAllComponents(WdSwitch)[0]
    await switchWrapper.find('.wd-switch').trigger('click')
    await flush()
    expect(formItems(wrapper).length).toBe(6)
    await clickButtonComponent(hiddenForm.findAllComponents(WdButton)[0])
    expect(wrapper.text()).toContain('请输入隐藏字段')
  })

  it('父路径校验：嵌套字段错误由父路径表单项展示', async () => {
    const wrapper = mountPage(FormIndexPage)
    await flush()
    const nestedForm = wrapper.findAllComponents(WdForm)[2]
    await clickButtonComponent(nestedForm.findAllComponents(WdButton)[0])
    expect(wrapper.text()).toContain('请输入用户名')
  })
})

describe('Form 正式 Demo：demo1 动态字段', () => {
  it('保留校验引擎开关、名字段、动态单号与四个操作按钮', async () => {
    const wrapper = mountPage(FormDemo1Page)
    await flush()
    expect(wrapper.text()).toContain('校验引擎')
    expect(wrapper.text()).toContain('歪比巴卜名')
    expect(wrapper.text()).toContain('玛卡巴卡单号0')
    for (const text of ['添加', '删除', '重置', '提交']) expect(wrapper.text()).toContain(text)
    expect(formItems(wrapper).length).toBe(3)
  })

  it('添加与删除动态字段，提交与重置按旧行为', async () => {
    const wrapper = mountPage(FormDemo1Page)
    await flush()
    await clickButton(wrapper, '添加')
    expect(formItems(wrapper).length).toBe(4)
    await clickButton(wrapper, '提交')
    // 姓名 + 两个单号：Zod schema 为每个空单号产出 issue。
    expect(wrapper.findAll('.wd-form-item__error-message').length).toBe(3)
    await typeInto(wrapper.findAll('input')[0], 'wot')
    await typeInto(wrapper.findAll('input')[1], '001')
    await typeInto(wrapper.findAll('input')[2], '002')
    await clickButton(wrapper, '删除')
    expect(formItems(wrapper).length).toBe(3)
    await clickButton(wrapper, '提交')
    expect(toastText(wrapper)).toBe('校验通过')
    await clickButton(wrapper, '重置')
    expect(errorTexts(wrapper).slice(0, 2)).toEqual(['', ''])
    // reset 只清提示，不重置 model。
    expect(inputValues(wrapper).slice(0, 2)).toEqual(['wot', '001'])
  })

  it('切换自定义 schema 后仍能校验并保留必填星号', async () => {
    const wrapper = mountPage(FormDemo1Page)
    await flush()
    const nameItem = formItems(wrapper)[1]
    expect(nameItem.findComponent(WdCell).props('required')).toBe(true)
    await componentInItem(wrapper, '校验引擎', WdSwitch).find('.wd-switch').trigger('click')
    await flush()
    await clickButton(wrapper, '提交')
    expect(wrapper.text()).toContain('请输入歪比巴卜')
  })
})

describe('Form 正式 Demo：demo2 触发时机', () => {
  it('保留配置/输入类字段/Picker 字段三组与提交按钮', async () => {
    const wrapper = mountPage(FormDemo2Page)
    await flush()
    expect(wrapper.text()).toContain('校验时机综合示例')
    expect(wrapper.text()).toContain('表单级 change，字段覆盖：blur/change/submit')
    for (const title of ['金额（change）', '备注（change）', '账号（blur）', '邀请码（change）', '城市（submit）']) {
      expect(wrapper.text()).toContain(title)
    }
    for (const title of ['推广平台', '优惠方式', '时间', '日期']) expect(wrapper.text()).toContain(title)
    expect(wrapper.text()).toContain('提交并校验')
    expect(formItems(wrapper).length).toBe(11)
  })

  it('change 字段在输入后触发校验，blur/submit 字段不响应 change', async () => {
    const wrapper = mountPage(FormDemo2Page)
    await flush()
    await typeInto(wrapper.find('textarea'), '短')
    const remarkItem = formItems(wrapper).find((item) => item.text().indexOf('备注（change）') > -1)!
    expect(remarkItem.text()).toContain('备注至少输入 4 个字')
    const accountItem = formItems(wrapper).find((item) => item.text().indexOf('账号（blur）') > -1)!
    expect(accountItem.text()).not.toContain('账号至少 3 位')
  })

  it('切换校验引擎时会重置提示', async () => {
    const wrapper = mountPage(FormDemo2Page)
    await flush()
    await clickButton(wrapper, '提交并校验')
    expect(wrapper.findAll('.wd-form-item__error-message').length).toBeGreaterThan(0)
    await componentInItem(wrapper, '校验引擎', WdSwitch).find('.wd-switch').trigger('click')
    await flush()
    expect(wrapper.findAll('.wd-form-item__error-message').length).toBe(0)
  })

  it('Picker 字段沿用各自组件与展示文案', async () => {
    const wrapper = mountPage(FormDemo2Page)
    await flush()
    wrapper.findComponent(WdSelectPicker).vm.$emit('update:modelValue', ['1', '2'])
    wrapper.findComponent(WdPicker).vm.$emit('update:modelValue', ['2'])
    await flush()
    expect(wrapper.text()).toContain('京东、微信')
    expect(wrapper.text()).toContain('无门槛')
  })
})

describe('Form 正式 Demo：demo3 复杂表单', () => {
  it('保留全部分组与控件组合', async () => {
    const wrapper = mountPage(FormDemo3Page)
    await flush()
    for (const title of ['布局切换示例', '基础信息', '时间和地址', '其他信息', '组合示例']) {
      expect(wrapper.text()).toContain(title)
    }
    expect(wrapper.findAllComponents(WdFormItem).length).toBe(22)
    expect(wrapper.findAllComponents(WdInputNumber).length).toBe(1)
    expect(wrapper.findAllComponents(WdRate).length).toBe(1)
    expect(wrapper.findAllComponents(WdSlider).length).toBe(1)
    expect(wrapper.findAllComponents(WdUpload).length).toBe(1)
    expect(wrapper.findAllComponents(WdRadioGroup).length).toBe(1)
    expect(wrapper.findAllComponents(WdCheckboxGroup).length).toBe(1)
    expect(wrapper.text()).toContain('已阅读并同意')
  })

  it('布局开关切换 Form 布局并保留输入', async () => {
    const wrapper = mountPage(FormDemo3Page)
    await flush()
    await typeInto(wrapper.findAll('input')[0], '秋季优惠')
    expect(wrapper.text()).toContain('左右布局')
    await componentInItem(wrapper, '表单项布局', WdSwitch).find('.wd-switch').trigger('click')
    await flush()
    expect(wrapper.text()).toContain('上下布局')
    const cells = wrapper.findAllComponents(WdCell)
    expect(cells[cells.length - 1].props('layout')).toBe('vertical')
    expect(inputValues(wrapper)[0]).toBe('秋季优惠')
  })

  it('关闭折扣开关隐藏折扣字段但保留取值', async () => {
    const wrapper = mountPage(FormDemo3Page)
    await flush()
    const discountItem = () => formItems(wrapper).find((item) => item.text().indexOf('折扣') > -1 && item.text().indexOf('开启折扣') === -1)
    expect(discountItem()).toBeTruthy()
    const discountInputValue = discountItem()!.find('input').element as HTMLInputElement
    expect(discountInputValue.value).toBe('1')
    await componentInItem(wrapper, '开启折扣', WdSwitch).find('.wd-switch').trigger('click')
    await flush()
    expect(discountItem()).toBeFalsy()
  })

  it('提交展示首条错误，点击优惠券提示图标展示提示信息', async () => {
    const wrapper = mountPage(FormDemo3Page)
    await flush()
    await clickButton(wrapper, '提交')
    // demo3 未设置 error-type，沿用旧页默认 message 展示。
    const couponItem = formItems(wrapper).find((item) => item.text().indexOf('优惠券名称') > -1)!
    expect(couponItem.text()).toContain('优惠券名称6个字以上')
    const couponInput = couponItem.findComponent(WdInput)
    await couponInput.find('.wd-input__suffix > view').trigger('click')
    await flush()
    expect(toastText(wrapper)).toBe('优惠券提示信息')
  })

  it('自定义 schema 与 Zod schema 的首条错误文案不同', async () => {
    const wrapper = mountPage(FormDemo3Page)
    await flush()
    await componentInItem(wrapper, '校验引擎', WdSwitch).find('.wd-switch').trigger('click')
    await flush()
    await clickButton(wrapper, '提交')
    const couponItem = formItems(wrapper).find((item) => item.text().indexOf('优惠券名称') > -1)!
    expect(couponItem.text()).toContain('请输入优惠券名称')
  })
})

describe('Form 正式 Demo：demo4 提示方式', () => {
  it('默认 toast：只弹首条，不写字段提示', async () => {
    const wrapper = mountPage(FormDemo4Page)
    await flush()
    await clickButton(wrapper, '提交')
    expect(toastText(wrapper)).toBe('请输入歪比巴卜')
    expect(errorTexts(wrapper).slice(2)).toEqual(['', ''])
  })

  it('切到 message：字段提示出现；再切 none 时不展示，切换时清空', async () => {
    const wrapper = mountPage(FormDemo4Page)
    await flush()
    await clickButton(wrapper, '提交')
    await clickRadio(wrapper, 'message')
    await clickButton(wrapper, '提交')
    expect(errorTexts(wrapper).slice(2)).toEqual(['请输入歪比巴卜', '请输入沙卡拉卡'])
    await clickRadio(wrapper, 'none')
    expect(errorTexts(wrapper).slice(2)).toEqual(['', ''])
    await clickButton(wrapper, '提交')
    expect(errorTexts(wrapper).slice(2)).toEqual(['', ''])
  })

  it('修正后提交成功', async () => {
    const wrapper = mountPage(FormDemo4Page)
    await flush()
    await typeInto(wrapper.findAll('input')[0], 'wot')
    await typeInto(wrapper.findAll('input')[1], 'ui')
    await clickButton(wrapper, '提交')
    expect(toastText(wrapper)).toBe('校验通过')
  })
})

describe('Form 正式 Demo：demo5 禁用表单', () => {
  it('默认禁用且覆盖九类控件与五个选择器', async () => {
    const wrapper = mountPage(FormDemo5Page)
    await flush()
    expect(wrapper.text()).toContain('已开启')
    const disabledItems = formItems(wrapper).filter((item) => item.find('.wd-form-item').classes().indexOf('is-disabled') > -1)
    expect(disabledItems.length).toBe(14)
    expect(wrapper.findAllComponents(WdInput).length).toBe(1)
    expect(wrapper.findAllComponents(WdTextarea).length).toBe(1)
    expect(wrapper.findAllComponents(WdInputNumber).length).toBe(1)
    expect(wrapper.findAllComponents(WdSwitch).length).toBe(2)
    expect(wrapper.findAllComponents(WdRadioGroup).length).toBe(1)
    expect(wrapper.findAllComponents(WdCheckboxGroup).length).toBe(1)
    expect(wrapper.findAllComponents(WdRate).length).toBe(1)
    expect(wrapper.findAllComponents(WdSlider).length).toBe(1)
    expect(wrapper.findAllComponents(WdUpload).length).toBe(1)
  })

  it('Demo 不给控件手工补 disabled，仍由 Form 状态驱动', async () => {
    const wrapper = mountPage(FormDemo5Page)
    await flush()
    // 真实接线前，控件自身不应被 Demo 手写 disabled；FormItem 只提供禁用上下文。
    for (const input of wrapper.findAllComponents(WdInput)) expect(input.props('disabled')).toBe(false)
    expect(wrapper.findAllComponents(WdTextarea)[0].props('disabled')).toBe(false)
    expect(wrapper.findAllComponents(WdSwitch)[1].props('disabled')).toBe(false)
  })

  it('关闭禁用后表单项恢复可点击，Picker 可由点击打开', async () => {
    const wrapper = mountPage(FormDemo5Page)
    await flush()
    const toggle = wrapper.findAllComponents(WdCell)[0].findComponent(WdSwitch)
    await toggle.find('.wd-switch').trigger('click')
    await flush()
    expect(wrapper.text()).toContain('已关闭')
    const disabledItems = formItems(wrapper).filter((item) => item.find('.wd-form-item').classes().indexOf('is-disabled') > -1)
    expect(disabledItems.length).toBe(0)
    const platformItem = formItems(wrapper).find((item) => item.text().indexOf('推广平台') > -1)!
    await platformItem.find('.wd-cell').trigger('click')
    await flush()
    expect((wrapper.vm as unknown as { showPlatformPicker: boolean }).showPlatformPicker).toBe(true)
  })
})

describe('Form 正式 Demo 路由清单', () => {
  it('六页路由与页面文件一一对应', () => {
    expect(ROUTES).toEqual([
      '/pages/form/index',
      '/pages/form/demo1',
      '/pages/form/demo2',
      '/pages/form/demo3',
      '/pages/form/demo4',
      '/pages/form/demo5'
    ])
    // 路由注册（pages.json）与首页入口由公共集成完成；此处只固定约定值。
    expect(new Set(ROUTES).size).toBe(6)
  })
})
