import { computed, getCurrentScope, inject, provide, type App, type ComputedRef, type EffectScope, type InjectionKey } from 'vue'
import type { GlobalConfig } from './use-global-config'
import type { ConfigProviderThemeVars } from '../styles/theme'

/** 与完整主题求值解耦的 Web/小程序配置。未设置 Provider 时不加载全量校验表或 Resolver。 */
export interface WebConfigCore {
  /** 由组件 Provider 持有懒创建的共享计算，避免绑定到第一个消费者。 */
  owner?: EffectScope
  config: ComputedRef<GlobalConfig>
  customStyle: ComputedRef<string>
  effectiveVars: ComputedRef<ConfigProviderThemeVars>
}

const key: InjectionKey<WebConfigCore> = Symbol('wot-ui-x-web-config')
export const webDefaultConfig: GlobalConfig = {
  theme: 'light',
  themeConfig: Object.freeze({ light: Object.freeze({}), dark: Object.freeze({}) }),
  themeVars: {},
  button: {},
  tag: {}
}
const emptyVars = Object.freeze({})
const fallback: WebConfigCore = {
  config: computed(() => webDefaultConfig),
  customStyle: computed(() => ''),
  effectiveVars: computed(() => emptyVars)
}

export function useWebConfigCore(): WebConfigCore {
  return inject(key, fallback)
}
export function provideWebConfigCore(context: WebConfigCore): WebConfigCore {
  context.owner = getCurrentScope()
  provide(key, context)
  return context
}
export function provideWebAppConfigCore(app: App, context: WebConfigCore): WebConfigCore {
  app.provide(key, context)
  return context
}
