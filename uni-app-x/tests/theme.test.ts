import { describe, expect, it, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive, watch } from 'vue'
import { provideGlobalConfig, useGlobalConfig, type GlobalConfigInput } from '../uni_modules/wot-ui-x/composables/use-global-config'
import { componentBoxSides, resolveTheme, themeToStyle } from '../uni_modules/wot-ui-x/styles/theme'
import { mergeConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'
import * as themeModule from '../uni_modules/wot-ui-x/styles/theme'
import type { ConfigProviderContext } from '../uni_modules/wot-ui-x/composables/use-global-config'

describe('主题盒模型简写', () => {
  it('空白值保留空字符串，四向值与 CSS 变量按原有方式处理', () => {
    expect(componentBoxSides('  ', 'padding')).toEqual({
      'padding-top': '',
      'padding-bottom': '',
      'padding-left': '',
      'padding-right': ''
    })
    expect(componentBoxSides('1px 2px 3px', 'margin')).toEqual({
      'margin-top': '1px',
      'margin-bottom': '3px',
      'margin-left': '2px',
      'margin-right': '2px'
    })
    expect(componentBoxSides('var(--box, 1px 2px)', 'margin')).toEqual({ margin: 'var(--box, 1px 2px)' })
  })
})

describe('主题依赖解析', () => {
  it('无覆盖的两种主题跨 Provider 共享，重复配置及组件默认项不重算', async () => {
    const input = reactive<GlobalConfigInput>({ theme: 'light', themeVars: {}, button: { round: false } })
    const contexts: ConfigProviderContext[] = []
    const resolver = vi.spyOn(themeModule, 'resolveTheme')
    const Host = defineComponent({
      setup() {
        const context = provideGlobalConfig(() => input)
        contexts.push(context)
        return () => h('span', context.tokens.value['primary-6'])
      }
    })
    const first = mount(Host)
    const second = mount(Host)
    try {
      const light = contexts[0].tokens.value
      expect(contexts[1].tokens.value).toBe(light)
      expect(Object.isFrozen(light)).toBe(true)
      expect(resolver).toHaveBeenCalledTimes(1)
      input.theme = 'dark'
      await nextTick()
      expect(contexts[1].tokens.value).toBe(contexts[0].tokens.value)
      expect(contexts[0].tokens.value).not.toBe(light)
      expect(resolver).toHaveBeenCalledTimes(2)
      input.theme = 'light'
      await nextTick()
      expect(contexts[0].tokens.value).toBe(light)
      expect(resolver).toHaveBeenCalledTimes(2)
      input.themeVars = { blue6: '#123456' }
      await nextTick()
      expect(resolver).toHaveBeenCalledTimes(4)
      const explicit = contexts[0].tokens.value
      const declarations = contexts[0].componentDeclarations.value
      const style = contexts[0].themeStyle.value
      expect(Object.isFrozen(explicit)).toBe(true)
      input.button!.round = true
      input.tag = { size: 'large' }
      input.themeVars = { blue6: '#123456' }
      await nextTick()
      expect(contexts[0].tokens.value).toBe(explicit)
      expect(contexts[0].componentDeclarations.value).toBe(declarations)
      expect(contexts[0].themeStyle.value).toBe(style)
      expect(Object.isFrozen(declarations)).toBe(true)
      expect(Object.isFrozen(declarations[0])).toBe(true)
      expect(resolver).toHaveBeenCalledTimes(4)
      input.themeVars.blue6 = '#abcdef'
      await nextTick()
      expect(first.text()).toBe('#abcdef')
      expect(second.text()).toBe('#abcdef')
      expect(resolver).toHaveBeenCalledTimes(6)
      input.themeVars = {}
      await nextTick()
      expect(contexts[0].tokens.value).toBe(light)
      expect(contexts[1].tokens.value).toBe(light)
      expect(resolver).toHaveBeenCalledTimes(6)
      expect(() => {
        light['primary-6'] = '#broken'
      }).toThrow()
    } finally {
      first.unmount()
      second.unmount()
      resolver.mockRestore()
    }
  })
  it('默认组件配置不重复发布主题，嵌套 themeVars 深改仍传递', async () => {
    const input = reactive<GlobalConfigInput>({ theme: 'light', themeVars: { blue6: '#123456' }, button: { round: false } })
    const values: string[] = []
    const Child = defineComponent({
      setup() {
        const { tokens, config } = useGlobalConfig()
        watch(tokens, (value) => values.push(value['primary-6']), { immediate: true })
        return () => h('div', `${tokens.value['primary-6']}:${config.value.button.round}`)
      }
    })
    const Nested = defineComponent({
      setup() {
        provideGlobalConfig(() => ({}))
        return () => h(Child)
      }
    })
    const Root = defineComponent({
      setup() {
        provideGlobalConfig(() => input)
        return () => h(Nested)
      }
    })
    const wrapper = mount(Root)
    try {
      expect(values).toEqual(['#123456'])
      input.button!.round = true
      await nextTick()
      expect(wrapper.text()).toBe('#123456:true')
      expect(values).toEqual(['#123456'])
      input.themeVars!.blue6 = '#abcdef'
      await nextTick()
      expect(values).toEqual(['#123456', '#abcdef'])
      input.themeVars = { blue6: '#abcdef' }
      await nextTick()
      expect(values).toHaveLength(2)
    } finally {
      wrapper.unmount()
    }
  })
  it('基础色覆盖应传递到语义色和按钮，组件覆盖优先', () => {
    const theme = resolveTheme('light', { blue6: '#123456' })
    expect(theme['primary-6']).toBe('#123456')
    expect(theme['button-primary-bg']).toBe('#123456')
    expect(resolveTheme('light', { blue6: '#123456', buttonPrimaryBg: '#abcdef' })['button-primary-bg']).toBe('#abcdef')
  })
  it('尺寸覆盖会重新计算组件圆角和复合 padding', () => {
    const theme = resolveTheme('light', { n4: '9px', paddingExtraLoose: '30px' })
    expect(theme['button-radius-main']).toBe('9px')
    expect(theme['button-padding-medium']).toBe('0px 30px')
  })
  it('切换深色会重新映射依赖，不残留浅色解析结果', () => {
    const light = resolveTheme('light')
    const dark = resolveTheme('dark')
    expect(dark['primary-6']).toBe(dark['blue-5'])
    expect(dark['text-main']).not.toBe(light['text-main'])
    expect(dark['button-primary-bg']).toBe(dark['primary-6'])
  })
  it('所有原生变量值均不包含 Sass 或 CSS 变量引用', () => {
    for (const mode of ['light', 'dark'] as const) {
      const theme = resolveTheme(mode)
      for (const value of Object.values(theme)) expect(value).not.toMatch(/\$|var\(/)
      expect(themeToStyle(theme)).toContain('--wot-button-primary-bg:')
    }
    expect(() => resolveTheme('light', { primary6: 'var(--brand)' })).toThrow('需要具体值')
  })
  it('嵌套配置忽略 undefined，但保留显式 false', () => {
    const parent = {
      theme: 'dark' as const,
      themeConfig: { light: {}, dark: {} },
      themeVars: { blue6: '#123456' },
      button: { round: true, size: 'large' as const },
      tag: {}
    }
    const child = mergeConfig(parent, { button: { round: false, size: undefined }, themeVars: { blue6: undefined } })
    expect(child).toEqual({ ...parent, button: { round: false, size: 'large' }, tag: {} })
  })
  it('父显式组件值继续优先，撤销后子语义重算且兄弟隔离', async () => {
    const parent = reactive<GlobalConfigInput>({ theme: 'light', themeVars: { blue6: '#123456', buttonPrimaryBg: '#345678' } })
    const child = reactive<GlobalConfigInput>({ themeVars: { primary6: '#abcdef' } })
    const Child = defineComponent({
      setup() {
        const { tokens } = provideGlobalConfig(() => child)
        return () => h('span', { id: 'child' }, tokens.value['button-primary-bg'] + '/' + tokens.value['badge-primary-bg'])
      }
    })
    const Sibling = defineComponent({
      setup() {
        const { tokens } = useGlobalConfig()
        return () => h('span', { id: 'sibling' }, tokens.value['button-primary-bg'] + '/' + tokens.value['badge-primary-bg'])
      }
    })
    const Root = defineComponent({
      setup() {
        provideGlobalConfig(() => parent)
        return () => h('div', [h(Child), h(Sibling)])
      }
    })
    const wrapper = mount(Root)
    try {
      expect(wrapper.get('#child').text()).toBe('#345678/#abcdef')
      expect(wrapper.get('#sibling').text()).toBe('#345678/#123456')
      delete parent.themeVars!.buttonPrimaryBg
      await nextTick()
      expect(wrapper.get('#child').text()).toBe('#abcdef/#abcdef')
      expect(wrapper.get('#sibling').text()).toBe('#123456/#123456')
      child.themeVars!.primary6 = undefined
      await nextTick()
      expect(wrapper.get('#child').text()).toBe('#123456/#123456')
      parent.themeVars!.blue5 = '#654321'
      parent.theme = 'dark'
      await nextTick()
      expect(wrapper.get('#child').text()).toBe('#654321/#654321')
      expect(wrapper.get('#sibling').text()).toBe('#654321/#654321')
    } finally {
      wrapper.unmount()
    }
  })
  it('未知运行期键继续忽略，已知键非法值包括继承属性仍明确失败', () => {
    const unknown = { ignored: 'var(--ignored)', primary6: '#123456' }
    expect(resolveTheme('light', unknown)['button-primary-bg']).toBe('#123456')
    expect(resolveTheme('light', { buttonPrimaryBg: '' })['button-primary-bg']).toBe('')
    expect(() => resolveTheme('light', Object.create({ primary6: 'var(--brand)' }))).toThrow('themeVars.primary6')
    expect(() => resolveTheme('light', { primary6: '$blue-6' })).toThrow('themeVars.primary6')
  })
})
