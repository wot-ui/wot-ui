import { createSSRApp, ref, watchEffect } from 'vue'
import App from './App.uvue'
import { provideAppGlobalConfig } from './uni_modules/wot-ui-x/composables/use-global-config'
import type { Theme, ThemeToken } from './uni_modules/wot-ui-x/styles/theme'
import './demo-theme.css'

const demoColors = [
  'border-light',
  'border-main',
  'danger-main',
  'filled-bottom',
  'filled-content',
  'filled-oppo',
  'opacfilled-main-cover',
  'primary-5',
  'primary-6',
  'success-main',
  'success-surface',
  'text-auxiliary',
  'text-main',
  'text-placeholder',
  'text-secondary',
  'warning-main'
] as const satisfies readonly ThemeToken[]

const appearanceKey = 'vitepress-theme-appearance'

function readTheme(systemTheme: MediaQueryList): Theme {
  try {
    if (window.parent !== window) {
      return window.parent.document.documentElement.classList.contains('dark') ? 'dark' : 'light'
    }
    const appearance = window.localStorage.getItem(appearanceKey)
    if (appearance === 'light' || appearance === 'dark') return appearance
  } catch {
    // 无法读取父页面或存储时使用系统主题。
  }
  return systemTheme.matches ? 'dark' : 'light'
}

export function createApp() {
  const app = createSSRApp(App)
  if (typeof window !== 'undefined') {
    const systemTheme = window.matchMedia('(prefers-color-scheme: dark)')
    const theme = ref(readTheme(systemTheme))
    const { componentDeclarations, tokens } = provideAppGlobalConfig(app, () => ({ theme: theme.value }))
    const root = document.documentElement

    watchEffect(
      () => {
        root.dataset.wotDocsTheme = theme.value
        for (const [name, value] of componentDeclarations.value) root.style.setProperty(name, value)
        for (const name of demoColors) root.style.setProperty('--wot-docs-' + name, tokens.value[name])
      },
      { flush: 'sync' }
    )

    if (window.parent === window) {
      const syncTheme = () => {
        theme.value = readTheme(systemTheme)
      }
      systemTheme.addEventListener('change', syncTheme)
      window.addEventListener('storage', (event) => {
        if (event.key === appearanceKey || event.key === null) syncTheme()
      })
    } else {
      window.addEventListener('message', (event: MessageEvent<unknown>) => {
        if (event.source === window.parent && event.origin === window.location.origin && typeof event.data === 'boolean') {
          theme.value = event.data ? 'dark' : 'light'
        }
      })
    }
  }
  return { app }
}
