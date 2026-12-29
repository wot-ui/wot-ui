import { createApp, defineComponent, h, nextTick, ref, type App, type Component } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import WdOverlay from '../uni_modules/wot-ui-x/components/wd-overlay/wd-overlay.vue'
import {
  provideAppGlobalConfig,
  provideGlobalConfig,
  useGlobalConfig,
  type ConfigProviderContext
} from '../uni_modules/wot-ui-x/composables/use-global-config'
import {
  providePageScrollLock,
  provideScrollLockScope,
  usePageScrollLock,
  type PageScrollLock
} from '../uni_modules/wot-ui-x/composables/use-page-scroll-lock'

const mountedApps: Array<() => void> = []

function mountApp(root: Component, setupApp?: (app: App) => void) {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const app = createApp(root)
  if (setupApp) setupApp(app)
  app.mount(container)
  let disposed = false
  const unmount = () => {
    if (disposed) return
    disposed = true
    app.unmount()
    container.remove()
  }
  mountedApps.push(unmount)
  return { app, container, unmount }
}

async function loadGlobalConfigCopy() {
  vi.resetModules()
  const copy = await import('../uni_modules/wot-ui-x/composables/use-global-config')
  expect(copy.useGlobalConfig).not.toBe(useGlobalConfig)
  expect(copy.provideAppGlobalConfig).not.toBe(provideAppGlobalConfig)
  expect(copy.provideGlobalConfig).not.toBe(provideGlobalConfig)
  return copy
}

async function loadPageScrollLockCopy() {
  vi.resetModules()
  const copy = await import('../uni_modules/wot-ui-x/composables/use-page-scroll-lock')
  expect(copy.providePageScrollLock).not.toBe(providePageScrollLock)
  expect(copy.usePageScrollLock).not.toBe(usePageScrollLock)
  expect(copy.provideScrollLockScope).not.toBe(provideScrollLockScope)
  return copy
}

afterEach(() => {
  while (mountedApps.length) {
    mountedApps.pop()?.()
  }
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('跨模块副本注入键契约（仅逻辑，不证明真实 HBuilderV 5.39 Web Vapor 宿主编译/运行）', () => {
  it('configKey：跨副本命中 App 级响应式配置，并按最近嵌套 Provider 继承/覆盖', async () => {
    const copy = await loadGlobalConfigCopy()
    const theme = ref<'light' | 'dark'>('dark')
    const color = ref('#ff3366')
    let directCtx!: ConfigProviderContext
    let outerLeafCtx!: ConfigProviderContext
    let innerLeafCtx!: ConfigProviderContext

    const DirectLeaf = defineComponent({
      setup() {
        directCtx = useGlobalConfig()
        return () => h('view', directCtx.config.value.theme)
      }
    })
    const OuterLeaf = defineComponent({
      setup() {
        outerLeafCtx = useGlobalConfig()
        return () => h('view', outerLeafCtx.config.value.theme)
      }
    })
    const InnerLeaf = defineComponent({
      setup() {
        innerLeafCtx = useGlobalConfig()
        return () => h('view', innerLeafCtx.config.value.theme)
      }
    })
    const InnerProvider = defineComponent({
      setup() {
        copy.provideGlobalConfig(() => ({ theme: 'light' }))
        return () => h(InnerLeaf)
      }
    })
    const Root = defineComponent({
      setup() {
        return () => [
          h(DirectLeaf),
          h(
            WdConfigProvider,
            { button: { size: 'small' } },
            {
              default: () => [h(OuterLeaf), h(InnerProvider)]
            }
          )
        ]
      }
    })

    mountApp(Root, (app) => {
      copy.provideAppGlobalConfig(app, () => ({
        theme: theme.value,
        themeVars: { buttonMainColor: color.value },
        button: { size: 'large', round: true }
      }))
    })

    expect(directCtx.config.value.theme).toBe('dark')
    expect(directCtx.config.value.themeVars.buttonMainColor).toBe('#ff3366')
    expect(directCtx.tokens.value['button-main-color']).toBe('#ff3366')
    expect(outerLeafCtx.config.value.theme).toBe('dark')
    expect(outerLeafCtx.config.value.button.size).toBe('small')
    expect(outerLeafCtx.config.value.button.round).toBe(true)
    expect(innerLeafCtx.config.value.theme).toBe('light')
    expect(innerLeafCtx.config.value.button.size).toBe('small')
    expect(innerLeafCtx.config.value.button.round).toBe(true)

    theme.value = 'light'
    color.value = '#00aa55'
    await nextTick()

    expect(directCtx.config.value.theme).toBe('light')
    expect(directCtx.config.value.themeVars.buttonMainColor).toBe('#00aa55')
    expect(directCtx.tokens.value['button-main-color']).toBe('#00aa55')
  })

  it('pageScrollLockKey：跨副本双实例持有/释放计数、隐藏恢复、卸载与 dispose（零警告）', async () => {
    const copy = await loadPageScrollLockCopy()
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    let page!: PageScrollLock
    const attach1 = ref(true)
    const open1 = ref(false)
    const attach2 = ref(true)
    const open2 = ref(false)
    const attach3 = ref(false)
    const open3 = ref(false)

    const Wrapper3 = defineComponent({
      setup() {
        copy.usePageScrollLock(() => open3.value)
        return () => h('view', 'wrapper-3')
      }
    })
    const Page = defineComponent({
      setup() {
        page = copy.providePageScrollLock()
        return () => [
          attach1.value ? h(WdOverlay, { show: open1.value, duration: 0 }) : null,
          attach2.value ? h(WdOverlay, { show: open2.value, duration: 0 }) : null,
          attach3.value ? h(Wrapper3) : null
        ]
      }
    })

    mountApp(Page)
    await nextTick()
    expect(page.locked.value).toBe(false)

    open1.value = true
    await nextTick()
    expect(page.locked.value).toBe(true)

    open2.value = true
    await nextTick()
    expect(page.locked.value).toBe(true)

    open1.value = false
    await nextTick()
    expect(page.locked.value).toBe(true)

    open1.value = true
    await nextTick()
    attach1.value = false
    await nextTick()
    expect(page.locked.value).toBe(true)

    page.setActive(false)
    await nextTick()
    expect(page.locked.value).toBe(false)

    page.setActive(true)
    await nextTick()
    expect(page.locked.value).toBe(true)

    attach2.value = false
    await nextTick()
    expect(page.locked.value).toBe(false)

    attach3.value = true
    open3.value = true
    await nextTick()
    expect(page.locked.value).toBe(true)

    page.dispose()
    await nextTick()
    expect(page.locked.value).toBe(false)

    page.setActive(true)
    open3.value = false
    await nextTick()
    open3.value = true
    await nextTick()
    expect(page.locked.value).toBe(false)
    expect(warn.mock.calls.flat().join('\n')).not.toContain('[wot-ui-x] lockScroll')
  })

  it('scrollLockScopeKey：即使 pageScrollLockKey 同副本命中，跨副本嵌套范围仍取交集', async () => {
    vi.useFakeTimers()
    const copy = await loadPageScrollLockCopy()
    let page!: PageScrollLock
    let overlayActive!: { value: boolean }
    const outer = ref(false)
    const inner = ref(true)
    const open = ref(true)

    const Leaf = defineComponent({
      setup() {
        overlayActive = copy.usePageScrollLock(() => false).active
        return () => h(WdOverlay, { show: open.value, duration: 0 })
      }
    })
    const InnerScope = defineComponent({
      setup() {
        provideScrollLockScope(() => inner.value)
        return () => h(Leaf)
      }
    })
    const OuterScope = defineComponent({
      setup() {
        copy.provideScrollLockScope(() => outer.value)
        return () => h(InnerScope)
      }
    })
    const Page = defineComponent({
      setup() {
        page = providePageScrollLock()
        return () => h(OuterScope)
      }
    })

    mountApp(Page)
    await nextTick()
    expect(overlayActive.value).toBe(false)
    expect(page.locked.value).toBe(false)

    outer.value = true
    await nextTick()
    expect(overlayActive.value).toBe(true)
    expect(page.locked.value).toBe(true)

    inner.value = false
    await nextTick()
    expect(overlayActive.value).toBe(false)
    expect(page.locked.value).toBe(false)

    inner.value = true
    await nextTick()
    expect(overlayActive.value).toBe(true)
    expect(page.locked.value).toBe(true)

    open.value = false
    await nextTick()
    await vi.advanceTimersByTimeAsync(0)
    await nextTick()
    expect(overlayActive.value).toBe(true)
    expect(page.locked.value).toBe(false)
  })

  it('兄弟作用域与跨应用实例完全隔离，不产生全局共享状态', async () => {
    const cfgCopy = await loadGlobalConfigCopy()
    const lockCopy = await loadPageScrollLockCopy()

    let sib1Cfg!: ConfigProviderContext
    let sib2Cfg!: ConfigProviderContext
    let sib1Lock!: PageScrollLock
    let sib2Lock!: PageScrollLock
    let sib1Active!: { value: boolean }
    let sib2Active!: { value: boolean }
    const sib2Open = ref(false)

    const Sib1Leaf = defineComponent({
      setup() {
        sib1Cfg = cfgCopy.useGlobalConfig()
        sib1Active = usePageScrollLock(() => false).active
        return () => h(WdOverlay, { show: true, duration: 0 })
      }
    })
    const Sib1 = defineComponent({
      setup() {
        sib1Lock = lockCopy.providePageScrollLock()
        provideScrollLockScope(() => false)
        return () => h(WdConfigProvider, { theme: 'dark', themeVars: { buttonMainColor: '#ff3366' } }, { default: () => h(Sib1Leaf) })
      }
    })
    const Sib2Leaf = defineComponent({
      setup() {
        sib2Cfg = useGlobalConfig()
        sib2Active = lockCopy.usePageScrollLock(() => false).active
        return () => h(WdOverlay, { show: sib2Open.value, duration: 0 })
      }
    })
    const Sib2 = defineComponent({
      setup() {
        cfgCopy.provideGlobalConfig(() => ({ theme: 'light', themeVars: { buttonMainColor: '#00aa55' } }))
        sib2Lock = providePageScrollLock()
        lockCopy.provideScrollLockScope(() => true)
        return () => h(Sib2Leaf)
      }
    })

    mountApp(defineComponent({ setup: () => () => [h(Sib1), h(Sib2)] }))
    await nextTick()
    expect(sib1Cfg.config.value.theme).toBe('dark')
    expect(sib1Cfg.tokens.value['button-main-color']).toBe('#ff3366')
    expect(sib2Cfg.config.value.theme).toBe('light')
    expect(sib2Cfg.tokens.value['button-main-color']).toBe('#00aa55')
    expect(sib1Active.value).toBe(false)
    expect(sib1Lock.locked.value).toBe(false)
    expect(sib2Active.value).toBe(true)
    expect(sib2Lock.locked.value).toBe(false)

    sib2Open.value = true
    await nextTick()
    expect(sib2Lock.locked.value).toBe(true)
    expect(sib1Lock.locked.value).toBe(false)

    let app1Cfg!: ConfigProviderContext
    let app2Cfg!: ConfigProviderContext
    let app1Lock!: PageScrollLock
    let app2Lock!: PageScrollLock
    const app2Open = ref(false)

    const app1 = mountApp(
      defineComponent({
        setup() {
          app1Cfg = useGlobalConfig()
          app1Lock = lockCopy.providePageScrollLock()
          return () => h(WdOverlay, { show: true, duration: 0 })
        }
      }),
      (app) => {
        cfgCopy.provideAppGlobalConfig(app, () => ({ theme: 'dark', themeVars: { buttonMainColor: '#ff3366' } }))
      }
    )
    mountApp(
      defineComponent({
        setup() {
          app2Cfg = cfgCopy.useGlobalConfig()
          app2Lock = providePageScrollLock()
          return () => h(WdOverlay, { show: app2Open.value, duration: 0 })
        }
      }),
      (app) => {
        provideAppGlobalConfig(app, () => ({ theme: 'light', themeVars: { buttonMainColor: '#00aa55' } }))
      }
    )
    await nextTick()
    expect(app1Cfg.config.value.theme).toBe('dark')
    expect(app1Cfg.tokens.value['button-main-color']).toBe('#ff3366')
    expect(app1Lock.locked.value).toBe(true)
    expect(app2Cfg.config.value.theme).toBe('light')
    expect(app2Cfg.tokens.value['button-main-color']).toBe('#00aa55')
    expect(app2Lock.locked.value).toBe(false)

    app1.unmount()
    await nextTick()
    expect(app2Cfg.config.value.theme).toBe('light')
    app2Open.value = true
    await nextTick()
    expect(app2Lock.locked.value).toBe(true)
  })

  it('三个内部注入键不对外导出（混用未修 Symbol 与已修字符串版本仍不互认，需统一升级）', async () => {
    const cfgA = await import('../uni_modules/wot-ui-x/composables/use-global-config')
    const lockA = await import('../uni_modules/wot-ui-x/composables/use-page-scroll-lock')
    const cfgB = await loadGlobalConfigCopy()
    const lockB = await loadPageScrollLockCopy()

    for (const mod of [cfgA, cfgB, lockA, lockB]) {
      expect('configKey' in mod).toBe(false)
      expect('pageScrollLockKey' in mod).toBe(false)
      expect('scrollLockScopeKey' in mod).toBe(false)
    }
  })
})
