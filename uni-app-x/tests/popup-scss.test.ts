import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import PopupContent from '../uni_modules/wot-ui-x/components/wd-popup/popup-content.vue'
import WdTransition from '../uni_modules/wot-ui-x/components/wd-transition/wd-transition.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'

const enabled = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', () => ({ themeStyleEnabled: enabled }))
enableAutoUnmount(afterEach)
afterEach(() => enabled.clear())
const Resolver = defineComponent({
  props: ['properties', 'revision'],
  emits: ['resolved'],
  setup: () => () => h('view')
})

describe('Popup 实际面板的 SCSS 接线（逻辑验证，不代表原生绘制）', () => {
  it('重复挂载时仅 Android 在容器挂载后提升固定定位，关闭仍隐藏', async () => {
    const android = process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android'
    for (const position of ['bottom', 'center'] as const) {
      const wrapper = mount(PopupContent, { props: { modelValue: true, position, duration: false, lockScroll: false } })
      const style = wrapper.get<HTMLElement>('.wd-popup-wrapper').element.style
      expect(style.position).toBe(android ? 'absolute' : '')
      await nextTick()
      expect(style.position).toBe(android ? 'fixed' : '')
      expect(style.pointerEvents).toBe('auto')
      await wrapper.setProps({ modelValue: false })
      await vi.waitFor(() => expect(wrapper.emitted('after-leave')).toEqual([[]]))
      expect(style.display).toBe('none')
      expect(style.pointerEvents).toBe('none')
      wrapper.unmount()
    }
  })

  it('切换五种位置时只保留朝向内容区的圆角，关闭图标始终位于面板内', async () => {
    const corners = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
    const positions = [
      ['center', corners],
      ['top', ['bottom-left', 'bottom-right']],
      ['bottom', ['top-left', 'top-right']],
      ['left', ['top-right', 'bottom-right']],
      ['right', ['top-left', 'bottom-left']]
    ] as const
    for (const corner of corners) enabled.add(`popup.panel|popup-radius|border-${corner}-radius|.wd-popup__panel--radius-${corner}`)
    const wrapper = mount(PopupContent, {
      props: { modelValue: true, round: true, duration: false, modal: false, lockScroll: false, closable: true }
    })
    for (const [position, rounded] of positions) {
      await wrapper.setProps({ position })
      const panel = wrapper.get('.wd-popup__panel')
      const style = (panel.element as HTMLElement).style
      for (const corner of corners) {
        const active = rounded.some((name) => name === corner)
        expect(panel.classes().includes('wd-popup__panel--radius-' + corner)).toBe(active)
        expect(style.getPropertyValue('border-' + corner + '-radius')).toBe(active ? '' : '0px')
      }
      expect(panel.getComponent(WdIcon).classes()).toContain('wd-popup__close')
    }
  })

  it('Transition 单根持有平坦类，外侧圆角独立让位给 SCSS，显式 customStyle 继续最后合并', async () => {
    for (const [token, consumer, property, selector] of [
      ['popup-bg', 'popup.panel', 'background-color', '.wd-popup__panel--bg'],
      ['popup-radius', 'popup.panel', 'border-top-left-radius', '.wd-popup__panel--radius-top-left'],
      ['popup-radius', 'popup.panel', 'border-top-right-radius', '.wd-popup__panel--radius-top-right'],
      ['popup-close-margin', 'popup.close-position', 'top', '.wd-popup__close--top'],
      ['popup-close-margin', 'popup.close-position', 'right', '.wd-popup__close--right']
    ])
      enabled.add([consumer, token, property, selector].join('|'))
    const wrapper = mount(PopupContent, {
      props: { modelValue: true, position: 'bottom', round: true, duration: false, lockScroll: false, modal: false, closable: true }
    })
    await nextTick()
    const panel = wrapper.getComponent(WdTransition)
    expect(panel.classes()).toEqual(expect.arrayContaining(['wd-popup__panel', 'wd-popup__panel--bg', 'wd-popup__panel--radius-top-left']))
    const style = (panel.element as HTMLElement).style
    expect(style.backgroundColor).toBe('')
    expect(style.borderTopLeftRadius).toBe('')
    expect(style.borderTopRightRadius).toBe('')
    expect(style.borderBottomLeftRadius).toBe('0px')
    expect(style.borderBottomRightRadius).toBe('0px')
    expect(wrapper.getComponent(WdIcon).classes()).toEqual(expect.arrayContaining(['wd-popup__close', 'wd-popup__close--top']))
    expect((wrapper.getComponent(WdIcon).element as HTMLElement).style.top).toBe('')
    await wrapper.setProps({ customStyle: 'background-color:#123456;border-radius:7px;' })
    expect(style.backgroundColor).toBe('rgb(18, 52, 86)')
    expect(style.borderRadius).toBe('7px')
    await wrapper.setProps({ customStyle: '', position: 'left' })
    expect(panel.classes()).not.toContain('wd-popup__panel--radius-top-left')
    expect(panel.classes()).toContain('wd-popup__panel--radius-bottom-right')
    expect(style.borderTopLeftRadius).toBe('0px')
    expect(style.borderBottomRightRadius).toBe('8px')
  })

  it('关闭图标通过具体值适配接收 SCSS，保留点击关闭契约', async () => {
    enabled.add('popup.close|popup-close-color|color|.wd-popup__close-values--color')
    enabled.add('popup.close|popup-close-size|font-size|.wd-popup__close-values--size')
    const wrapper = mount(PopupContent, {
      props: { modelValue: true, duration: false, lockScroll: false, modal: false, closable: true },
      global: { stubs: { WotStyleResolver: Resolver } }
    })
    await nextTick()
    const probe = wrapper.getComponent(Resolver)
    probe.vm.$emit('resolved', { color: '#123456', 'font-size': '30px' }, probe.props('revision'))
    await nextTick()
    const icon = wrapper.getComponent(WdIcon)
    expect(icon.props()).toMatchObject({ size: '30px', color: '#123456' })
    await icon.trigger('click')
    expect(wrapper.emitted('close')).toEqual([[]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })
})
