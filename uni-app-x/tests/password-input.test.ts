import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdPasswordInput from '../uni_modules/wot-ui-x/components/wd-password-input/wd-password-input.vue'
import { componentCssTokenNames } from '../uni_modules/wot-ui-x/styles/generated/tokens.generated'

const isWeb = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'h5'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.restoreAllMocks()
})

function cells(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.wd-password-input__item')
}

describe('PasswordInput 展示契约（不是原生输入框）', () => {
  it('旧版默认值保持一致', () => {
    const wrapper = mount(WdPasswordInput)
    expect(wrapper.props()).toMatchObject({
      customClass: '',
      customStyle: '',
      modelValue: '',
      mask: true,
      info: '',
      errorInfo: '',
      gutter: 0,
      length: 6,
      focused: true
    })
    expect(wrapper.classes()).toContain('wd-password-input')
    expect(wrapper.find('input').exists()).toBe(false)
    expect(wrapper.find('textarea').exists()).toBe(false)
  })

  it('按 length 渲染格子；默认遮罩在值位置显示圆点，光标所在格用光标替换值视图', () => {
    const wrapper = mount(WdPasswordInput, { props: { modelValue: '123' } })
    expect(cells(wrapper)).toHaveLength(6)
    // 光标位于值长度位置，因此第 4 格没有 mask 节点，其余 5 格有。
    const dots = wrapper.findAll('.wd-password-input__mask')
    expect(dots).toHaveLength(5)
    expect((dots[0].element as HTMLElement).style.visibility).toBe('visible')
    expect((dots[2].element as HTMLElement).style.visibility).toBe('visible')
    expect((dots[3].element as HTMLElement).style.visibility).toBe('hidden')
    expect(cells(wrapper)[3].find('.wd-password-input__cursor').exists()).toBe(true)
    expect(wrapper.findAll('.wd-password-input__value text')).toHaveLength(0)
  })

  it('mask=false 时逐格显示明文，空位不显示文本', () => {
    const wrapper = mount(WdPasswordInput, { props: { modelValue: '123', mask: false } })
    expect(wrapper.findAll('.wd-password-input__value text').map((item) => item.text())).toEqual(['1', '2', '3'])
    expect(wrapper.findAll('.wd-password-input__mask')).toHaveLength(5)
  })

  it('focused 在值长度位置显示光标；满位与失焦不显示', async () => {
    const wrapper = mount(WdPasswordInput, { props: { modelValue: '12' } })
    expect(wrapper.findAll('.wd-password-input__cursor')).toHaveLength(1)
    expect(cells(wrapper)[2].find('.wd-password-input__cursor').exists()).toBe(true)

    await wrapper.setProps({ modelValue: '123456' })
    expect(wrapper.find('.wd-password-input__cursor').exists()).toBe(false)

    await wrapper.setProps({ modelValue: '12', focused: false })
    expect(wrapper.find('.wd-password-input__cursor').exists()).toBe(false)
  })

  it('默认无间距时逐格有边框：首尾圆角、中间无右分隔线', () => {
    const wrapper = mount(WdPasswordInput, { props: { modelValue: '123' } })
    const items = cells(wrapper)
    expect(items[0].classes()).toContain('is-border')
    expect((items[0].element as HTMLElement).style.borderTopLeftRadius).toBe('6px')
    expect((items[0].element as HTMLElement).style.borderBottomLeftRadius).toBe('6px')
    expect((items[0].element as HTMLElement).style.borderRightWidth).toBe('0px')
    expect((items[5].element as HTMLElement).style.borderRightWidth).toBe('1px')
    expect((items[5].element as HTMLElement).style.borderTopRightRadius).toBe('6px')
    expect((items[2].element as HTMLElement).style.borderTopLeftRadius).toBe('')
  })

  it('gutter 数字按 px 作为格间距并移除边框；字符串 0 保留“有间距”真值', () => {
    const numeric = mount(WdPasswordInput, { props: { gutter: 10 } })
    expect(cells(numeric)[0].classes()).not.toContain('is-border')
    expect((cells(numeric)[0].element as HTMLElement).style.marginLeft).toBe('0px')
    expect((cells(numeric)[1].element as HTMLElement).style.marginLeft).toBe('10px')

    const numericZero = mount(WdPasswordInput, { props: { gutter: 0 } })
    expect(cells(numericZero)[0].classes()).toContain('is-border')

    const stringZero = mount(WdPasswordInput, { props: { gutter: '0' } })
    expect(cells(stringZero)[0].classes()).not.toContain('is-border')
    expect((cells(stringZero)[1].element as HTMLElement).style.marginLeft).toBe('0px')
  })

  it('提示与错误信息：错误优先；样式颜色随状态变化', async () => {
    const info = mount(WdPasswordInput, { props: { info: '提示' } })
    expect(info.get('.wd-password-input__info').text()).toBe('提示')
    expect((info.get('.wd-password-input__info').element as HTMLElement).style.color).toBe('rgb(134, 138, 156)')

    const error = mount(WdPasswordInput, { props: { info: '提示', errorInfo: '错误' } })
    expect(error.get('.wd-password-input__info').text()).toBe('错误')
    expect((error.get('.wd-password-input__info').element as HTMLElement).style.color).toBe('rgb(241, 70, 70)')

    await info.setProps({ info: '', errorInfo: '' })
    expect(info.find('.wd-password-input__info').exists()).toBe(false)
  })

  it.runIf(!isWeb)('非 Web 端 touchstart 只派发 focus，click 不触发，不产生 update:modelValue 或 input', async () => {
    const wrapper = mount(WdPasswordInput, { props: { modelValue: '12' } })
    await wrapper.get('.wd-password-input__security').trigger('touchstart')
    await wrapper.get('.wd-password-input__security').trigger('click')
    expect(wrapper.emitted('focus')).toHaveLength(1)
    expect(wrapper.emitted('focus')?.[0]?.[0]).toBeInstanceOf(Event)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('input')).toBeUndefined()
  })

  it.runIf(isWeb)('Web 端仅在 click 派发一次 focus，touchstart 不提前触发，避免遮罩吞掉同一手势', async () => {
    const wrapper = mount(WdPasswordInput, { props: { modelValue: '12' } })
    const security = wrapper.get('.wd-password-input__security')
    await security.trigger('touchstart')
    expect(wrapper.emitted('focus')).toBeUndefined()
    await security.trigger('touchend')
    expect(wrapper.emitted('focus')).toBeUndefined()
    await security.trigger('click')
    expect(wrapper.emitted('focus')).toHaveLength(1)
    expect(wrapper.emitted('focus')?.[0]?.[0]).toBeInstanceOf(Event)
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('input')).toBeUndefined()
  })

  it('customClass/customStyle 应用到根节点，并保留外面距', () => {
    const wrapper = mount(WdPasswordInput, { props: { customClass: 'custom-password', customStyle: 'background-color:red;' } })
    expect(wrapper.classes()).toContain('custom-password')
    expect((wrapper.element as HTMLElement).style.width).toBe('100%')
    expect((wrapper.element as HTMLElement).style.padding).toBe('0px 16px')
    expect((wrapper.element as HTMLElement).style.margin).toBe('')
    expect((wrapper.element as HTMLElement).style.backgroundColor).toBe('red')
  })

  it('length=4 与 0 的边界', () => {
    expect(cells(mount(WdPasswordInput, { props: { length: 4 } }))).toHaveLength(4)
    expect(cells(mount(WdPasswordInput, { props: { length: 0 } }))).toHaveLength(0)
  })
})

describe('PasswordInput 组件令牌消费', () => {
  it('光标高度和周期、点尺寸和格子背景均接受局部覆盖', () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        themeVars: { passwordInputCursorHeight: '65%', passwordInputCursorDuration: '2s', passwordInputDotSize: '13px', passwordInputBg: '#123456' }
      },
      slots: { default: () => h(WdPasswordInput, { modelValue: '1' }) }
    })
    const cursor = wrapper.get('.wd-password-input__cursor').element as HTMLElement
    expect(cursor.style.height).toBe('65%')
    expect(cursor.style.animationDuration).toBe('2s')
    expect((wrapper.get('.wd-password-input__mask').element as HTMLElement).style.width).toBe('13px')
    const item = wrapper.get('.wd-password-input__item').element as HTMLElement
    expect(item.classList.contains('wd-password-input__item--bg')).toBe(true)
    expect((componentCssTokenNames as readonly string[]).includes('password-input-bg')).toBe(true)
    if (item.style.backgroundColor) {
      const normalized = document.createElement('div').style
      normalized.backgroundColor = item.style.backgroundColor
      expect(normalized.backgroundColor).toBe('rgb(18, 52, 86)')
    }
  })
})
