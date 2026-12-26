import { mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive, type App } from 'vue'
import { describe, expect, it } from 'vitest'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import { provideAppGlobalConfig, useGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'

// 同时观察公开全量主题和 Loading 消费的具体颜色，不依赖 jsdom 解析 CSS 变量。
const Consumer = defineComponent({
  setup() {
    const { tokens } = useGlobalConfig()
    return () => h('view', [h('text', tokens.value['loading-color-main']), h(WdLoading, { type: 'circular' })])
  }
})

function expectColor(wrapper: VueWrapper, id: string, expected: string) {
  const row = wrapper.get('#' + id)
  const style = document.createElement('div').style
  style.borderColor = expected
  expect.soft(row.get('text').text()).toBe(expected)
  expect.soft((row.get('.wd-loading__native').element as HTMLElement).style.borderColor).toBe(style.borderColor)
}

describe('主题消费者的生命周期', () => {
  it.each(['first', 'last'])('卸载 %s 后保留的实例仍跟随嵌套主题、逐级覆盖及撤销', async (removed) => {
    const state = reactive({
      ids: ['first', 'last'],
      theme: 'light' as 'light' | 'dark',
      vars: {} as { primary6?: string; loadingColorMain?: string }
    })
    const Host = defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { theme: state.theme, themeVars: { blue6: '#112233', blue5: '#445566' } }, () =>
          h(WdConfigProvider, { themeVars: state.vars }, () => state.ids.map((id) => h(Consumer, { key: id, id })))
        )
    })
    const wrapper = mount(Host)
    try {
      const id = removed === 'first' ? 'last' : 'first'
      const survivor = wrapper.get('#' + id).element
      expectColor(wrapper, id, '#112233')
      state.theme = 'dark'
      await nextTick()
      expectColor(wrapper, id, '#445566')
      state.ids = [id]
      await nextTick()
      expect(wrapper.find('#' + removed).exists()).toBe(false)
      expect(wrapper.get('#' + id).element).toBe(survivor)
      state.theme = 'light'
      await nextTick()
      expectColor(wrapper, id, '#112233')
      state.vars.primary6 = '#778899'
      await nextTick()
      expectColor(wrapper, id, '#778899')
      state.vars.loadingColorMain = '#abcdef'
      await nextTick()
      expectColor(wrapper, id, '#abcdef')
      state.vars = {}
      await nextTick()
      expectColor(wrapper, id, '#112233')
    } finally {
      wrapper.unmount()
    }
  })

  it('清空再挂载能读取最新值，销毁和重建内层 Provider 不影响外层', async () => {
    const state = reactive({ inner: true, show: true, color: '#112233' })
    const Host = defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { themeVars: { primary6: state.color } }, () => [
          h(Consumer, { id: 'outer' }),
          state.inner ? h(WdConfigProvider, {}, () => (state.show ? h(Consumer, { id: 'inner' }) : null)) : null
        ])
    })
    const wrapper = mount(Host)
    try {
      expectColor(wrapper, 'inner', '#112233')
      state.show = false
      await nextTick()
      expect(wrapper.find('#inner').exists()).toBe(false)
      state.color = '#223344'
      state.show = true
      await nextTick()
      expectColor(wrapper, 'inner', '#223344')
      state.inner = false
      await nextTick()
      expect(wrapper.find('#inner').exists()).toBe(false)
      state.color = '#334455'
      await nextTick()
      expectColor(wrapper, 'outer', '#334455')
      state.inner = true
      await nextTick()
      expectColor(wrapper, 'inner', '#334455')
    } finally {
      wrapper.unmount()
    }
  })

  it('应用级配置在首个消费者卸载后继续更新', async () => {
    const state = reactive({ first: true, color: '#112233' })
    const install = (app: App) => {
      provideAppGlobalConfig(app, () => ({ themeVars: { primary6: state.color } }))
    }
    const Host = defineComponent({
      setup: () => () => h('view', [state.first ? h(Consumer, { key: 'a' }) : null, h(Consumer, { key: 'b', id: 'remaining' })])
    })
    const wrapper = mount(Host, { global: { plugins: [install] } })
    try {
      expectColor(wrapper, 'remaining', '#112233')
      state.first = false
      await nextTick()
      state.color = '#778899'
      await nextTick()
      expectColor(wrapper, 'remaining', '#778899')
    } finally {
      wrapper.unmount()
    }
  })
})
