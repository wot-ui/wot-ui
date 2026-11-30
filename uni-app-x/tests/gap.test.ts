import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import WdGap from '../uni_modules/wot-ui-x/components/wd-gap/wd-gap.vue'
import { addUnit } from '../uni_modules/wot-ui-x/common/props'

enableAutoUnmount(afterEach)

/** jsdom 会把内联样式解析进 CSSOM，这里按属性读取以避开格式归一化。 */
function css(wrapper: ReturnType<typeof mount>, property: string): string {
  return (wrapper.element as HTMLElement).style.getPropertyValue(property)
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

describe('Gap 尺寸、背景与安全区契约', () => {
  it('默认高度 14px、背景透明，不生成安全区类', () => {
    const wrapper = mount(WdGap)
    expect(wrapper.classes()).toContain('wd-gap')
    expect(wrapper.classes()).not.toContain('wd-gap--safe')
    expect(css(wrapper, 'background')).toBe('')
    expect(css(wrapper, 'height')).toBe('14px')
  })

  it('数值 0 与未设置值按旧逻辑处理', async () => {
    const wrapper = mount(WdGap)
    await wrapper.setProps({ height: 0 })
    expect(css(wrapper, 'height')).toBe('0px')
    await wrapper.setProps({ height: undefined })
    expect(css(wrapper, 'height')).toBe('14px')
  })

  it('带单位字符串与纯数字字符串按旧 addUnit 规则处理', () => {
    expect(addUnit(0)).toBe('0px')
    expect(addUnit(14)).toBe('14px')
    expect(addUnit('20')).toBe('20px')
    expect(addUnit('120rpx')).toBe('120rpx')
    expect(addUnit('100%')).toBe('100%')
  })

  it('背景与高度可动态更新，custom-style 追加在生成样式之后', async () => {
    const wrapper = mount(WdGap, { props: { bgColor: '#1C64FD', height: 40, customStyle: 'width:80%;' } })
    expect(css(wrapper, 'background')).toBe(normalize('background', '#1C64FD'))
    expect(css(wrapper, 'height')).toBe('40px')
    expect(css(wrapper, 'width')).toBe('80%')
    await wrapper.setProps({ bgColor: '#F14646' })
    expect(css(wrapper, 'background')).toBe(normalize('background', '#F14646'))
  })

  it('safe-area-bottom 只追加类，不向组件写入固定像素，避免与 padding 重复', () => {
    const wrapper = mount(WdGap, { props: { safeAreaBottom: true, height: 120, bgColor: '#FFFFFF' } })
    expect(wrapper.classes()).toContain('wd-gap--safe')
    expect(css(wrapper, 'height')).toBe('120px')
    expect(css(wrapper, 'padding-bottom')).toBe('')
  })

  it('custom-class 合并到根节点，不影响尺寸与背景声明', () => {
    const wrapper = mount(WdGap, { props: { customClass: 'page-gap__custom-gap' } })
    expect(wrapper.classes()).toContain('page-gap__custom-gap')
    expect(css(wrapper, 'height')).toBe('14px')
  })
})
