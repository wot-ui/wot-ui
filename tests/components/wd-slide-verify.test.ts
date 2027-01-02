import { mount, flushPromises } from '@vue/test-utils'
import { describe, expect, test, vi } from 'vitest'
import * as utils from '@/uni_modules/wot-ui/common/util'
import WdSlideVerify from '@/uni_modules/wot-ui/components/wd-slide-verify/wd-slide-verify.vue'
import WdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'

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

  test('插槽渲染', () => {
    const wrapper = mount(WdSlideVerify, {
      slots: {
        text: '<div class="custom-text">Slot Text</div>',
        'success-text': '<div class="custom-success-text">Success Slot</div>',
        icon: '<div class="custom-icon">Icon Slot</div>'
      }
    })

    expect(wrapper.find('.custom-text').text()).toBe('Slot Text')
    expect(wrapper.find('.custom-icon').text()).toBe('Icon Slot')
    // Success text is only visible when passed? No, it's in the track text but covered or visible.
    // The component structure shows success-text slot is inside .wd-slide-verify__track-text
    expect(wrapper.find('.custom-success-text').text()).toBe('Success Slot')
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

function point(clientX: number) {
  return { touches: [{ clientX, clientY: 0 }] }
}

describe('动态几何与并发测量', () => {
  function createDeferred<T>() {
    let resolve!: (value: T) => void
    let reject!: (reason?: unknown) => void
    const promise = new Promise<T>((res, rej) => {
      resolve = res
      reject = rej
    })
    return { promise, resolve, reject }
  }

  test('拖动期间动态缩小/扩大几何与已通过后更新几何', async () => {
    let rect = { width: 300, height: 40 }
    const measure = vi.spyOn(utils, 'getRect').mockImplementation(async () => rect)
    const wrapper = mount(WdSlideVerify, {})
    try {
      await flushPromises()
      const slider = wrapper.get('.wd-slide-verify__button')
      const track = () => wrapper.get('.wd-slide-verify__track').element as HTMLElement

      // 缩小：300x40 (max=260) 拖到 200 后缩小到 200x40 (max=160)，位移应 clamp 到 160 并直接通过
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(200))
      expect(track().style.width).toBe('240px')
      rect = { width: 200, height: 40 }
      await wrapper.vm.init()
      await wrapper.vm.$nextTick()
      expect(track().style.width).toBe('200px')
      await slider.trigger('touchend')
      expect(wrapper.emitted('success')).toHaveLength(1)
      expect(wrapper.emitted('fail')).toBeUndefined()

      // 已通过后尺寸变化：track 应同步到最新终点 300px -> 200px
      rect = { width: 300, height: 40 }
      await wrapper.vm.init()
      await wrapper.vm.$nextTick()
      expect(track().style.width).toBe('300px')
      rect = { width: 200, height: 40 }
      await wrapper.vm.init()
      await wrapper.vm.$nextTick()
      expect(track().style.width).toBe('200px')

      // 重置后在 200x40 拖到 160，再扩大到 300x40 (max=260)，抬手应按最新 260 判 fail
      wrapper.vm.reset()
      await wrapper.vm.$nextTick()
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(160))
      rect = { width: 300, height: 40 }
      await wrapper.vm.init()
      await wrapper.vm.$nextTick()
      await slider.trigger('touchend')
      expect(wrapper.emitted('fail')).toHaveLength(1)
      expect(wrapper.emitted('success')).toHaveLength(1)
    } finally {
      measure.mockRestore()
      wrapper.unmount()
    }
  })

  test('拖动期间缩小行程至 0 后再恢复不会保留幽灵位移', async () => {
    let rect = { width: 300, height: 40 }
    const measure = vi.spyOn(utils, 'getRect').mockImplementation(async () => rect)
    const wrapper = mount(WdSlideVerify, { props: { activeBackgroundColor: '#123456' } })
    try {
      await flushPromises()
      const slider = wrapper.get('.wd-slide-verify__button')
      const track = () => wrapper.get('.wd-slide-verify__track').element as HTMLElement

      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(200))
      expect(track().style.width).toBe('240px')

      rect = { width: 40, height: 40 }
      await wrapper.vm.init()
      await wrapper.vm.$nextTick()
      expect(track().style.width).toBe('40px')
      expect(track().style.background).toBe('transparent')

      rect = { width: 240, height: 40 }
      await wrapper.vm.init()
      await wrapper.vm.$nextTick()
      expect(track().style.width).toBe('40px')
      await slider.trigger('touchend')
      expect(wrapper.emitted('fail')).toHaveLength(1)
      expect(wrapper.emitted('success')).toBeUndefined()

      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(200))
      await slider.trigger('touchend')
      expect(wrapper.emitted('success')).toHaveLength(1)
    } finally {
      measure.mockRestore()
      wrapper.unmount()
    }
  })

  test.each([
    ['行程归零', false, 10],
    ['测量失败', true, 10],
    ['行程归零（无穷容差）', false, Number.POSITIVE_INFINITY],
    ['测量失败（无穷容差）', true, Number.POSITIVE_INFINITY]
  ] as const)('%s：拖动途中失去有效行程后直接抬手只失败一次，恢复后可再次成功', async (_, reject, tolerance) => {
    let rect = { width: 300, height: 40 }
    let failed = false
    const measure = vi.spyOn(utils, 'getRect').mockImplementation(async () => {
      if (failed) throw new Error('query failed')
      return rect
    })
    const wrapper = mount(WdSlideVerify, { props: { tolerance } })
    try {
      await flushPromises()
      const slider = wrapper.get('.wd-slide-verify__button')
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(200))
      failed = reject
      rect = { width: 40, height: 40 }
      await wrapper.vm.init()
      await slider.trigger('touchend')
      await slider.trigger('touchend')
      expect(wrapper.emitted('fail')).toHaveLength(1)
      expect(wrapper.emitted('success')).toBeUndefined()
      expect(wrapper.classes()).not.toContain('is-success')

      failed = false
      rect = { width: 300, height: 40 }
      await wrapper.vm.init()
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(260))
      await slider.trigger('touchend')
      await slider.trigger('touchend')
      expect(wrapper.emitted('success')).toHaveLength(1)
      expect(wrapper.emitted('fail')).toHaveLength(1)
    } finally {
      measure.mockRestore()
      wrapper.unmount()
    }
  })

  test('有限容差覆盖全程时零位移仍失败；无穷容差仅可在有效行程初始位置通过', async () => {
    const w = mount(WdSlideVerify, { props: { tolerance: 999 } })
    try {
      await flushPromises()
      const slider = w.get('.wd-slide-verify__button')
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchend')
      expect(w.emitted('fail')).toHaveLength(1)
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(100))
      await slider.trigger('touchmove', point(0))
      await slider.trigger('touchend')
      expect(w.emitted('fail')).toHaveLength(2)
      expect(w.emitted('success')).toBeUndefined()
      await w.setProps({ tolerance: Number.POSITIVE_INFINITY })
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchend')
      expect(w.emitted('success')).toHaveLength(1)
      expect(w.emitted('fail')).toHaveLength(2)
    } finally {
      w.unmount()
    }
  })

  test('回弹期间并发与延迟 init 交叠时只提交最新测量结果', async () => {
    vi.useFakeTimers()
    const pending: Array<ReturnType<typeof createDeferred<{ width: number; height: number }>>> = []
    let useDeferred = false
    const measure = vi.spyOn(utils, 'getRect').mockImplementation(() => {
      if (!useDeferred) return Promise.resolve({ width: 300, height: 40 })
      const d = createDeferred<{ width: number; height: number }>()
      pending.push(d)
      return d.promise
    })
    const wrapper = mount(WdSlideVerify)
    try {
      await flushPromises()
      const slider = wrapper.get('.wd-slide-verify__button')
      const track = () => wrapper.get('.wd-slide-verify__track').element as HTMLElement

      // 先触发失败进入 300ms 回弹过渡
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(100))
      await slider.trigger('touchend')
      expect(wrapper.emitted('fail')).toHaveLength(1)
      expect(track().style.transition).toBe('all 0.3s ease')

      // 回弹期间发起并发 init #1 和 #2；先完成 #2(200x40)，再迟到返回 #1(300x40)
      useDeferred = true
      const init1 = wrapper.vm.init()
      const init2 = wrapper.vm.init()
      pending[1].resolve({ width: 200, height: 40 })
      await init2
      pending[0].resolve({ width: 300, height: 40 })
      await init1
      await flushPromises()

      // 在 150ms 处打断回弹并拖动 160px（对应 200x40 的终点）
      await vi.advanceTimersByTimeAsync(150)
      await slider.trigger('touchstart', point(0))
      await slider.trigger('touchmove', point(160))
      await slider.trigger('touchend')
      expect(wrapper.emitted('success')).toHaveLength(1)

      // 迟到的旧 init reject 也不得把当前尺寸清零
      const lateReject = wrapper.vm.init()
      const latestOk = wrapper.vm.init()
      pending[3].resolve({ width: 200, height: 40 })
      await latestOk
      pending[2].reject(new Error('stale error'))
      await lateReject
      await flushPromises()
      expect(track().style.width).toBe('200px')

      await vi.advanceTimersByTimeAsync(500)
      expect(track().style.transition).toBe('none')
    } finally {
      measure.mockRestore()
      vi.useRealTimers()
      wrapper.unmount()
    }
  })
})
