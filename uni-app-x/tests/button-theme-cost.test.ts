import { mount } from '@vue/test-utils'
import { computed, defineComponent, h, nextTick, ref, type ComputedRef } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import { provideGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'
import * as styleBridge from '../uni_modules/wot-ui-x/styles/use-resolved-style'

const enabled = vi.hoisted(() => new Set<string>())
vi.mock('../uni_modules/wot-ui-x/styles/generated/theme-style.generated', () => ({ themeStyleEnabled: enabled }))

describe('Button 读取桥的生命周期（逻辑契约，不代表原生耗时）', () => {
  it('无指示器时不维护版本，重新启用图标仍读取最新主题且拒绝旧回调', async () => {
    enabled.add('button.indicator|button-main-color|color|.wd-button__appearance--main-color')
    const expressions: ComputedRef<string>[] = []
    const original = styleBridge.useResolvedStyleProperty
    const spy = vi.spyOn(styleBridge, 'useResolvedStyleProperty').mockImplementation((property, expression, fallback, cssEnabled) => {
      expressions.push(expression)
      return original(property, expression, fallback, cssEnabled)
    })
    const color = ref('#123456')
    const icon = ref('')
    const Resolver = defineComponent({ props: ['revision'], emits: ['resolved'], setup: () => () => h('view') })
    const Host = defineComponent({
      setup() {
        provideGlobalConfig(() => ({ themeVars: { buttonMainColor: color.value } }))
        const props = computed(() => ({ icon: icon.value, text: '保存' }))
        return () => h(WdButton, props.value)
      }
    })
    const wrapper = mount(Host, { global: { stubs: { WotStyleResolver: Resolver } } })
    try {
      expect(expressions).toHaveLength(3)
      expect(expressions.map((expression) => expression.value)).toEqual(['', '', ''])
      icon.value = 'add'
      await nextTick()
      const previousRevision = expressions[0].value
      expect(previousRevision).toContain('#123456')
      const probe = wrapper.getComponent(Resolver)
      probe.vm.$emit('resolved', { color: '#234567' }, previousRevision)
      await nextTick()
      expect(wrapper.getComponent(WdIcon).props('color')).toBe('#234567')
      icon.value = ''
      color.value = '#abcdef'
      await nextTick()
      expect(expressions.map((expression) => expression.value)).toEqual(['', '', ''])
      icon.value = 'add'
      await nextTick()
      expect(expressions[0].value).toContain('#abcdef')
      const current = wrapper.getComponent(Resolver)
      current.vm.$emit('resolved', { color: '#badbad' }, previousRevision)
      await nextTick()
      expect(wrapper.getComponent(WdIcon).props('color')).toBe('#abcdef')
      current.vm.$emit('resolved', { color: '#345678' }, current.props('revision'))
      await nextTick()
      expect(wrapper.getComponent(WdIcon).props('color')).toBe('#345678')
    } finally {
      wrapper.unmount()
      spy.mockRestore()
      enabled.clear()
    }
  })
})
