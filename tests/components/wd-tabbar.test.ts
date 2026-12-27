import { config, flushPromises, mount } from '@vue/test-utils'
import WdTabbar from '@/uni_modules/wot-ui/components/wd-tabbar/wd-tabbar.vue'
import WdTabbarItem from '@/uni_modules/wot-ui/components/wd-tabbar-item/wd-tabbar-item.vue'
import WdBadge from '@/uni_modules/wot-ui/components/wd-badge/wd-badge.vue'
import WdIcon from '@/uni_modules/wot-ui/components/wd-icon/wd-icon.vue'
import { describe, expect, test, vi } from 'vitest'
import { nextTick, ref } from 'vue'

const globalComponents = {
  WdTabbarItem,
  WdBadge,
  WdIcon
}

config.global.components = globalComponents

function deferred() {
  let resolve!: (value: boolean) => void
  const promise = new Promise<boolean>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('WdTabbar beforeChange', () => {
  function mountTabbar() {
    const beforeChange = vi.fn((): boolean | Promise<boolean> => true)
    const errorHandler = vi.fn()
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0, beforeChange },
      slots: { default: '<wd-tabbar-item /><wd-tabbar-item /><wd-tabbar-item name="me" />' },
      global: { config: { errorHandler } }
    })
    const click = (index: number) => wrapper.findAll('.wd-tabbar-item')[index].trigger('click')
    function expectChanges(...values: (number | string)[]) {
      expect(wrapper.emitted('update:modelValue') ?? []).toEqual(values.map((value) => [value]))
      expect(wrapper.emitted('change') ?? []).toEqual(values.map((value) => [{ value }]))
    }
    return { wrapper, beforeChange, errorHandler, click, expectChanges }
  }

  test.each([
    { mode: 'change 回写', binding: ':model-value="active" @change="active = $event.value"', target: 2, expected: 2, values: [1, 2] },
    { mode: 'v-model 回写', binding: 'v-model="active"', target: 2, expected: 2, values: [1, 2] },
    { mode: '原值回写', target: 2, expected: 2, values: [1, 2] },
    { mode: '转换类型', target: 2, expected: '1', values: [1] },
    { mode: '稍后外部更新', target: 2, expected: 1, values: [1] },
    { mode: '重复点击同一项', target: 1, expected: 1, values: [1] }
  ])('同一轮内先同步放行再异步确认，$mode', async ({ mode, binding, target, expected, values }) => {
    const active = ref<number | string>(0)
    const pending = deferred()
    const beforeChange = vi.fn((): boolean | Promise<boolean> => pending.promise).mockReturnValueOnce(true)
    function update(value: number) {
      if (mode !== '稍后外部更新') {
        active.value = mode === '转换类型' ? String(value) : value
      }
    }
    const wrapper = mount({
      components: { WdTabbar, WdTabbarItem },
      setup: () => ({ active, beforeChange, update }),
      template: `
        <wd-tabbar ${binding ?? ':model-value="active" @update:model-value="update"'} :before-change="beforeChange">
          <wd-tabbar-item :name="0" title="A" />
          <wd-tabbar-item :name="1" title="B" />
          <wd-tabbar-item :name="2" title="C" />
        </wd-tabbar>
      `
    })
    await flushPromises()
    const parent = wrapper.findComponent(WdTabbar)
    const items = wrapper.findAll('.wd-tabbar-item')
    await Promise.all([items[1].trigger('click'), items[target].trigger('click')])
    expect(beforeChange.mock.calls).toEqual([[1], [target]])
    expect(parent.emitted('update:modelValue')).toEqual([[1]])
    if (binding) expect(parent.props('modelValue')).toBe(1)
    if (mode === '稍后外部更新') {
      active.value = 1
      await nextTick()
    }
    pending.resolve(true)
    await flushPromises()

    expect(active.value).toBe(expected)
    expect(parent.emitted('update:modelValue')).toEqual(values.map((value) => [value]))
    expect(parent.emitted('change')).toEqual(values.map((value) => [{ value }]))
    wrapper.unmount()
  })

  test.each([true, false])('只提交最后一次点击，旧请求先完成为 %s', async (olderFirst) => {
    const { beforeChange, click, expectChanges } = mountTabbar()
    const first = deferred()
    const second = deferred()
    beforeChange.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise)
    await click(1)
    await click(2)
    expect(beforeChange.mock.calls).toEqual([[1], ['me']])
    const [early, late] = olderFirst ? [first, second] : [second, first]
    early.resolve(true)
    await flushPromises()
    if (olderFirst) expectChanges()
    else expectChanges('me')
    late.resolve(true)
    await flushPromises()
    expectChanges('me')
  })

  test.each(['false', 'resolve(false)', 'reject', 'throw'])('最新请求被 %s 阻止后，旧请求不会恢复', async (mode) => {
    const { beforeChange, errorHandler, click, expectChanges } = mountTabbar()
    const first = deferred()
    const error = new Error('denied')
    beforeChange.mockReturnValueOnce(first.promise).mockImplementationOnce(() => {
      if (mode === 'throw') throw error
      if (mode === 'reject') return Promise.reject(error)
      return mode === 'false' ? false : Promise.resolve(false)
    })
    await click(1)
    await click(2)
    first.resolve(true)
    await flushPromises()
    expectChanges()
    expect(errorHandler.mock.calls.map(([reason]) => reason)).toEqual(mode === 'throw' ? [error] : [])
    await click(1)
    expectChanges(1)
  })

  test('重复点击待确认项会重新确认，只有最新结果生效', async () => {
    const { beforeChange, click, expectChanges } = mountTabbar()
    const first = deferred()
    beforeChange.mockReturnValueOnce(first.promise)
    await click(1)
    await click(1)
    expect(beforeChange).toHaveBeenCalledTimes(2)
    expectChanges(1)
    first.resolve(true)
    await flushPromises()
    expectChanges(1)
  })

  test('点击当前项取消待确认的切换，不再调用钩子', async () => {
    const { beforeChange, click, expectChanges } = mountTabbar()
    const first = deferred()
    beforeChange.mockReturnValueOnce(first.promise)
    await click(1)
    await click(0)
    first.resolve(true)
    await flushPromises()
    expect(beforeChange).toHaveBeenCalledTimes(1)
    expectChanges()
  })

  test('父级在同一轮更新中改值又恢复，子组件未收到变化时保留待确认的切换', async () => {
    const { wrapper, beforeChange, click, expectChanges } = mountTabbar()
    const pending = deferred()
    beforeChange.mockReturnValueOnce(pending.promise)
    await click(1)
    await Promise.all([wrapper.setProps({ modelValue: 1 }), wrapper.setProps({ modelValue: 0 })])
    pending.resolve(true)
    await flushPromises()
    expectChanges(1)
  })

  test('父级更新选中值后即使切回原值，也忽略旧确认', async () => {
    const { wrapper, beforeChange, click, expectChanges } = mountTabbar()
    const first = deferred()
    beforeChange.mockReturnValueOnce(first.promise)
    await click(1)
    await wrapper.setProps({ modelValue: 'me' })
    await wrapper.setProps({ modelValue: 0 })
    first.resolve(true)
    await flushPromises()
    expectChanges()
  })

  test('连续同步放行的点击仍逐次触发事件', async () => {
    const { click, expectChanges } = mountTabbar()
    await click(1)
    await click(2)
    expectChanges(1, 'me')
  })
})

describe('WdTabbar', () => {
  test('基本渲染与子项渲染', async () => {
    const wrapper = mount({
      template: `
        <wd-tabbar v-model="active">
          <wd-tabbar-item name="home" title="首页" icon="home"></wd-tabbar-item>
          <wd-tabbar-item name="message" title="消息" icon="chat"></wd-tabbar-item>
          <wd-tabbar-item name="me" title="我的" icon="user"></wd-tabbar-item>
        </wd-tabbar>
      `,
      components: {
        WdTabbar
      },
      data() {
        return {
          active: 'home'
        }
      }
    })

    // 检查 Tabbar 是否渲染
    expect(wrapper.find('.wd-tabbar').exists()).toBe(true)

    // 检查 TabbarItem 是否渲染
    const items = wrapper.findAllComponents(WdTabbarItem)
    expect(items.length).toBe(3)

    await nextTick()

    // 检查激活状态：仅少 1 个 item 激活
    const activeBodies = wrapper.findAll('.wd-tabbar-item__body.is-active')
    expect(activeBodies.length).toBe(1)
    const inactiveBodies = wrapper.findAll('.wd-tabbar-item__body.is-inactive')
    expect(inactiveBodies.length).toBe(2)

    // 检查图标和文字是否正确渲染
    expect(items[0].find('.wd-icon-home').exists()).toBe(true)
    expect(items[0].find('.wd-tabbar-item__body-title').text()).toBe('首页')
    expect(items[1].find('.wd-icon-chat').exists()).toBe(true)
    expect(items[1].find('.wd-tabbar-item__body-title').text()).toBe('消息')
    expect(items[2].find('.wd-icon-user').exists()).toBe(true)
    expect(items[2].find('.wd-tabbar-item__body-title').text()).toBe('我的')
  })

  test('切换标签页', async () => {
    const wrapper = mount({
      template: `
        <wd-tabbar v-model="active">
          <wd-tabbar-item title="首页" icon="home" name="home"></wd-tabbar-item>
          <wd-tabbar-item title="消息" icon="chat" name="message"></wd-tabbar-item>
        </wd-tabbar>
      `,
      components: {
        WdTabbar
      },
      data() {
        return {
          active: 'home',
          changedValue: null
        }
      },
      methods: {}
    })

    const items = wrapper.findAllComponents(WdTabbarItem)
    await nextTick()

    // 初始应有 1 个激活项
    expect(wrapper.findAll('.wd-tabbar-item__body.is-active').length).toBe(1)

    // 点击第二个标签
    await items[1].find('.wd-tabbar-item').trigger('click')
    await nextTick()

    // 检查 active 是否更新
    expect(wrapper.vm.active).toBe('message')
    expect(items[0].find('.wd-tabbar-item__body').classes()).not.toContain('is-active')
    expect(items[1].find('.wd-tabbar-item__body').classes()).toContain('is-active')
    const tabbarWrapper = wrapper.findComponent(WdTabbar)
    // 检查 change 事件是否触发
    expect(tabbarWrapper.emitted('change')).toBeTruthy()
  })

  test('徽标显示', async () => {
    const wrapper = mount({
      template: `
        <wd-tabbar v-model="active">
          <wd-tabbar-item title="首页" icon="home"></wd-tabbar-item>
          <wd-tabbar-item title="消息" icon="chat" value="99+"></wd-tabbar-item>
          <wd-tabbar-item title="我的" icon="user" is-dot></wd-tabbar-item>
        </wd-tabbar>
      `,
      components: {
        WdTabbar
      },
      data() {
        return {
          active: 0
        }
      }
    })

    const items = wrapper.findAllComponents(WdTabbarItem)
    const badgeValue = items[1].find('.wd-badge__content')
    const badgeDot = items[2].find('.is-dot')
    expect(badgeValue.exists()).toBe(true)
    expect(badgeValue.text()).toBe('99+')
    expect(badgeDot.exists()).toBe(true)
  })

  test('固定底部与安全区', async () => {
    const wrapper = mount(WdTabbar, {
      props: {
        fixed: true,
        safeAreaInsetBottom: true
      },
      global: {
        components: globalComponents
      }
    })

    expect(wrapper.find('.is-fixed').exists()).toBe(true)
    expect(wrapper.find('.is-safe').exists()).toBe(true)
  })

  test('自定义颜色', async () => {
    const activeColor = 'rgb(255, 0, 0)' // red
    const inactiveColor = 'rgb(0, 0, 255)' // blue
    const wrapper = mount({
      template: `
        <wd-tabbar v-model="active" active-color="${activeColor}" inactive-color="${inactiveColor}">
          <wd-tabbar-item name="home" title="首页" icon="home"></wd-tabbar-item>
          <wd-tabbar-item name="message" title="消息" icon="chat"></wd-tabbar-item>
        </wd-tabbar>
      `,
      components: {
        WdTabbar
      },
      data() {
        return {
          active: 'home'
        }
      }
    })

    const items = wrapper.findAllComponents(WdTabbarItem)
    await nextTick()

    // 验证激活项使用 activeColor，非激活项使用 inactiveColor
    const activeTitle = wrapper.find('.wd-tabbar-item__body.is-active .wd-tabbar-item__body-title')
    expect(activeTitle.attributes('style')).toContain(`color: ${activeColor}`)
    const inactiveTitle = wrapper.find('.wd-tabbar-item__body.is-inactive .wd-tabbar-item__body-title')
    expect(inactiveTitle.attributes('style')).toContain(`color: ${inactiveColor}`)
  })
})
