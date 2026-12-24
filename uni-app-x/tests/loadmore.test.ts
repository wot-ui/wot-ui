import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdLoadmore from '../uni_modules/wot-ui-x/components/wd-loadmore/wd-loadmore.vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import WdDivider from '../uni_modules/wot-ui-x/components/wd-divider/wd-divider.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import type { LoadMoreState } from '../uni_modules/wot-ui-x/components/wd-loadmore/types'
import type { LoadingProps } from '../uni_modules/wot-ui-x/components/wd-loading/types'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

enableAutoUnmount(afterEach)

const lightTokens = resolveTheme('light')
const darkTokens = resolveTheme('dark')

/** jsdom 会把内联样式解析进 CSSOM，这里按属性读取以避开格式归一化。 */
function css(element: Element, property: string): string {
  return (element as HTMLElement).style.getPropertyValue(property)
}

/** 将期望值交给 CSSOM 归一化，使十六进制颜色与 rgb()/rgba() 可直接比较。 */
function normalize(property: string, value: string): string {
  const probe = document.createElement('div')
  probe.style.setProperty(property, value)
  return probe.style.getPropertyValue(property)
}

describe('Loadmore 契约（jsdom 仅验证逻辑与结构，不代表 Vapor/原生渲染结果）', () => {
  it('无 state 或非法 state 时不渲染任何状态内容，也不自动进入 loading', () => {
    const empty = mount(WdLoadmore)
    expect(empty.classes()).toContain('wd-loadmore')
    expect(empty.element.children).toHaveLength(0)
    expect(empty.text()).toBe('')
    expect(empty.findComponent(WdLoading).exists()).toBe(false)

    const invalid = mount(WdLoadmore, { props: { state: 'unknown' as never } })
    expect(invalid.element.children).toHaveLength(0)
    expect(invalid.findComponent(WdLoading).exists()).toBe(false)
  })

  it('loading 状态渲染 Loading 与默认文案，根节点与文本消费语义令牌', () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'loading' } })
    expect(wrapper.findComponent(WdLoading).exists()).toBe(true)
    expect(wrapper.get('.wd-loadmore__text').text()).toBe('正在努力加载中...')
    expect(wrapper.findComponent(WdDivider).exists()).toBe(false)
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)

    expect(css(wrapper.element, 'min-height')).toBe('48px')
    expect(css(wrapper.element, 'padding')).toBe('10px 12px')
    expect(css(wrapper.element, 'color')).toBe(normalize('color', lightTokens['text-secondary']))
    const text = wrapper.get('.wd-loadmore__text').element
    expect(css(text, 'font-size')).toBe('14px')
    expect(css(text, 'line-height')).toBe('20px')
    expect(css(text, 'color')).toBe(normalize('color', lightTokens['text-secondary']))
    // 旧版加载图标与文字间距来自 loadmore-loading-spacing，原生端由局部 wrapper 承担。
    expect(css(wrapper.get('.wd-loadmore__loading-wrap').element, 'margin-right')).toBe('8px')
  })

  it('error 状态渲染失败文案与刷新图标，图标显式接收 size/color', () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'error' } })
    expect(wrapper.get('.wd-loadmore__text').text()).toBe('加载失败')
    expect(wrapper.get('.wd-loadmore__refresh-text').text()).toBe('点击重试')
    const icon = wrapper.findComponent(WdIcon)
    expect(icon.props('name')).toBe('refresh')
    expect(icon.props('size')).toBe(lightTokens['typography-body-size-extra-large'])
    expect(icon.props('color')).toBe(lightTokens['primary-6'])
    expect(css(wrapper.get('.wd-loadmore__refresh-text').element, 'margin')).toBe('0px 6px')
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.findComponent(WdDivider).exists()).toBe(false)
  })

  it('finished 状态沿用 Divider，根全宽、margin 归零并使用具体文案颜色', () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'finished' } })
    const divider = wrapper.findComponent(WdDivider)
    expect(divider.exists()).toBe(true)
    expect(divider.props('customClass')).toBe('wd-loadmore__divider')
    expect(divider.props('customStyle')).toBe('width:100%;margin:0;')
    expect(divider.props('color')).toBe(lightTokens['text-secondary'])
    expect(wrapper.get('.wd-loadmore__text').text()).toBe('已加载完毕')
    expect(css(divider.element, 'width')).toBe('100%')
    expect(css(divider.element, 'margin')).toBe('0px')
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
  })

  it('三种状态可切换，且每次只保留当前状态的默认内容', async () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'loading' } })
    await wrapper.setProps({ state: 'error' })
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.findComponent(WdIcon).exists()).toBe(true)
    expect(wrapper.get('.wd-loadmore__text').text()).toBe('加载失败')

    await wrapper.setProps({ state: 'finished' })
    expect(wrapper.findComponent(WdIcon).exists()).toBe(false)
    expect(wrapper.findComponent(WdDivider).exists()).toBe(true)
    expect(wrapper.get('.wd-loadmore__text').text()).toBe('已加载完毕')

    await wrapper.setProps({ state: undefined })
    expect(wrapper.element.children).toHaveLength(0)
  })

  it('文本空字符串仍回退默认中文，非空字符串覆盖默认文案', async () => {
    const loading = mount(WdLoadmore, { props: { state: 'loading', loadingText: '' } })
    expect(loading.get('.wd-loadmore__text').text()).toBe('正在努力加载中...')
    await loading.setProps({ loadingText: '正在加载' })
    expect(loading.get('.wd-loadmore__text').text()).toBe('正在加载')

    const error = mount(WdLoadmore, { props: { state: 'error', errorText: '' } })
    expect(error.get('.wd-loadmore__text').text()).toBe('加载失败')
    await error.setProps({ errorText: '请求失败' })
    expect(error.get('.wd-loadmore__text').text()).toBe('请求失败')

    const finished = mount(WdLoadmore, { props: { state: 'finished', finishedText: '' } })
    expect(finished.get('.wd-loadmore__text').text()).toBe('已加载完毕')
    await finished.setProps({ finishedText: '没有更多了' })
    expect(finished.get('.wd-loadmore__text').text()).toBe('没有更多了')
  })

  it('三个具名插槽只替换对应状态的整个默认区域，不影响其他状态', () => {
    const slots = {
      loading: () => h('text', { class: 'slot-loading' }, '自定义加载'),
      error: () => h('text', { class: 'slot-error' }, '自定义失败'),
      finished: () => h('text', { class: 'slot-finished' }, '自定义完成')
    }

    const loading = mount(WdLoadmore, { props: { state: 'loading' }, slots })
    expect(loading.get('.slot-loading').text()).toBe('自定义加载')
    expect(loading.find('.slot-error').exists()).toBe(false)
    expect(loading.find('.slot-finished').exists()).toBe(false)
    expect(loading.findComponent(WdLoading).exists()).toBe(false)
    expect(loading.find('.wd-loadmore__text').exists()).toBe(false)
    expect(loading.element.children).toHaveLength(1)

    const error = mount(WdLoadmore, { props: { state: 'error' }, slots })
    expect(error.get('.slot-error').text()).toBe('自定义失败')
    expect(error.find('.slot-loading').exists()).toBe(false)
    expect(error.find('.slot-finished').exists()).toBe(false)
    expect(error.findComponent(WdIcon).exists()).toBe(false)
    expect(error.element.children).toHaveLength(1)

    const finished = mount(WdLoadmore, { props: { state: 'finished' }, slots })
    expect(finished.get('.slot-finished').text()).toBe('自定义完成')
    expect(finished.find('.slot-loading').exists()).toBe(false)
    expect(finished.find('.slot-error').exists()).toBe(false)
    expect(finished.findComponent(WdDivider).exists()).toBe(false)
    expect(finished.element.children).toHaveLength(1)
  })

  it('没有默认插槽能力：显式传入 default 插槽不会替换状态内容', () => {
    const wrapper = mount(WdLoadmore, {
      props: { state: 'loading' },
      slots: { default: () => h('text', { class: 'slot-default' }, '默认插槽') }
    })
    expect(wrapper.find('.slot-default').exists()).toBe(false)
    expect(wrapper.findComponent(WdLoading).exists()).toBe(true)
    expect(wrapper.get('.wd-loadmore__text').text()).toBe('正在努力加载中...')
  })

  it('error 点击根节点只发一次无载荷 reload，不发 load，不内部切换状态且可重复触发', async () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'error' } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('reload')).toHaveLength(1)
    expect(wrapper.emitted('reload')?.[0]).toEqual([])
    expect(wrapper.emitted('load')).toBeUndefined()
    // 父级未回写时仍显示错误态，第二次点击继续 emit。
    expect(wrapper.findComponent(WdLoading).exists()).toBe(false)
    expect(wrapper.get('.wd-loadmore__text').text()).toBe('加载失败')
    await wrapper.trigger('click')
    expect(wrapper.emitted('reload')).toHaveLength(2)
    expect(wrapper.emitted('reload')?.[1]).toEqual([])
    expect(wrapper.emitted('load')).toBeUndefined()
  })

  it('state="more" 默认可点击模式显示“加载更多”，主色高亮且点击只触发一次无载荷 load', async () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'more' } })
    expect(wrapper.classes()).toContain('wd-loadmore--clickable')
    const text = wrapper.get('.wd-loadmore__text')
    expect(text.text()).toBe('加载更多')
    expect(text.classes()).toContain('wd-loadmore__text--action')
    expect(css(text.element, 'color')).toBe(normalize('color', lightTokens['primary-6']))
    expect(css(text.element, 'font-size')).toBe('14px')
    expect(css(text.element, 'line-height')).toBe('20px')

    await wrapper.trigger('click')
    expect(wrapper.emitted('load')).toHaveLength(1)
    expect(wrapper.emitted('load')?.[0]).toEqual([])
    expect(wrapper.emitted('reload')).toBeUndefined()
  })

  it('state="more" 且 more-mode="hint" 显示“上拉加载更多”，次要文本色且点击不触发 load', async () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'more', moreMode: 'hint' } })
    expect(wrapper.classes()).not.toContain('wd-loadmore--clickable')
    const text = wrapper.get('.wd-loadmore__text')
    expect(text.text()).toBe('上拉加载更多')
    expect(text.classes()).not.toContain('wd-loadmore__text--action')
    expect(css(text.element, 'color')).toBe(normalize('color', lightTokens['text-secondary']))

    await wrapper.trigger('click')
    expect(wrapper.emitted('load')).toBeUndefined()
    expect(wrapper.emitted('reload')).toBeUndefined()
  })

  it('两种 more 模式均可用 more-text 改文案（空字符串回退默认），且不根据文案猜交互', async () => {
    const action = mount(WdLoadmore, { props: { state: 'more', moreText: '' } })
    expect(action.get('.wd-loadmore__text').text()).toBe('加载更多')
    await action.setProps({ moreText: '上拉加载更多' })
    expect(action.get('.wd-loadmore__text').text()).toBe('上拉加载更多')
    await action.trigger('click')
    expect(action.emitted('load')).toHaveLength(1)

    const hint = mount(WdLoadmore, { props: { state: 'more', moreMode: 'hint', moreText: '' } })
    expect(hint.get('.wd-loadmore__text').text()).toBe('上拉加载更多')
    await hint.setProps({ moreText: '点击加载更多' })
    expect(hint.get('.wd-loadmore__text').text()).toBe('点击加载更多')
    await hint.trigger('click')
    expect(hint.emitted('load')).toBeUndefined()
  })

  it('#more 具名插槽替换待加载更多区域，并沿用对应模式的点击策略', async () => {
    const slots = {
      more: () => h('text', { class: 'slot-more' }, '自定义加载更多')
    }
    const action = mount(WdLoadmore, { props: { state: 'more' }, slots })
    expect(action.get('.slot-more').text()).toBe('自定义加载更多')
    expect(action.find('.wd-loadmore__text').exists()).toBe(false)
    await action.get('.slot-more').trigger('click')
    expect(action.emitted('load')).toHaveLength(1)

    const hint = mount(WdLoadmore, { props: { state: 'more', moreMode: 'hint' }, slots })
    expect(hint.get('.slot-more').text()).toBe('自定义加载更多')
    await hint.get('.slot-more').trigger('click')
    expect(hint.emitted('load')).toBeUndefined()
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')('Web 端 state="more" 支持 Enter 与 Space 键盘激活且只触发一次 load', async () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'more' } })
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('tabindex')).toBe('0')

    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('load')).toHaveLength(1)

    await wrapper.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('load')).toHaveLength(2)

    await wrapper.trigger('keydown', { key: 'Enter', repeat: true })
    expect(wrapper.emitted('load')).toHaveLength(2)

    // 切换为 hint 模式后移除键盘聚焦属性且不再响应键盘事件
    await wrapper.setProps({ moreMode: 'hint' })
    expect(wrapper.attributes('role')).toBeUndefined()
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('load')).toHaveLength(2)
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')('Web 端直接以 loading 挂载时保留调用方传入的 role 与 tabindex', () => {
    const wrapper = mount(WdLoadmore, {
      props: { state: 'loading' },
      attrs: { role: 'status', tabindex: '-1' }
    })
    expect(wrapper.attributes('role')).toBe('status')
    expect(wrapper.attributes('tabindex')).toBe('-1')
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')(
    'Web 端从 more/action 切回 loading 时恢复调用方的 role 与 tabindex，且键盘不再触发 load',
    async () => {
      const wrapper = mount(WdLoadmore, {
        props: { state: 'more' },
        attrs: { role: 'status', tabindex: '-1' }
      })
      expect(wrapper.attributes('role')).toBe('button')
      expect(wrapper.attributes('tabindex')).toBe('0')

      await wrapper.setProps({ state: 'loading' })
      expect(wrapper.attributes('role')).toBe('status')
      expect(wrapper.attributes('tabindex')).toBe('-1')

      await wrapper.trigger('keydown', { key: 'Enter' })
      await wrapper.trigger('keydown', { key: ' ' })
      expect(wrapper.emitted('load')).toBeUndefined()
    }
  )

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'h5')(
    'Web 端 action 期间动态更新、退出时同步修改或撤销 role 与 tabindex 均跟随调用方最新值',
    async () => {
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
    }
  )

  it('点击刷新图标向根冒泡一次，不产生双发', async () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'error' } })
    await wrapper.findComponent(WdIcon).trigger('click')
    expect(wrapper.emitted('reload')).toHaveLength(1)
    expect(wrapper.emitted('reload')?.[0]).toEqual([])
  })

  it('loading、finished 与无 state 时点击均不触发 reload', async () => {
    for (const state of ['loading', 'finished', undefined] as const) {
      const wrapper = mount(WdLoadmore, { props: { state } })
      await wrapper.trigger('click')
      expect(wrapper.emitted('reload')).toBeUndefined()
    }
  })

  it('父级回写 loading 后停止重试，不再重复 emit', async () => {
    const Parent = defineComponent({
      components: { WdLoadmore },
      setup() {
        const state = ref<LoadMoreState>('error')
        const count = ref(0)
        function onReload() {
          count.value += 1
          state.value = 'loading'
        }
        return { state, count, onReload }
      },
      template: '<wd-loadmore :state="state" @reload="onReload" />'
    })
    const wrapper = mount(Parent)
    const loadmore = wrapper.findComponent(WdLoadmore)
    await loadmore.trigger('click')
    expect(wrapper.vm.count).toBe(1)
    expect(loadmore.props('state')).toBe('loading')
    expect(loadmore.findComponent(WdLoading).exists()).toBe(true)
    await loadmore.trigger('click')
    expect(wrapper.vm.count).toBe(1)
  })

  it('loadingProps 复制后合并：不修改调用者对象、过滤 undefined、保留 0 与空字符串', () => {
    const caller: Partial<LoadingProps> = {
      type: 'dots',
      color: '',
      size: 0,
      text: '',
      customSpinnerClass: 'spinner-extra',
      customClass: 'caller-loading',
      customStyle: '',
      direction: 'horizontal'
    }
    const snapshot = { ...caller }
    const wrapper = mount(WdLoadmore, { props: { state: 'loading', loadingProps: caller } })
    const loading = wrapper.findComponent(WdLoading)

    expect(caller).toEqual(snapshot)
    expect(loading.props('type')).toBe('dots')
    expect(loading.props('color')).toBe('')
    expect(loading.props('size')).toBe(0)
    expect(loading.props('text')).toBe('')
    expect(loading.props('direction')).toBe('horizontal')
    expect(loading.props('customSpinnerClass')).toBe('spinner-extra')
    expect(loading.props('customStyle')).toBe('')
    expect(loading.props('customClass')).toBe('wd-loadmore__loading caller-loading')
    expect(css(loading.get('.wd-loading__spinner').element, 'width')).toBe('0px')
    expect(wrapper.find('.wd-loadmore__loading').exists()).toBe(true)
  })

  it('未定义的 loadingProps 字段被过滤，默认 type 与默认 28px 尺寸生效', () => {
    const caller: Partial<LoadingProps> = { type: undefined, color: undefined, customClass: 'caller-loading', size: undefined }
    const snapshot = { ...caller }
    const wrapper = mount(WdLoadmore, { props: { state: 'loading', loadingProps: caller } })
    const loading = wrapper.findComponent(WdLoading)

    expect(caller).toEqual(snapshot)
    expect(loading.props('type')).toBe('circular')
    expect(loading.props('color')).toBeUndefined()
    expect(loading.props('size')).toBe('28px')
    expect(loading.props('customClass')).toBe('wd-loadmore__loading caller-loading')
    expect(css(loading.get('.wd-loading__spinner').element, 'width')).toBe('28px')
  })

  it('调用者显式的 loading 尺寸优先于默认 28px', () => {
    const wrapper = mount(WdLoadmore, { props: { state: 'loading', loadingProps: { size: '20px' } } })
    const loading = wrapper.findComponent(WdLoading)
    expect(loading.props('size')).toBe('20px')
    expect(css(loading.get('.wd-loading__spinner').element, 'width')).toBe('20px')
  })

  it('customClass 与 customStyle 绑定到根节点，customStyle 保持最终覆盖优先级', () => {
    const wrapper = mount(WdLoadmore, {
      props: { customClass: 'outer-loadmore', customStyle: 'margin-left:8px;color:red;' }
    })
    expect(wrapper.classes()).toContain('wd-loadmore')
    expect(wrapper.classes()).toContain('outer-loadmore')
    expect(css(wrapper.element, 'margin-left')).toBe('8px')
    expect(css(wrapper.element, 'color')).toBe('red')
    expect(css(wrapper.element, 'min-height')).toBe('48px')
    expect(css(wrapper.element, 'padding')).toBe('10px 12px')
  })

  it('深色 Provider 重新解析语义色：文本与刷新图标切换到暗色令牌', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'dark' },
      slots: { default: () => h(WdLoadmore, { state: 'error' }) }
    })
    const loadmore = wrapper.findComponent(WdLoadmore)
    expect(css(loadmore.element, 'color')).toBe(normalize('color', darkTokens['text-secondary']))
    expect(css(loadmore.get('.wd-loadmore__text').element, 'color')).toBe(normalize('color', darkTokens['text-secondary']))
    expect(loadmore.findComponent(WdIcon).props('color')).toBe(darkTokens['primary-6'])
  })

  it('嵌套 Provider 的子级覆盖优先，父级解析值继续向下传递', () => {
    const wrapper = mount(WdConfigProvider, {
      props: { themeVars: { textSecondary: '#111111', blue6: '#222222' } },
      slots: {
        default: () => h(WdConfigProvider, { themeVars: { textSecondary: '#333333' } }, () => h(WdLoadmore, { state: 'error' }))
      }
    })
    const loadmore = wrapper.findComponent(WdLoadmore)
    expect(css(loadmore.get('.wd-loadmore__text').element, 'color')).toBe(normalize('color', '#333333'))
    expect(loadmore.findComponent(WdIcon).props('color')).toBe('#222222')
  })
})
