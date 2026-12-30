import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { initPreContext, preJs } from '@dcloudio/uni-cli-shared'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { useGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'
import { useWebThemeScope } from '../uni_modules/wot-ui-x/composables/use-web-theme-scope'
import { webBaseTokenNames } from '../uni_modules/wot-ui-x/styles/generated/theme-web-base.generated'
import { resolveWebButtonTheme, scopeTokenNames } from '../uni_modules/wot-ui-x/styles/generated/theme-web-button.generated'
import { defineTheme } from '../uni_modules/wot-ui-x/styles/theme-config'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { readPublishedCss } from './theme-pilot/published-css'

describe.runIf(['h5', 'mp-weixin', 'mp-alipay'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'))('scoped web theme', () => {
  it('retains exact scoped keys and shares immutable snapshots, while full API remains complete', async () => {
    const state = reactive({ themeVars: { blue6: '#123456', blue5: '#123456' }, theme: 'light' as 'light' | 'dark', button: { round: false } })
    const scopes: ReturnType<typeof useWebThemeScope<(typeof webBaseTokenNames)[number] | (typeof scopeTokenNames)[number]>>[] = []
    const fulls: ReturnType<typeof useGlobalConfig>[] = []
    const Probe = defineComponent({
      setup() {
        scopes.push(useWebThemeScope(resolveWebButtonTheme))
        fulls.push(useGlobalConfig())
        return () => h('view')
      }
    })
    const Root = defineComponent({ setup: () => () => h(WdConfigProvider, state, () => [h(Probe), h(Probe)]) })
    const wrapper = mount(Root)
    const expectedKeys = [...new Set([...webBaseTokenNames, ...scopeTokenNames])].sort()
    try {
      expect(scopes).toHaveLength(2)
      const initial = scopes[0].tokens.value
      expect(scopes[1].tokens.value).toBe(initial)
      expect(Object.keys(initial).sort()).toEqual(expectedKeys)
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
      expect(Object.keys(fulls[0].tokens.value).length).toBeGreaterThan(expectedKeys.length)
    } finally {
      wrapper.unmount()
    }
  })

  it('空字符串 themeVars 覆盖不清空其他 CSS 变量且与 JS tokens 一致', () => {
    const wrapper = mount(WdConfigProvider, { props: { theme: 'light', themeVars: { primary6: '' } } })
    try {
      const el = wrapper.element as HTMLElement
      expect(el.style.length).toBeGreaterThan(1300)
      expect(readPublishedCss(el.style, '--wot-card-bg')).toBe(resolveTheme('light')['card-bg'])
      expect(readPublishedCss(el.style, '--wot-button-primary-bg')).toBe('')
    } finally {
      wrapper.unmount()
    }
  })

  it('保持 undefined 继承、null 报错、未知键忽略及嵌套覆盖优先级', async () => {
    const outerThemeConfig = defineTheme({ light: { colors: { brand: '#223344' } } })
    const innerVars = reactive<{ primary6?: string; buttonPrimaryBg?: string; unknownKey?: string | null }>({
      primary6: undefined,
      buttonPrimaryBg: '#445566',
      unknownKey: null
    })
    const innerCustomStyle = reactive({ value: '--wot-button-primary-bg:#778899;' })
    const Host = defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { theme: 'light', themeVars: { blue6: '#112233' }, themeConfig: outerThemeConfig }, () =>
          h(WdConfigProvider, { themeVars: innerVars as Record<string, string>, customStyle: innerCustomStyle.value })
        )
    })
    const wrapper = mount(Host)
    try {
      const inner = wrapper.findAllComponents(WdConfigProvider)[1].element as HTMLElement
      expect(readPublishedCss(inner.style, '--wot-button-primary-bg')).toBe('#778899')
      expect(inner.style.getPropertyValue('--wot-unknown-key')).toBe('')
      innerCustomStyle.value = ''
      innerVars.buttonPrimaryBg = undefined
      await nextTick()
      expect(readPublishedCss(inner.style, '--wot-button-primary-bg')).toBe('#223344')
    } finally {
      wrapper.unmount()
    }
    expect(() => mount(WdConfigProvider, { props: { theme: 'light', themeVars: { primary6: null as unknown as string } } })).toThrow(
      /themeVars\.primary6 需要具体值/
    )
  })
})

function collectSourceFiles(dir: string): string[] {
  const entries = readdirSync(dir, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) files.push(...collectSourceFiles(full))
    else if (/\.(ts|vue|uvue)$/.test(entry.name)) files.push(full)
  }
  return files
}

describe('component theme resolver leakage guard', () => {
  it('blocks non-type full resolver imports in components on mp-weixin and h5', () => {
    const componentsRoot = resolve(__dirname, '../uni_modules/wot-ui-x/components')
    const files = collectSourceFiles(componentsRoot)
    const allowedExceptions = new Set(['wd-rich-text/wd-rich-text.vue', 'wd-config-provider/types.ts'])
    const harnessPlatform = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') as 'h5' | 'mp-weixin' | 'mp-alipay' | 'app'
    const forbiddenImportClause =
      /\bimport\s+(?!type\s)(\{[^}]*\}|[\w$]+(?:\s*,\s*\{[^}]*\})?)\s+from\s+['"](?:\.\.\/)+?(?:composables\/use-global-config|styles\/theme-role|styles\/theme|styles\/generated\/theme-resolver\.generated)['"]/g
    const violations: string[] = []
    try {
      for (const platform of ['mp-weixin', 'h5'] as const) {
        initPreContext(platform, {}, undefined, true)
        for (const file of files) {
          const rel = relative(componentsRoot, file).replace(/\\/g, '/')
          if (allowedExceptions.has(rel)) continue
          const raw = readFileSync(file, 'utf8')
          const processed = preJs(raw, file)
          for (const match of processed.matchAll(forbiddenImportClause)) {
            const spec = match[1].trim()
            if (spec.startsWith('{') && spec.endsWith('}')) {
              const items = spec
                .slice(1, -1)
                .split(',')
                .map((part: string) => part.trim())
                .filter(Boolean)
              if (items.length > 0 && items.every((item: string) => item.startsWith('type '))) continue
            }
            violations.push(`${platform}:${rel}: ${match[0]}`)
          }
        }
      }
    } finally {
      initPreContext(harnessPlatform, {}, undefined, true)
    }
    expect(violations).toEqual([])
  })
})
