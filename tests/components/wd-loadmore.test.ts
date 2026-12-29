import { mount } from '@vue/test-utils'
import WdLoadmore from '@/uni_modules/wot-ui/components/wd-loadmore/wd-loadmore.vue'
import type { LoadMoreState } from '@/uni_modules/wot-ui/components/wd-loadmore/types'
import { describe, expect, test } from 'vitest'
import { defineComponent, nextTick, ref } from 'vue'

// 当前单测目标平台（默认 h5）
const isH5 = (process.env.UNI_PLATFORM || 'h5') === 'h5'

describe('WdLoadmore', () => {
  test('基本渲染', () => {
    const wrapper = mount(WdLoadmore)
    expect(wrapper.classes()).toContain('wd-loadmore')
  })

  test('加载中状态', () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'loading',
        loadingText: '加载中...'
      }
    })
    expect(wrapper.find('.wd-loadmore__loading').exists()).toBeTruthy()
    expect(wrapper.find('.wd-loadmore__text').text()).toBe('加载中...')
  })

  test('完成状态', () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'finished',
        finishedText: '没有更多了'
      }
    })
    expect(wrapper.find('.wd-divider').exists()).toBeTruthy()
    expect(wrapper.text()).toContain('没有更多了')
  })

  test('错误状态', () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'error',
        errorText: '加载失败'
      }
    })
    // 检查文本内容而不是特定的类
    expect(wrapper.text()).toContain('加载失败')
  })

  test('自定义样式', () => {
    const customClass = 'custom-loadmore'
    const customStyle = 'color: red;'
    const wrapper = mount(WdLoadmore, {
      props: {
        customClass,
        customStyle
      }
    })
    expect(wrapper.classes()).toContain(customClass)
    expect(wrapper.attributes('style')).toBe(customStyle)
  })

  test('重新加载事件', async () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'error'
      }
    })
    await wrapper.trigger('click')

    // 使用类型安全的方式访问 emitted
    const emitted = wrapper.emitted() as Record<string, any[]>
    expect(emitted['reload']).toHaveLength(1)
    expect(emitted['load']).toBeUndefined()
  })

  test('state="more" 默认可点击模式：展示“加载更多”，点击只触发一次 load，不触发 reload', async () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'more'
      }
    })
    expect(wrapper.classes()).toContain('wd-loadmore--clickable')
    expect(wrapper.find('.wd-loadmore__text').text()).toBe('加载更多')
    expect(wrapper.find('.wd-loadmore__text').classes()).toContain('wd-loadmore__text--action')

    await wrapper.trigger('click')
    expect(wrapper.emitted('load')).toHaveLength(1)
    expect(wrapper.emitted('reload')).toBeUndefined()
  })

  test('state="more" 且 more-mode="hint"：展示“上拉加载更多”，点击不触发 load 或 reload', async () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'more',
        moreMode: 'hint'
      }
    })
    expect(wrapper.classes()).not.toContain('wd-loadmore--clickable')
    expect(wrapper.find('.wd-loadmore__text').text()).toBe('上拉加载更多')
    expect(wrapper.find('.wd-loadmore__text').classes()).not.toContain('wd-loadmore__text--action')

    await wrapper.trigger('click')
    expect(wrapper.emitted('load')).toBeUndefined()
    expect(wrapper.emitted('reload')).toBeUndefined()
  })

  test.runIf(isH5)('H5 端 state="more" 默认可点击模式管理无障碍焦点属性，支持 Enter 与 Space 键盘激活且切到 hint 后移除', async () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'more'
      }
    })
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('tabindex')).toBe('0')

    // H5 根节点聚焦键盘激活（Enter 与 Space）各触发一次 load，长按 repeat 不重复触发
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('load')).toHaveLength(1)

    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('load')).toHaveLength(2)

    await wrapper.trigger('keydown', { key: 'Enter', repeat: true })
    expect(wrapper.emitted('load')).toHaveLength(2)

    // 切换为 hint 模式后移除组件自身添加的属性且不再响应键盘事件
    await wrapper.setProps({ moreMode: 'hint' })
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    await wrapper.trigger('keydown', { key: 'Enter' })
    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('load')).toHaveLength(2)
  })

  test.runIf(isH5)('H5 端直接以 loading 挂载时保留调用方传入的 role 与 tabindex', () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'loading'
      },
      attrs: {
        role: 'status',
        tabindex: '-1'
      }
    })
    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.attributes('tabindex')).toBe('-1')
  })

  test.runIf(isH5)('H5 端从 more/action 切回 loading 时恢复调用方的 role 与 tabindex，且键盘不再触发 load', async () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'more'
      },
      attrs: {
        role: 'status',
        tabindex: '-1'
      }
    })
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('tabindex')).toBe('0')

    await wrapper.setProps({ state: 'loading' })
    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.attributes('tabindex')).toBe('-1')

    await wrapper.trigger('keydown', { key: 'Enter' })
    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('load')).toBeUndefined()
  })

  test.runIf(isH5)('H5 端 action 期间动态更新、退出时同步修改或撤销 role 与 tabindex 均跟随调用方最新值', async () => {
    const state = ref<LoadMoreState>('more')
    const role = ref<string | undefined>('status')
    const tabindex = ref<string | undefined>('-1')
    const Parent = defineComponent({
      components: { WdLoadmore },
      setup() {
        return { state, role, tabindex }
      },
      template: '<wd-loadmore :state="state" :role="role" :tabindex="tabindex" />'
    })
    const wrapper = mount(Parent)
    const loadmore = wrapper.findComponent(WdLoadmore)
    expect(loadmore.attributes('role')).toBe('button')
    expect(loadmore.attributes('tabindex')).toBe('0')

    // 1. 保持 more/action 期间更新透传属性，按钮角色与焦点入口不被覆盖
    role.value = 'region'
    tabindex.value = '-2'
    await nextTick()
    expect(loadmore.attributes('role')).toBe('button')
    expect(loadmore.attributes('tabindex')).toBe('0')

    // 随后退出 action，恢复为期间更新后的最新属性而非初始快照
    state.value = 'loading'
    await nextTick()
    expect(loadmore.attributes('role')).toBe('region')
    expect(loadmore.attributes('tabindex')).toBe('-2')

    // 2. 再次进入 action 后，在退出同次更新中同步修改属性
    state.value = 'more'
    await nextTick()
    expect(loadmore.attributes('role')).toBe('button')
    state.value = 'loading'
    role.value = 'alert'
    tabindex.value = '-1'
    await nextTick()
    expect(loadmore.attributes('role')).toBe('alert')
    expect(loadmore.attributes('tabindex')).toBe('-1')

    // 3. 再次进入 action 后，在退出同次更新中撤销属性
    state.value = 'more'
    await nextTick()
    expect(loadmore.attributes('role')).toBe('button')
    state.value = 'finished'
    role.value = undefined
    tabindex.value = undefined
    await nextTick()
    expect(loadmore.attributes('role')).toBeUndefined()
    expect(loadmore.attributes('tabindex')).toBeUndefined()
  })

  test('两种 more 模式均支持 more-text 改文案，且不根据文案猜测交互行为', async () => {
    // 即使 action 模式文案改成“上拉加载更多”，依然保持可点击触发 load
    const actionWrapper = mount(WdLoadmore, {
      props: {
        state: 'more',
        moreText: '上拉加载更多'
      }
    })
    expect(actionWrapper.find('.wd-loadmore__text').text()).toBe('上拉加载更多')
    await actionWrapper.trigger('click')
    expect(actionWrapper.emitted('load')).toHaveLength(1)

    // 即使 hint 模式文案改成“点击加载更多”，依然不响应点击、不触发 load
    const hintWrapper = mount(WdLoadmore, {
      props: {
        state: 'more',
        moreMode: 'hint',
        moreText: '点击加载更多'
      }
    })
    expect(hintWrapper.find('.wd-loadmore__text').text()).toBe('点击加载更多')
    await hintWrapper.trigger('click')
    expect(hintWrapper.emitted('load')).toBeUndefined()
  })

  test('#more 插槽自定义内容渲染且继承当前模式交互策略', async () => {
    const actionSlotWrapper = mount(WdLoadmore, {
      props: { state: 'more' },
      slots: { more: '<span class="custom-more">点我加载下一页</span>' }
    })
    expect(actionSlotWrapper.find('.custom-more').text()).toBe('点我加载下一页')
    await actionSlotWrapper.trigger('click')
    expect(actionSlotWrapper.emitted('load')).toHaveLength(1)

    const hintSlotWrapper = mount(WdLoadmore, {
      props: { state: 'more', moreMode: 'hint' },
      slots: { more: '<span class="custom-hint">继续上滑浏览</span>' }
    })
    expect(hintSlotWrapper.find('.custom-hint').text()).toBe('继续上滑浏览')
    await hintSlotWrapper.trigger('click')
    expect(hintSlotWrapper.emitted('load')).toBeUndefined()
  })

  test('未传 state、loading、finished 点击均不触发 load 或 reload', async () => {
    for (const state of [undefined, 'loading', 'finished'] as const) {
      const wrapper = mount(WdLoadmore, { props: { state } })
      await wrapper.trigger('click')
      expect(wrapper.emitted('load')).toBeUndefined()
      expect(wrapper.emitted('reload')).toBeUndefined()
    }
  })

  test('自定义loading属性', () => {
    const wrapper = mount(WdLoadmore, {
      props: {
        state: 'loading',
        loadingProps: {
          color: 'red',
          size: '20px'
        }
      }
    })
    const loading = wrapper.find('.wd-loadmore__loading')
    expect(loading.exists()).toBeTruthy()
    // 不检查具体的样式，因为样式可能会被转换
  })
})
