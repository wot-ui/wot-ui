import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, test, vi } from 'vitest'
import * as utils from '@/uni_modules/wot-ui/common/util'
import WdSlideVerify from '@/uni_modules/wot-ui/components/wd-slide-verify/wd-slide-verify.vue'
import WdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'

function point(clientX: number) {
  return { touches: [{ clientX, clientY: 0 }] }
}

describe('wd-slide-verify', () => {
  test('基本渲染', () => {
    const wrapper = mount(WdSlideVerify)
    expect(wrapper.classes()).toContain('wd-slide-verify')
    expect(wrapper.find('.wd-slide-verify__text').exists()).toBe(true)
    expect(wrapper.find('.wd-slide-verify__track').exists()).toBe(true)
    expect(wrapper.find('.wd-slide-verify__button').exists()).toBe(true)
  })

  test('自定义属性', () => {
    const wrapper = mount(WdSlideVerify, {
      props: {
        text: 'Custom Text',
        successText: 'Success!',
        backgroundColor: '#000000',
        activeBackgroundColor: '#ffffff',
        icon: 'star',
        successIcon: 'success',
        iconSize: 30,
        successIconSize: 20
      }
    })

    const root = wrapper.find('.wd-slide-verify')
    // rootStyle 使用 background 简写（非 background-color）
    expect(root.attributes('style')).toContain('background: rgb(0, 0, 0)')

    expect(wrapper.find('.wd-slide-verify__text').text()).toBe('Custom Text')

    // Check icon props (might need to check wd-icon component props or class)
    const icon = wrapper.findComponent({ name: 'wd-icon' })
    expect(icon.props('name')).toBe('star')
    expect(icon.props('size')).toBe(30)
  })

  test('iconPrefix 和 cssIcon 透传到滑块图标与成功图标', async () => {
    const prefixWrapper = mount(WdSlideVerify, {
      props: {
        icon: 'i-carbon-arrow-right',
        iconPrefix: 'fish'
      }
    })

    await flushPromises()

    const prefixIcon = prefixWrapper.findComponent(WdIcon)
    expect(prefixIcon.classes()).toContain('fish-i-carbon-arrow-right')
    expect(prefixIcon.classes()).not.toContain('wd-icon--css')

    const wrapper = mount(WdSlideVerify, {
      props: {
        icon: 'i-carbon-arrow-right',
        successIcon: 'i-carbon-checkmark',
        iconPrefix: 'fish',
        cssIcon: true
      }
    })

    await flushPromises()

    const icon = wrapper.findComponent(WdIcon)
    expect(icon.classes()).toContain('wd-icon--css')
    expect(icon.classes()).toContain('i-carbon-arrow-right')

    const button = wrapper.find('.wd-slide-verify__button')
    await button.trigger('touchstart', { touches: [{ clientX: 0, clientY: 0 }] })
    await button.trigger('touchmove', { touches: [{ clientX: 260, clientY: 0 }] })
    await button.trigger('touchend')
    await wrapper.vm.$nextTick()

    const successIcon = wrapper.find('.wd-slide-verify__button-icon--success')
    expect(successIcon.classes()).toContain('wd-icon--css')
    expect(successIcon.classes()).toContain('i-carbon-checkmark')
  })

  test('文案插槽优先于同名属性，成功插槽只在通过后显示', async () => {
    const wrapper = mount(WdSlideVerify, {
      props: { text: '初始属性', successText: '成功属性' },
      slots: {
        text: '<div class="custom-text">Slot Text</div>',
        'success-text': '<div class="custom-success-text">Success Slot</div>',
        icon: '<div class="custom-icon">Icon Slot</div>'
      }
    })

    expect(wrapper.find('.custom-text').text()).toBe('Slot Text')
    expect(wrapper.find('.custom-icon').text()).toBe('Icon Slot')
    expect(wrapper.text()).not.toContain('初始属性')
    expect(wrapper.find('.custom-success-text').exists()).toBe(false)
    await flushPromises()
    const button = wrapper.get('.wd-slide-verify__button')
    await button.trigger('touchstart', point(0))
    await button.trigger('touchmove', point(260))
    expect(wrapper.text()).toContain('Slot Text')
    await wrapper.setProps({ slideText: '正在验证' })
    expect(wrapper.text()).toContain('正在验证')
    expect(wrapper.text()).not.toContain('Slot Text')
    expect(wrapper.find('.custom-success-text').exists()).toBe(false)
    await button.trigger('touchend')
    expect(wrapper.get('.custom-success-text').text()).toBe('Success Slot')
    expect(wrapper.text()).not.toContain('成功属性')
    expect(wrapper.text()).not.toContain('Slot Text')
    wrapper.vm.reset()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.custom-success-text').exists()).toBe(false)
    expect(wrapper.get('.custom-text').text()).toBe('Slot Text')
    wrapper.unmount()
  })

  test('三态文案按抬手结果切换，失败后可立即重试，成功后锁定直到重置', async () => {
    const wrapper = mount(WdSlideVerify, { props: { text: '请拖动', slideText: '正在验证', successText: '已通过' } })
    await flushPromises()
    const button = wrapper.get('.wd-slide-verify__button')
    expect(wrapper.text()).toBe('请拖动')
    await button.trigger('touchstart', point(0))
    await button.trigger('touchmove', point(249))
    expect(wrapper.text()).toBe('正在验证')
    await button.trigger('touchend')
    expect(wrapper.emitted('fail')).toHaveLength(1)
    expect(wrapper.text()).toBe('请拖动')
    await button.trigger('touchstart', point(0))
    await button.trigger('touchmove', point(250))
    expect(wrapper.text()).toBe('正在验证')
    expect(wrapper.emitted('success')).toBeUndefined()
    await button.trigger('touchend')
    expect(wrapper.text()).toBe('已通过')
    await button.trigger('touchstart', point(0))
    await button.trigger('touchend')
    expect(wrapper.emitted('success')).toHaveLength(1)
    expect(wrapper.text()).toBe('已通过')
    wrapper.vm.reset()
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('请拖动')
    wrapper.unmount()
  })

  test('未传或清空 slideText 时复用初始提示，成功文案只在通过后出现', async () => {
    const wrapper = mount(WdSlideVerify)
    await flushPromises()
    const button = wrapper.get('.wd-slide-verify__button')
    expect(wrapper.text()).toBe('向右滑动验证')
    await button.trigger('touchstart', point(0))
    await button.trigger('touchmove', point(260))
    expect(wrapper.text()).toBe('向右滑动验证')
    await wrapper.setProps({ text: '继续拖动', slideText: '' })
    expect(wrapper.text()).toBe('继续拖动')
    await button.trigger('touchend')
    expect(wrapper.text()).toBe('验证通过')
  })

  test.each(['touchcancel', 'disabled', 'reset'])('%s 中断拖动后恢复提示，不触发结果事件', async (action) => {
    const wrapper = mount(WdSlideVerify, { props: { text: '请拖动', slideText: '正在验证' } })
    await flushPromises()
    const button = wrapper.get('.wd-slide-verify__button')
    await button.trigger('touchstart', point(0))
    await button.trigger('touchmove', point(260))
    if (action === 'touchcancel') await button.trigger('touchcancel')
    if (action === 'disabled') await wrapper.setProps({ disabled: true })
    if (action === 'reset') wrapper.vm.reset()
    await button.trigger('touchend')
    expect(wrapper.classes()).not.toContain('is-dragging')
    expect(wrapper.text()).toBe('请拖动')
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.emitted('fail')).toBeUndefined()
    await wrapper.setProps({ disabled: false })
    await button.trigger('touchstart', point(0))
    await button.trigger('touchmove', point(260))
    await button.trigger('touchend')
    expect(wrapper.emitted('success')).toHaveLength(1)
    wrapper.unmount()
  })

  test.each([
    { name: '轻触起点', moves: [], tolerance: undefined, pass: false },
    { name: '拖到终点后回到起点', moves: [8, 0], tolerance: undefined, pass: false },
    { name: '有限容差大于行程时轻触', moves: [], tolerance: 25, pass: false },
    { name: '向右拖动 1px', moves: [1], tolerance: undefined, pass: true },
    { name: '尚未进入容差范围', moves: [1], tolerance: 6, pass: false },
    { name: '刚好进入容差范围', moves: [2], tolerance: 6, pass: true },
    { name: '正无穷容差允许起点', moves: [], tolerance: Number.POSITIVE_INFINITY, pass: true }
  ])('8px 行程：$name', async ({ moves, tolerance, pass }) => {
    const measure = vi.spyOn(utils, 'getRect').mockResolvedValueOnce({ width: 48, height: 40 })
    const wrapper = mount(WdSlideVerify, { props: { tolerance } })
    try {
      await flushPromises()
      const slider = wrapper.get('.wd-slide-verify__button')
      await slider.trigger('touchstart', point(0))
      for (const x of moves) await slider.trigger('touchmove', point(x))
      await slider.trigger('touchend')
      expect(wrapper.emitted(pass ? 'success' : 'fail')).toHaveLength(1)
      expect(wrapper.emitted(pass ? 'fail' : 'success')).toBeUndefined()
      expect(wrapper.text()).toBe(pass ? '验证通过' : '向右滑动验证')
    } finally {
      measure.mockRestore()
      wrapper.unmount()
    }
  })

  test('没有可拖动距离时不会显示成功提示', async () => {
    vi.mocked(uni.createSelectorQuery).mockImplementationOnce(() => {
      throw new Error('测量失败')
    })
    const wrapper = mount(WdSlideVerify)
    await flushPromises()
    const button = wrapper.get('.wd-slide-verify__button')
    await button.trigger('touchstart', point(0))
    await button.trigger('touchend')
    expect(wrapper.emitted('success')).toBeUndefined()
    expect(wrapper.text()).toBe('向右滑动验证')
    wrapper.unmount()
  })

  test('禁用状态', async () => {
    const wrapper = mount(WdSlideVerify, {
      props: {
        disabled: true
      }
    })

    const button = wrapper.find('.wd-slide-verify__button')

    await button.trigger('touchstart', {
      touches: [{ clientX: 0, clientY: 0 }]
    })

    expect(wrapper.classes()).toContain('is-disabled')

    await button.trigger('touchmove', {
      touches: [{ clientX: 100, clientY: 0 }]
    })

    // 禁用状态下，溻块不能移动，组件状态不变
    expect(wrapper.classes()).toContain('is-disabled')
  })

  test('滑动验证成功', async () => {
    const wrapper = mount(WdSlideVerify, {
      props: {
        tolerance: 10
      }
    })

    // 等待 onMounted 内的 getRect 测量完成（mock 返回 300×40）
    await flushPromises()

    const button = wrapper.find('.wd-slide-verify__button')

    // Start dragging
    await button.trigger('touchstart', {
      touches: [{ clientX: 0, clientY: 0 }]
    })

    // Move to the end (width - height = 300 - 40 = 260)
    await button.trigger('touchmove', {
      touches: [{ clientX: 260, clientY: 0 }]
    })

    // End dragging
    await button.trigger('touchend')

    // Should emit success
    expect(wrapper.emitted('success')).toBeTruthy()
    expect(wrapper.classes()).toContain('is-success')

    // Success icon should be shown (if we check internal state or re-render)
    // The template switches slot based on isPass
    // <slot v-if="isPass" name="success-icon">

    // Wait for Vue to update DOM
    await wrapper.vm.$nextTick()

    // Check if success icon is rendered (default check icon)
    const icons = wrapper.findAllComponents({ name: 'wd-icon' })
    // The last one should be the visible one or we check if the wrapper for success icon exists
    expect(wrapper.find('.wd-slide-verify__button-icon--success').exists()).toBe(true)
  })

  test('滑动验证失败', async () => {
    vi.useFakeTimers()
    const wrapper = mount(WdSlideVerify)

    // 等待 onMounted 内的 getRect 测量完成（mock 返回 300×40）
    await flushPromises()

    const button = wrapper.find('.wd-slide-verify__button')

    // Start dragging
    await button.trigger('touchstart', {
      touches: [{ clientX: 0, clientY: 0 }]
    })

    // Move halfway
    await button.trigger('touchmove', {
      touches: [{ clientX: 100, clientY: 0 }]
    })

    // End dragging
    await button.trigger('touchend')

    // Should emit fail
    expect(wrapper.emitted('fail')).toBeTruthy()
    expect(wrapper.classes()).not.toContain('is-success')

    // 失败后位置应重置，检查组件代替状态
    vi.runAllTimers()
    vi.useRealTimers()
  })

  test('重置方法', async () => {
    const wrapper = mount(WdSlideVerify)

    // 等待 onMounted 内的 getRect 测量完成（mock 返回 300×40）
    await flushPromises()

    // Simulate success first
    const button = wrapper.find('.wd-slide-verify__button')
    await button.trigger('touchstart', { touches: [{ clientX: 0, clientY: 0 }] })
    await button.trigger('touchmove', { touches: [{ clientX: 260, clientY: 0 }] })
    await button.trigger('touchend')

    expect(wrapper.classes()).toContain('is-success')

    // Call reset
    await wrapper.vm.reset()

    expect(wrapper.classes()).not.toContain('is-success')
  })
})

describe('滑动验证的触点归属', () => {
  function finger(identifier: number, clientX: number) {
    return { identifier, clientX, clientY: 12 }
  }

  test.each(['touchend', 'touchcancel'])('第二指 %s 不会结束发起手指的拖动', async (action) => {
    const wrapper = mount(WdSlideVerify, { props: { slideText: '正在验证' } })
    await flushPromises()
    const slider = wrapper.get('.wd-slide-verify__button')
    const first = finger(0, 10)
    const middle = finger(0, 120)
    const other = finger(5, 126)
    const end = finger(0, 270)
    await slider.trigger('touchstart', { touches: [first], changedTouches: [first] })
    await slider.trigger('touchmove', { touches: [middle] })
    await slider.trigger('touchstart', { touches: [middle, other], changedTouches: [other] })
    await slider.trigger('touchmove', { touches: [finger(5, 279), middle], changedTouches: [finger(5, 279)] })
    expect((wrapper.get('.wd-slide-verify__track').element as HTMLElement).style.width).toBe('150px')
    await slider.trigger('touchmove', { touches: [end, other], changedTouches: [end] })
    await slider.trigger(action, { touches: [end], changedTouches: [other] })
    expect(wrapper.classes()).toContain('is-dragging')
    expect(wrapper.get('.wd-slide-verify__text').text()).toBe('正在验证')
    expect(wrapper.emitted('fail')).toBeUndefined()
    expect(wrapper.emitted('success')).toBeUndefined()
    await slider.trigger('touchend', { touches: [], changedTouches: [end] })
    expect(wrapper.emitted('success')).toHaveLength(1)
    wrapper.unmount()
  })

  test.each(['disabled', 'reset'])('%s 后新一轮跟踪新触点，忽略旧指的释放和迟到的取消', async (action) => {
    const wrapper = mount(WdSlideVerify, { props: { slideText: '正在验证' } })
    await flushPromises()
    const slider = wrapper.get('.wd-slide-verify__button')
    const old = finger(0, 120)
    const next = finger(5, 10)
    const end = finger(5, 270)
    await slider.trigger('touchstart', { touches: [old] })
    if (action === 'reset') {
      wrapper.vm.reset()
      await wrapper.vm.$nextTick()
    } else {
      await wrapper.setProps({ disabled: true })
      await wrapper.setProps({ disabled: false })
    }
    await slider.trigger('touchstart', { touches: [old, next], changedTouches: [next] })
    await slider.trigger('touchend', { touches: [next], changedTouches: [old] })
    expect(wrapper.classes()).toContain('is-dragging')
    expect(wrapper.emitted('fail')).toBeUndefined()
    await slider.trigger('touchmove', { touches: [end] })
    await slider.trigger('touchcancel', { changedTouches: [old] })
    expect(wrapper.classes()).toContain('is-dragging')
    await slider.trigger('touchend', { touches: [], changedTouches: [end] })
    expect(wrapper.emitted('success')).toHaveLength(1)
    wrapper.unmount()
  })

  test('无 identifier 的单指事件可取消、重试并通过', async () => {
    const wrapper = mount(WdSlideVerify, { props: { slideText: '正在验证' } })
    await flushPromises()
    const slider = wrapper.get('.wd-slide-verify__button')
    const first = { clientX: 10, clientY: 12 }
    const last = { clientX: 270, clientY: 12 }
    await slider.trigger('touchstart', { touches: [first] })
    await slider.trigger('touchcancel', { touches: [], changedTouches: [first] })
    expect(wrapper.emitted('fail')).toBeUndefined()
    expect(wrapper.classes()).not.toContain('is-dragging')
    await slider.trigger('touchstart', { touches: [first] })
    await slider.trigger('touchmove', { touches: [last] })
    await slider.trigger('touchend', { touches: [], changedTouches: [] })
    expect(wrapper.emitted('success')).toHaveLength(1)
    wrapper.unmount()
  })
})
