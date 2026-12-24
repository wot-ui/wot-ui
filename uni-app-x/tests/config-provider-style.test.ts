import { readPublishedCss } from './theme-pilot/published-css'
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { componentThemeCssNames } from '../uni_modules/wot-ui-x/styles/generated/theme-resolver.generated'

describe('ConfigProvider 容器样式', () => {
  it('边界声明放在 Provider，外部与内部业务 CSS 各保留自身位置', async () => {
    const vars = reactive({ primary6: '#123456' })
    const local = reactive({ style: '--wot-button-primary-bg:#fedcba;' })
    const Root = defineComponent({
      setup: () => () =>
        h('view', { class: 'outside', style: '--wot-button-primary-bg:#aabbcc;' }, [
          h(WdConfigProvider, { themeVars: vars }, () => h('view', { class: 'inside', style: local.style }))
        ])
    })
    const wrapper = mount(Root)
    try {
      const provider = wrapper.findComponent(WdConfigProvider).element as HTMLElement
      const inside = wrapper.get('.inside').element as HTMLElement
      expect(readPublishedCss((wrapper.element as HTMLElement).style, '--wot-button-primary-bg')).toBe('#aabbcc')
      expect(readPublishedCss(provider.style, '--wot-button-primary-bg')).toBe('#123456')
      expect(inside.style.getPropertyValue('--wot-button-primary-bg')).toBe('#fedcba')
      vars.primary6 = '#654321'
      await nextTick()
      expect(readPublishedCss(provider.style, '--wot-button-primary-bg')).toBe('#654321')
      expect(inside.style.getPropertyValue('--wot-button-primary-bg')).toBe('#fedcba')
      local.style = ''
      await nextTick()
      expect(inside.style.getPropertyValue('--wot-button-primary-bg')).toBe('')
      expect(readPublishedCss(provider.style, '--wot-button-primary-bg')).toBe('#654321')
    } finally {
      wrapper.unmount()
    }
  })
  it('默认配置更新不改变样式，主题深改与深浅切换仍更新所有依赖声明', async () => {
    const themeVars = reactive({ blue6: '#123456' })
    const wrapper = mount(WdConfigProvider, { props: { themeVars, theme: 'light' } })
    try {
      const style = (wrapper.element as HTMLElement).style
      expect(readPublishedCss(style, '--wot-button-primary-bg')).toBe('#123456')
      expect(
        Array.from({ length: style.length }, (_, index) => style.item(index))
          .filter((name) => name.startsWith('--wot-') && !name.startsWith('--wot-x-internal-'))
          .sort()
      ).toEqual(Object.values(componentThemeCssNames).sort())
      expect(style.getPropertyValue('--wot-primary-6')).toBe('')
      expect(style.getPropertyValue('--wot-blue-6')).toBe('')
      const before = wrapper.attributes('style')
      await wrapper.setProps({ button: { round: true }, tag: { size: 'large' } })
      expect(wrapper.attributes('style')).toBe(before)
      themeVars.blue6 = '#abcdef'
      await nextTick()
      expect(readPublishedCss(style, '--wot-button-primary-bg')).toBe('#abcdef')
      expect(style.getPropertyValue('--wot-primary-6')).toBe('')
      await wrapper.setProps({ theme: 'dark' })
      expect(readPublishedCss(style, '--wot-button-info-color')).toBe(resolveTheme('dark')['button-info-color'])
      expect(style.getPropertyValue('--wot-text-main')).toBe('')
    } finally {
      wrapper.unmount()
    }
  })

  it('自定义声明保持覆盖顺序与引号内分号，删除后不残留', async () => {
    const wrapper = mount(WdConfigProvider, { props: { themeVars: { blue6: '#123456' } } })
    try {
      const style = (wrapper.element as HTMLElement).style
      await wrapper.setProps({ customStyle: '--wot-button-primary-bg:#abcdef;--probe:"left;right";background-color:red;' })
      expect(readPublishedCss(style, '--wot-button-primary-bg')).toBe('#abcdef')
      expect(style.getPropertyValue('--probe')).toBe('"left;right"')
      expect(style.backgroundColor).toBe('red')
      await wrapper.setProps({ customStyle: '' })
      expect(readPublishedCss(style, '--wot-button-primary-bg')).toBe('#123456')
      expect(style.getPropertyValue('--probe')).toBe('')
      expect(style.backgroundColor).toBe('')
    } finally {
      wrapper.unmount()
    }
  })

  it('嵌套继承父级深改，局部覆盖只影响自身', async () => {
    const parentVars = reactive({ blue6: '#123456' })
    const childVars = reactive<{ blue6?: string }>({})
    const Root = defineComponent({
      setup: () => () => h(WdConfigProvider, { themeVars: parentVars }, () => h(WdConfigProvider, { themeVars: childVars }))
    })
    const wrapper = mount(Root)
    try {
      const providers = wrapper.findAllComponents(WdConfigProvider)
      const color = (index: number) => readPublishedCss((providers[index].element as HTMLElement).style, '--wot-button-primary-bg')
      expect([color(0), color(1)]).toEqual(['#123456', '#123456'])
      parentVars.blue6 = '#abcdef'
      await nextTick()
      expect([color(0), color(1)]).toEqual(['#abcdef', '#abcdef'])
      childVars.blue6 = '#fedcba'
      await nextTick()
      expect([color(0), color(1)]).toEqual(['#abcdef', '#fedcba'])
    } finally {
      wrapper.unmount()
    }
  })
})
