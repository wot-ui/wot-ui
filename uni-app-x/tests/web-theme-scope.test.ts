import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { useGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'
import { useWebThemeScope } from '../uni_modules/wot-ui-x/composables/use-web-theme-scope'
import { resolveWebButtonTheme, scopeTokenNames } from '../uni_modules/wot-ui-x/styles/generated/theme-web-button.generated'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'

describe.runIf(['h5', 'mp-weixin', 'mp-alipay'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'))('scoped web theme', () => {
  it('retains exact scoped keys and shares immutable snapshots, while full API remains complete', async () => {
    const state = reactive({ themeVars: { blue6: '#123456', blue5: '#123456' }, theme: 'light' as 'light' | 'dark', button: { round: false } })
    const scopes: ReturnType<typeof useWebThemeScope<(typeof scopeTokenNames)[number]>>[] = []
    const fulls: ReturnType<typeof useGlobalConfig>[] = []
    const Probe = defineComponent({ setup() {
      scopes.push(useWebThemeScope(resolveWebButtonTheme))
      fulls.push(useGlobalConfig())
      return () => h('view')
    } })
    const Root = defineComponent({setup: () => () => h(WdConfigProvider, state, () => [h(Probe), h(Probe)])})
    const wrapper = mount(Root)
    try {
      expect(scopes).toHaveLength(2)
      const initial = scopes[0].tokens.value
      expect(scopes[1].tokens.value).toBe(initial)
      expect(Object.keys(initial).sort()).toEqual([...scopeTokenNames])
      expect(Object.isFrozen(initial)).toBe(true)
      expect(initial['button-primary-bg']).toBe('#123456')
      expect(fulls[0].tokens.value).toEqual(resolveTheme('light', state.themeVars))
      state.button.round = true
      await nextTick()
      expect(scopes[0].tokens.value).toBe(initial)
      state.themeVars.blue6 = '#abcdef'
      state.themeVars.blue5 = '#abcdef'
      state.theme = 'dark'
      await nextTick()
      const dark = scopes[0].tokens.value
      expect(dark['button-primary-bg']).toBe('#abcdef')
      expect(scopes[1].tokens.value).toBe(dark)
      expect(fulls[0].tokens.value).toEqual(resolveTheme('dark', state.themeVars))
      expect(Object.keys(fulls[0].tokens.value).length).toBeGreaterThan(scopeTokenNames.length)
    } finally {
      wrapper.unmount()
    }
  })
})
