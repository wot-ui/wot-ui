import { readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { initPreContext, preJs } from '@dcloudio/uni-cli-shared'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdRootPortal from '../uni_modules/wot-ui-x/components/wd-root-portal/wd-root-portal.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdRichText from '../uni_modules/wot-ui-x/components/wd-rich-text/wd-rich-text.vue'
import { useGlobalConfig } from '../uni_modules/wot-ui-x/composables/use-global-config'
import { useWebThemeScope } from '../uni_modules/wot-ui-x/composables/use-web-theme-scope'
import { webBaseTokenNames } from '../uni_modules/wot-ui-x/styles/generated/theme-web-base.generated'
import { resolveWebButtonTheme, scopeTokenNames } from '../uni_modules/wot-ui-x/styles/generated/theme-web-button.generated'
import { defineTheme } from '../uni_modules/wot-ui-x/styles/theme-config'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { readPublishedCss } from './theme-pilot/published-css'

vi.mock('@dcloudio/uni-app', () => ({ onHide: () => {} }))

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

  it('空串 initial 覆盖在对象路径、字符串路径、嵌套反转与 RootPortal 边界均保留兄弟变量', async () => {
    const state = reactive<{ outerPrimary?: string; innerPrimary?: string; innerCustom: string }>({
      outerPrimary: '',
      innerPrimary: '#334455',
      innerCustom: '--wot-probe:1;'
    })
    const Host = defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { theme: 'light', themeVars: { primary6: state.outerPrimary } }, () => [
          h(WdRootPortal, { rootPortal: false }, () => h('view', { class: 'outer-portal' })),
          h(WdConfigProvider, { themeVars: { primary6: state.innerPrimary }, customStyle: state.innerCustom }, () =>
            h(WdRootPortal, { rootPortal: false }, () => h('view', { class: 'inner-portal' }))
          )
        ])
    })
    const wrapper = mount(Host)
    try {
      const providers = wrapper.findAllComponents(WdConfigProvider)
      const portals = wrapper.findAllComponents(WdRootPortal)
      const outerEl = providers[0].element as HTMLElement
      const innerEl = providers[1].element as HTMLElement
      const outerPortalEl = portals[0].element as HTMLElement
      const innerPortalEl = portals[1].element as HTMLElement
      const cardBg = resolveTheme('light')['card-bg']

      // 外层对象路径空串 + RootPortal 字符串路径空串
      expect(outerEl.style.length).toBeGreaterThan(1300)
      expect(readPublishedCss(outerEl.style, '--wot-card-bg')).toBe(cardBg)
      expect(readPublishedCss(outerEl.style, '--wot-button-primary-bg')).toBe('')
      expect(outerPortalEl.style.length).toBeGreaterThan(1300)
      expect(readPublishedCss(outerPortalEl.style, '--wot-card-bg')).toBe(cardBg)
      expect(readPublishedCss(outerPortalEl.style, '--wot-button-primary-bg')).toBe('')

      // 内层字符串路径恢复具体值
      expect(readPublishedCss(innerEl.style, '--wot-button-primary-bg')).toBe('#334455')
      expect(readPublishedCss(innerPortalEl.style, '--wot-button-primary-bg')).toBe('#334455')

      // 反转：外层具体值，内层字符串路径空串覆盖
      state.outerPrimary = '#112233'
      state.innerPrimary = ''
      await nextTick()
      expect(readPublishedCss(outerEl.style, '--wot-button-primary-bg')).toBe('#112233')
      expect(innerEl.style.length).toBeGreaterThan(1300)
      expect(readPublishedCss(innerEl.style, '--wot-card-bg')).toBe(cardBg)
      expect(readPublishedCss(innerEl.style, '--wot-button-primary-bg')).toBe('')
      expect(readPublishedCss(innerPortalEl.style, '--wot-button-primary-bg')).toBe('')

      // 内层切回对象路径（清空 customStyle）仍保持空串且保留兄弟变量
      state.innerCustom = ''
      await nextTick()
      expect(innerEl.style.length).toBeGreaterThan(1300)
      expect(readPublishedCss(innerEl.style, '--wot-card-bg')).toBe(cardBg)
      expect(readPublishedCss(innerEl.style, '--wot-button-primary-bg')).toBe('')
    } finally {
      wrapper.unmount()
    }
  })

  it('嵌套 Provider + 深浅切换 + Button 作用域与经典全量 resolveTheme 一致', async () => {
    const state = reactive<{
      theme: 'light' | 'dark'
      outerBrand: string
      innerPrimary?: string
      innerCustom: string
    }>({
      theme: 'light',
      outerBrand: '#123456',
      innerPrimary: undefined,
      innerCustom: ''
    })
    let outerFull!: ReturnType<typeof useGlobalConfig>
    let innerFull!: ReturnType<typeof useGlobalConfig>
    let innerButtonScope!: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebButtonTheme>>>
    const OuterProbe = defineComponent({
      setup() {
        outerFull = useGlobalConfig()
        return () => h('view')
      }
    })
    const InnerProbe = defineComponent({
      setup() {
        innerFull = useGlobalConfig()
        innerButtonScope = useWebThemeScope(resolveWebButtonTheme)
        return () => h(WdButton, { text: 'OK' })
      }
    })
    const Host = defineComponent({
      setup: () => () =>
        h(
          WdConfigProvider,
          {
            theme: state.theme,
            themeConfig: defineTheme({ light: { colors: { brand: state.outerBrand } }, dark: { colors: { brand: '#556677' } } }),
            themeVars: { blue6: state.outerBrand },
            button: { round: true },
            tag: { size: 'large' }
          },
          () => [
            h(OuterProbe),
            h(WdConfigProvider, { themeVars: { primary6: state.innerPrimary }, customStyle: state.innerCustom }, () => h(InnerProbe))
          ]
        )
    })
    const wrapper = mount(Host)
    try {
      const innerEl = wrapper.findAllComponents(WdConfigProvider)[1].element as HTMLElement
      expect(innerButtonScope.config.value.button.round).toBe(true)
      expect(innerButtonScope.config.value.tag.size).toBe('large')
      expect(innerButtonScope.tokens.value['button-primary-bg']).toBe('#123456')
      expect(innerFull.tokens.value).toEqual(resolveTheme('light', { primary6: '#123456', blue6: '#123456' }))
      expect(readPublishedCss(innerEl.style, '--wot-button-primary-bg')).toBe('#123456')

      state.innerPrimary = '#224466'
      state.innerCustom = '--wot-button-primary-bg:#8899aa;'
      await nextTick()
      expect(readPublishedCss(innerEl.style, '--wot-button-primary-bg')).toBe('#8899aa')
      expect(innerButtonScope.tokens.value['button-primary-bg']).toBe('#224466')
      expect(outerFull.tokens.value['button-primary-bg']).toBe('#123456')

      state.innerCustom = ''
      state.innerPrimary = undefined
      state.theme = 'dark'
      await nextTick()
      expect(readPublishedCss(innerEl.style, '--wot-button-primary-bg')).toBe('#556677')
      expect(innerButtonScope.tokens.value['button-info-color']).toBe(resolveTheme('dark')['button-info-color'])
      expect(innerFull.tokens.value).toEqual(resolveTheme('dark', { primary6: '#556677', blue6: '#123456' }))
    } finally {
      wrapper.unmount()
    }
  })
})

describe('wd-rich-text 任意 var(--wot-*) 映射回归', () => {
  it('在嵌套 Provider 与深浅切换下保持任意 base/semantic/component 变量解析', async () => {
    const state = reactive<{ theme: 'light' | 'dark'; outerPrimary: string; innerButtonBg?: string }>({
      theme: 'light',
      outerPrimary: '#113355',
      innerButtonBg: '#224466'
    })
    const html =
      '<p style="color:var(--wot-primary-6);background-color:var(--wot-card-bg);border-color:var(--wot-button-primary-bg);">正文<a href="/x" style="color:var(--wot-rich-text-link-color);">链接</a></p>'
    const Host = defineComponent({
      setup: () => () =>
        h(WdConfigProvider, { theme: state.theme, themeVars: { primary6: state.outerPrimary } }, () =>
          h(WdConfigProvider, { themeVars: { buttonPrimaryBg: state.innerButtonBg } }, () =>
            h(WdRichText, {
              content: html,
              customStyle: '--wot-rich-text-color:var(--wot-button-primary-bg);--wot-rich-text-link-color:var(--wot-primary-6);'
            })
          )
        )
    })
    const normalizeColor = (value: string) => {
      const probe = document.createElement('div').style
      probe.color = value
      return probe.color
    }
    const wrapper = mount(Host, { global: { stubs: { 'rich-text': true, 'scroll-view': true } } })
    try {
      const root = wrapper.findComponent(WdRichText).element as HTMLElement
      const paragraph = wrapper.get('.wd-rich-text__p').element as HTMLElement
      const link = wrapper.get('.wd-rich-text__link-text').element as HTMLElement
      expect(root.style.color).toBe(normalizeColor('#224466'))
      expect(paragraph.style.color).toBe(normalizeColor('#113355'))
      expect(paragraph.style.backgroundColor).toBe(normalizeColor(resolveTheme('light')['card-bg']))
      expect(paragraph.style.borderColor).toBe(normalizeColor('#224466'))
      expect(link.style.color).toBe(normalizeColor('#113355'))

      state.theme = 'dark'
      state.innerButtonBg = undefined
      state.outerPrimary = '#446688'
      await nextTick()
      const darkParagraph = wrapper.get('.wd-rich-text__p').element as HTMLElement
      const darkLink = wrapper.get('.wd-rich-text__link-text').element as HTMLElement
      expect(root.style.color).toBe(normalizeColor('#446688'))
      expect(darkParagraph.style.color).toBe(normalizeColor('#446688'))
      expect(darkParagraph.style.backgroundColor).toBe(normalizeColor(resolveTheme('dark')['card-bg']))
      expect(darkParagraph.style.borderColor).toBe(normalizeColor('#446688'))
      expect(darkLink.style.color).toBe(normalizeColor('#446688'))
    } finally {
      wrapper.unmount()
    }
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
