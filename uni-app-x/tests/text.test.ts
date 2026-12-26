import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h } from 'vue'
import WdText from '../uni_modules/wot-ui-x/components/wd-text/wd-text.vue'
import { formatDate, formatNumber, formatText, formatTextValue } from '../uni_modules/wot-ui-x/components/wd-text/format-text'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const tokens = resolveTheme()

/** 样式断言同时接受 VueWrapper 根节点与 DOMWrapper 查询结果。 */
interface StyleHost {
  element: Element
}

/** jsdom 会把内联样式解析进 CSSOM，这里按属性读取以避开格式归一化。 */
function css(host: StyleHost, property: string): string {
  const element = host.element
  if (!(element instanceof HTMLElement)) {
    throw new TypeError(`样式断言只接受 HTMLElement，实际为 ${element.nodeName}`)
  }
  return element.style.getPropertyValue(property)
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

describe('Text 格式化与动态属性契约', () => {
  it('align 随属性更新实际文本和外层容器，移除后不强制对齐或占宽', async () => {
    const wrapper = mount(WdText, { props: { text: '正文', prefix: '前', suffix: '后' } })
    const content = wrapper.get('.wd-text__content')
    for (const align of [undefined, 'left', 'center', 'right', undefined] as const) {
      await wrapper.setProps({ align })
      expect(content.text()).toBe('前正文后')
      expect(css(wrapper, 'text-align')).toBe(align ?? '')
      expect(css(content, 'text-align')).toBe(align ?? '')
      expect(content.classes().includes('wd-text__content--aligned')).toBe(!!align)
    }
  })

  it('前缀插槽与后缀属性共用对齐和截断，customStyle 优先覆盖 align', async () => {
    const wrapper = mount(WdText, {
      props: { text: '正文', suffix: '后', align: 'right', lines: 2, customStyle: 'width: 180px; text-align: center;' },
      slots: { prefix: () => h('text', '前') }
    })
    const content = wrapper.get('.wd-text__content')
    expect(content.text()).toBe('前正文后')
    expect(content.attributes('max-lines')).toBe('2')
    expect(css(wrapper, 'width')).toBe('180px')
    expect(css(wrapper, 'text-align')).toBe('center')
    expect(css(content, 'text-align')).toBe('center')
    if (!['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')) {
      expect(css(wrapper, 'display')).toBe('-webkit-box')
      expect(css(wrapper, '-webkit-line-clamp')).toBe('2')
    }
    await wrapper.setProps({ customStyle: '', lines: undefined })
    expect(css(content, 'text-align')).toBe('right')
    expect(content.attributes('max-lines')).toBe('-1')
    expect(css(wrapper, '-webkit-line-clamp')).toBe('')
  })

  it('实际文本节点消费颜色与装饰，customStyle 和动态取消截断不会遗留旧值', async () => {
    const wrapper = mount(WdText, { props: { text: '金额', type: 'success', decoration: 'line-through', lines: 2 } })
    const content = () => wrapper.get('.wd-text__content')
    expect(css(content(), 'color')).toBe(normalize('color', tokens['success-main']))
    expect(css(content(), 'text-decoration-line')).toBe('line-through')
    await wrapper.setProps({ customStyle: 'color:red !important;color:blue;text-decoration:underline;', lines: 0 })
    expect(css(content(), 'color')).toBe('red')
    expect(css(content(), 'text-decoration-line')).toBe('underline')
    expect(content().attributes('max-lines')).toBe('-1')
    expect(css(content(), 'text-overflow')).toBe('')
    expect(css(wrapper, '-webkit-line-clamp')).toBe('')
  })
  it('默认显示空字符串，数字 0 正常显示并随 mode 重新计算', async () => {
    const wrapper = mount(WdText)
    expect(wrapper.text()).toBe('')
    await wrapper.setProps({ text: 0 })
    expect(wrapper.text()).toBe('0')
    await wrapper.setProps({ mode: 'price' })
    expect(wrapper.text()).toBe('0.00')
    await wrapper.setProps({ mode: 'text' })
    expect(wrapper.text()).toBe('0')
  })

  it('动态切换 mode / format / text 时脱敏与还原正确', async () => {
    const wrapper = mount(WdText, { props: { text: '18888888888', mode: 'phone' } })
    expect(wrapper.text()).toBe('18888888888')
    await wrapper.setProps({ format: true })
    expect(wrapper.text()).toBe('188****8888')
    await wrapper.setProps({ format: false })
    expect(wrapper.text()).toBe('18888888888')
    await wrapper.setProps({ text: '张长三', mode: 'name', format: true })
    expect(wrapper.text()).toBe('张**三')
    await wrapper.setProps({ text: '1719976636911', mode: 'date', format: false })
    expect(wrapper.text()).toBe(formatDate(1719976636911, 'YYYY-MM-DD'))
  })

  it('前后缀 props 支持动态更新，插槽优先渲染', async () => {
    const wrapper = mount(WdText, { props: { text: '12345678901', mode: 'phone', format: true, prefix: 'Prefix', suffix: 'Suffix' } })
    expect(wrapper.text()).toBe('Prefix123****8901Suffix')
    await wrapper.setProps({ prefix: 'P2', suffix: 'S2' })
    expect(wrapper.text()).toBe('P2123****8901S2')

    const slotted = mount(WdText, {
      props: { text: '1' },
      slots: { prefix: () => h('text', 'Pre'), suffix: () => h('text', 'Suf') }
    })
    expect(slotted.text()).toBe('Pre1Suf')
  })

  it('金额格式保留两位小数与千分位，前缀与删除线同时生效', () => {
    const wrapper = mount(WdText, {
      props: { text: '16354.156', mode: 'price', type: 'success', decoration: 'line-through', prefix: '￥' }
    })
    expect(wrapper.text()).toBe('￥16,354.16')
    expect(css(wrapper, 'text-decoration')).toBe('line-through')
    expect(css(wrapper, 'color')).toBe(normalize('color', tokens['success-main']))
  })

  it('非法 mode / format 组合沿用旧逻辑：date 返回 Invalid Date，text 脱敏抛错', () => {
    expect(formatTextValue('abc', 'date', false)).toBe('Invalid Date')
    expect(() => formatTextValue('abc', 'text', true)).toThrow('mode must be one of phone or name for encryption')
    expect(formatNumber('0')).toBe('0.00')
    expect(formatText('18888888888', true, 'phone')).toBe('188****8888')
  })

  it('type 决定默认颜色，color 覆盖主题色，非法 type 仅告警且不注入颜色', () => {
    const primary = mount(WdText, { props: { text: '主色', type: 'primary' } })
    expect(css(primary, 'color')).toBe(normalize('color', tokens['primary-6']))

    const custom = mount(WdText, { props: { text: '自定义', type: 'primary', color: '#36B8C2' } })
    expect(css(custom, 'color')).toBe(normalize('color', '#36B8C2'))

    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const invalid = mount(WdText, { props: { text: '非法', type: 'foo' as never } })
    expect(error).toHaveBeenCalledWith('type must be one of primary,error,warning,success,default')
    expect(css(invalid, 'color')).toBe('')
  })

  it('粗体与 1–5 行截断走真实 text 节点的平坦类，其余排版仍写入根节点样式', () => {
    const wrapper = mount(WdText, {
      props: { text: '内容', bold: true, size: '20px', lineHeight: '30px', decoration: 'underline', lines: 2 }
    })
    // 粗体与省略号由 SCSS 类承担，逻辑层不再写竞争内联属性。
    expect(css(wrapper, 'font-weight')).toBe('')
    expect(wrapper.get('.wd-text__content').classes()).toEqual(
      expect.arrayContaining(['wd-text__content', 'wd-text__content--bold', 'wd-text__content--lines-2'])
    )
    expect(css(wrapper, 'font-size')).toBe('20px')
    expect(css(wrapper, 'line-height')).toBe('30px')
    expect(css(wrapper, 'text-decoration')).toBe('underline')
    expect(wrapper.get('.wd-text__content').attributes('max-lines')).toBe('2')
    if (['app', 'app-harmony'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin')) {
      expect(css(wrapper, 'display')).toBe('')
    } else {
      expect(css(wrapper, 'display')).toBe('-webkit-box')
      expect(css(wrapper, '-webkit-line-clamp')).toBe('2')
      expect(css(wrapper, 'overflow')).toBe('hidden')
    }
    // 只有一个真实文本节点时粗体类直接落在该节点。
    expect(mount(WdText, { props: { text: '内容', bold: true } }).findAll('.wd-text__content--bold')).toHaveLength(1)
    // type 有默认值 'default'，因此内容节点始终带一个类型修饰类。
    expect(
      mount(WdText, { props: { text: '内容' } })
        .get('.wd-text__content')
        .classes()
    ).toEqual(['wd-text__content', 'wd-text__content--default'])
  })
  it('lines 为 0、负数或大于 5 时不生成截断样式（沿用旧库 1–5 的类范围）', () => {
    for (const lines of [0, -1, 6]) {
      const wrapper = mount(WdText, { props: { text: '内容', lines } })
      expect(css(wrapper, '-webkit-line-clamp')).toBe('')
    }
    const single = mount(WdText, { props: { text: '内容', lines: 1 } })
    expect(single.get('.wd-text__content').attributes('max-lines')).toBe('1')
  })

  it('size / lineHeight 留空时使用主题字号与行高', () => {
    const wrapper = mount(WdText)
    expect(css(wrapper, 'font-size')).toBe(tokens['typography-body-size-main'])
    expect(css(wrapper, 'line-height')).toBe(tokens['typography-body-line-height-size-main'])
  })

  it('click 始终透传；call 仅在 mode=phone 且存在号码时调用 uni.makePhoneCall', async () => {
    const makePhoneCall = vi.fn()
    vi.stubGlobal('uni', { makePhoneCall })
    const wrapper = mount(WdText, { props: { text: '18888888888', mode: 'phone', call: true } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('click')).toHaveLength(1)
    expect(makePhoneCall).toHaveBeenCalledTimes(1)
    const options = makePhoneCall.mock.calls[0][0] as { phoneNumber: string; fail: (error: unknown) => void }
    expect(options.phoneNumber).toBe('18888888888')
    expect(typeof options.fail).toBe('function')

    const textMode = mount(WdText, { props: { text: '18888888888', mode: 'text', call: true } })
    await textMode.trigger('click')
    expect(makePhoneCall).toHaveBeenCalledTimes(1)
  })

  it('平台没有 uni.makePhoneCall 时明确告警，不伪造拨号成功', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    vi.stubGlobal('uni', {})
    const wrapper = mount(WdText, { props: { text: '18888888888', mode: 'phone', call: true } })
    await wrapper.trigger('click')
    expect(warn).toHaveBeenCalledWith('当前平台没有 uni.makePhoneCall，未发起拨号')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })
})
