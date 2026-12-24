import { readPublishedCss } from './theme-pilot/published-css'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { defineTheme, validateThemeConfig, type ThemeConfig } from '../uni_modules/wot-ui-x/styles/theme-config'

describe('语义化主题配置', () => {
  it('展开分组、公共 base 与明暗模式到扁平 themeVars', () => {
    const theme = defineTheme({
      base: {
        shapes: { main: '10px' },
        components: { button: { primaryBg: '#111111' } }
      },
      light: {
        colors: { brand: '#222222' },
        typography: { body: '16px' },
        spacing: { loose: '18px' }
      },
      dark: { colors: { brand: '#333333' } }
    })

    expect(theme.light.primary6).toBe('#222222')
    expect(theme.dark.primary6).toBe('#333333')
    expect(theme.light.buttonPrimaryBg).toBe('#111111')
    expect(theme.dark.buttonPrimaryBg).toBe('#111111')
    expect(theme.light.radiusMain).toBe('10px')
    expect(theme.light.typographyBodySizeMain).toBe('16px')
    expect(theme.light.paddingLoose).toBe('18px')
  })

  it('同 Provider 扁平 themeVars 覆盖 themeConfig 展开结果', () => {
    const themeConfig = defineTheme({
      light: { colors: { brand: '#111111' } },
      dark: { colors: { brand: '#222222' } }
    })
    const wrapper = mount(WdConfigProvider, {
      props: { theme: 'light', themeConfig, themeVars: { primary6: '#abcdef' } }
    })
    try {
      expect(readPublishedCss((wrapper.element as HTMLElement).style, '--wot-button-primary-bg')).toBe('#abcdef')
    } finally {
      wrapper.unmount()
    }
  })

  it('只修改 themeConfig 也会重新发布最终组件变量', async () => {
    const wrapper = mount(WdConfigProvider, {
      props: {
        theme: 'light',
        themeConfig: defineTheme({
          light: { colors: { brand: '#111111' } },
          dark: { colors: { brand: '#222222' } }
        })
      }
    })
    try {
      const style = (wrapper.element as HTMLElement).style
      expect(readPublishedCss(style, '--wot-button-primary-bg')).toBe('#111111')
      await wrapper.setProps({
        themeConfig: defineTheme({
          light: { colors: { brand: '#333333' } },
          dark: { colors: { brand: '#444444' } }
        })
      })
      expect(readPublishedCss(style, '--wot-button-primary-bg')).toBe('#333333')
      await wrapper.setProps({ theme: 'dark' })
      expect(readPublishedCss(style, '--wot-button-primary-bg')).toBe('#444444')
      await wrapper.setProps({
        themeConfig: defineTheme({
          light: { colors: { brand: '#555555' } },
          dark: { colors: { brand: '#666666' } }
        })
      })
      expect(readPublishedCss(style, '--wot-button-primary-bg')).toBe('#666666')
    } finally {
      wrapper.unmount()
    }
  })

  it('嵌套 Provider 继承 themeConfig 并用子级模式值覆盖', async () => {
    const parent = defineTheme({
      light: { colors: { brand: '#111111' } },
      dark: { colors: { brand: '#222222' } }
    })
    const child = defineTheme({
      light: { components: { card: { titleColor: '#333333' } } },
      dark: { components: { card: { titleColor: '#444444' } } }
    })
    const Root = defineComponent({
      setup: () => () => h(WdConfigProvider, { theme: 'light', themeConfig: parent }, () => h(WdConfigProvider, { themeConfig: child }))
    })
    const wrapper = mount(Root)
    try {
      const providers = wrapper.findAllComponents(WdConfigProvider)
      const color = (index: number, name: string) => readPublishedCss((providers[index].element as HTMLElement).style, name)
      expect(color(0, '--wot-button-primary-bg')).toBe('#111111')
      expect(color(1, '--wot-button-primary-bg')).toBe('#111111')
      expect(color(1, '--wot-card-title-color')).toBe('#333333')
    } finally {
      wrapper.unmount()
    }
  })

  it('公开 API 只使用现有 Token，不创建 CSS 变量或第四层主题键', () => {
    const theme = defineTheme({
      light: {
        colors: { brand: '#111111' },
        components: { card: { bg: '#222222' } }
      },
      dark: {
        colors: { brand: '#222222' }
      }
    })
    expect(Object.keys(theme.light).sort()).toEqual(['cardBg', 'primary6'])
    expect(Object.keys(theme.dark).sort()).toEqual(['primary6'])
    expect(Object.values(theme.light).every((value) => !value.includes('var('))).toBe(true)
    expect(Object.values(theme.dark).every((value) => !value.includes('var('))).toBe(true)
  })

  it('Provider 内局部 CSS 变量仍覆盖 themeConfig，撤销后恢复主题值', async () => {
    const local = reactive({ style: '--wot-button-primary-bg:#fedcba;' })
    const themeConfig = defineTheme({
      light: { colors: { brand: '#111111' } },
      dark: { colors: { brand: '#222222' } }
    })
    const Root = defineComponent({
      setup: () => () => h(WdConfigProvider, { theme: 'light', themeConfig }, () => h('view', { class: 'inside', style: local.style }))
    })
    const wrapper = mount(Root)
    try {
      const provider = wrapper.findComponent(WdConfigProvider).element as HTMLElement
      const inside = wrapper.get('.inside').element as HTMLElement
      expect(readPublishedCss(provider.style, '--wot-button-primary-bg')).toBe('#111111')
      expect(inside.style.getPropertyValue('--wot-button-primary-bg')).toBe('#fedcba')
      local.style = ''
      await nextTick()
      expect(inside.style.getPropertyValue('--wot-button-primary-bg')).toBe('')
      expect(readPublishedCss(provider.style, '--wot-button-primary-bg')).toBe('#111111')
    } finally {
      wrapper.unmount()
    }
  })

  it('未知分组、路径、目标、重复映射和变量引用在展开阶段失败', () => {
    expect(() => defineTheme({ light: { unknown: {} } } as never)).toThrow('未知分组')
    expect(() => defineTheme({ light: { colors: { unknown: '#111111' } } })).toThrow('未知主题键')
    expect(() => defineTheme({ light: { components: { unknown: { bg: '#111111' } } } })).toThrow('未知主题键')
    expect(() => defineTheme({ light: { colors: { brand: '#111111', primary6: '#222222' } } })).toThrow('重复映射')
    expect(() => defineTheme({ light: { components: { button: { '--wot-x': '#111111' } } } })).toThrow('未知主题键')
    expect(() => defineTheme({ light: { colors: { brand: 'var(--brand)' } } })).toThrow('不支持 var()')
    expect(() => defineTheme({ light: { colors: { brand: '$blue-6' } } })).toThrow('不支持 var()')
  })

  it('Provider 已展开配置拒绝未知键和变量值', () => {
    expect(() => validateThemeConfig({ light: { unknown: '#111111' } as never, dark: {} })).toThrow('未知主题键')
    expect(() => validateThemeConfig({ light: { primary6: 'var(--brand)' }, dark: {} } as ThemeConfig)).toThrow('不支持 var()')
    expect(() => validateThemeConfig({ light: {}, dark: { primary6: '$blue-6' } } as ThemeConfig)).toThrow('不支持 var()')
  })

  it('Provider 直接传入未知顶层 themeConfig 段时失败', () => {
    expect(() =>
      mount(WdConfigProvider, {
        props: {
          themeConfig: { light: {}, dark: {}, unknown: {} } as never
        }
      })
    ).toThrow('未知配置段')
  })
})
