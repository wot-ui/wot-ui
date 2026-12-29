import { expectBoxSides } from './theme-pilot/platform'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import ConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import Navbar from '../uni_modules/wot-ui-x/components/wd-navbar/wd-navbar.vue'
import Capsule from '../uni_modules/wot-ui-x/components/wd-navbar-capsule/wd-navbar-capsule.vue'
import Tabbar from '../uni_modules/wot-ui-x/components/wd-tabbar/wd-tabbar.vue'
import Item from '../uni_modules/wot-ui-x/components/wd-tabbar-item/wd-tabbar-item.vue'
import Search from '../uni_modules/wot-ui-x/components/wd-search/wd-search.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { tokenDefinitions } from '../uni_modules/wot-ui-x/styles/generated/tokens.generated'

vi.mock('@dcloudio/uni-app', () => ({ onShow: () => {}, onHide: () => {}, onResize: () => {} }))
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
const flush = async () => {
  for (let i = 0; i < 8; i++) await nextTick()
}
const style = (wrapper: ReturnType<typeof mount>, selector: string) => (wrapper.find(selector).element as HTMLElement).style

describe('第十一轮集成回归（Vue 契约，非原生验收）', () => {
  it('从旧 SCSS 独立枚举 62 个组件键，包括多行阴影和递归依赖', () => {
    const keys: string[] = []
    for (const name of ['navbar', 'navbar-capsule', 'tabbar', 'tabbar-item', 'search']) {
      const source = readFileSync(path.resolve(__dirname, '../../uni-app/src/uni_modules/wot-ui/components/wd-' + name + '/index.scss'), 'utf8')
      keys.push(...Array.from(source.matchAll(/\$([\w-]+):\s*var\(/g), (match) => match[1]))
    }
    expect(keys).toHaveLength(62)
    const theme = resolveTheme('dark', { opac3_08: '#12345678' })
    for (const key of keys) {
      expect(tokenDefinitions).toHaveProperty(key)
      expect(theme[key as keyof typeof theme]).not.toMatch(/\$|var\(/)
    }
    expect(theme['tabbar-round-shadow']).toContain('#12345678')
    expect(theme['tabbar-round-shadow'].split(',')).toHaveLength(3)
  })

  it('五组件实际消费局部主题，层级显式 prop 优先并响应主题撤销', async () => {
    const overrides = ref({
      navbarHeight: '60px',
      navbarLeftPadding: '3px 19px',
      navbarZIndex: '29',
      navbarCapsuleWidth: '110px',
      tabbarHeight: '72px',
      tabbarZIndex: '31',
      tabbarItemColorActive: '#ff0000',
      searchPadding: '0px',
      searchFieldPadding: '2px 17px'
    })
    const wrapper = mount(ConfigProvider, {
      props: { themeVars: overrides.value },
      slots: {
        default: () => [
          h(Navbar, { fixed: true }),
          h(Capsule),
          h(Tabbar, { modelValue: 'a', shape: 'round' }, { default: () => h(Item, { name: 'a', title: 'A' }) }),
          h(Search, { placeholderLeft: true })
        ]
      }
    })
    await flush()
    expect(style(wrapper, '.wd-navbar').height).toBe('60px')
    expectBoxSides(style(wrapper, '.wd-navbar__left'), 'padding', ['3px', '19px', '3px', '19px'])
    expect(style(wrapper, '.wd-navbar').zIndex).toBe('29')
    expect(style(wrapper, '.wd-navbar-capsule').width).toBe('110px')
    expect(style(wrapper, '.wd-tabbar').height).toBe('72px')
    expect(style(wrapper, '.wd-tabbar').zIndex).toBe('31')
    expect(style(wrapper, '.wd-tabbar-item__body-title').color).toBe('rgb(255, 0, 0)')
    expectBoxSides(style(wrapper, '.wd-search'), 'padding', ['0px', '0px', '0px', '0px'])
    expectBoxSides(style(wrapper, '.wd-search__field'), 'padding', ['2px', '17px', '2px', '17px'])
    await wrapper.setProps({ themeVars: {} })
    expect(style(wrapper, '.wd-navbar').height).toBe('44px')
    expect(style(wrapper, '.wd-tabbar').height).toBe('50px')
    const explicit = mount(ConfigProvider, {
      props: { themeVars: { navbarZIndex: '29', tabbarZIndex: '31' } },
      slots: { default: () => [h(Navbar, { fixed: true, zIndex: 10 }), h(Tabbar, { zIndex: 0 })] }
    })
    expect(style(explicit, '.wd-navbar').zIndex).toBe('10')
    expect(style(explicit, '.wd-tabbar').zIndex).toBe('0')
  })

  it.each(['model', 'name'])('异步拦截期间 %s 改变后恢复，也取消旧请求', async (kind) => {
    let accept!: (result: boolean) => void
    const name = ref('b')
    const wrapper = mount(Tabbar, {
      props: {
        modelValue: 'a',
        beforeChange: () =>
          new Promise<boolean>((resolve) => {
            accept = resolve
          })
      },
      slots: { default: () => [h(Item, { name: 'a', title: 'A' }), h(Item, { name: name.value, title: 'B' })] }
    })
    await flush()
    await wrapper.findAll('.wd-tabbar-item')[1].trigger('click')
    if (kind === 'model') {
      await wrapper.setProps({ modelValue: 'other' })
      await wrapper.setProps({ modelValue: 'a' })
    } else {
      name.value = 'other'
      await flush()
      name.value = 'b'
      await flush()
    }
    accept(true)
    await flush()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('Search blur 延迟期间重新聚焦，不隐藏新输入或发出过期 blur', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Search, { props: { placeholderLeft: true } })
    await wrapper.find('input').trigger('blur')
    await vi.advanceTimersByTimeAsync(50)
    await wrapper.find('input').trigger('focus')
    await vi.advanceTimersByTimeAsync(150)
    expect(wrapper.emitted('blur')).toBeUndefined()
    expect(wrapper.emitted('focus')).toHaveLength(1)
  })
})
