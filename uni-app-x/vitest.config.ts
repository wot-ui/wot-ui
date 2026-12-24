import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath } from 'node:url'
import { initPreContext, preHtml, preJs, preUVueHtml, preUVueJs } from '@dcloudio/uni-cli-shared'

const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
if (!['mp-weixin', 'mp-alipay', 'app', 'h5', 'app-harmony'].includes(platform)) throw new Error('未知 x 测试平台')
const utsPlatform = process.env.WOT_X_TEST_UTS_PLATFORM
if (utsPlatform && (platform !== 'app' || !['app-android', 'app-ios'].includes(utsPlatform))) {
  throw new Error('x 原生条件分支需要 app 平台及 app-android/app-ios 目标')
}
initPreContext(platform as 'mp-weixin' | 'mp-alipay' | 'app' | 'h5' | 'app-harmony', {}, utsPlatform as 'app-android' | 'app-ios' | undefined, true)

// 仅用于组件行为契约测试；不是 uni-app x / Vapor 的编译器。
export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [
    {
      name: 'x-test-conditional-compilation',
      enforce: 'pre',
      transform(source, id) {
        // 控制器也包含平台条件分支，与 SFC 使用同一官方预处理上下文。
        if (/\.ts$/.test(id) && id.includes('/uni_modules/wot-ui-x/')) {
          return { code: utsPlatform ? preUVueJs(source, id) : preJs(source, id), map: null }
        }
        if (!/\.(vue|uvue)$/.test(id)) return
        return { code: utsPlatform ? preUVueJs(preUVueHtml(source, id), id) : preJs(preHtml(source, id), id), map: null }
      }
    },
    vue({
      include: [/\.(vue|uvue)$/],
      template: { compilerOptions: { isCustomElement: (tag) => ['view', 'text', 'image', 'loading'].includes(tag) } }
    })
  ],
  css: { preprocessorOptions: { scss: { api: 'modern-compiler' } } },
  test: {
    env: { WOT_X_TEST_PLATFORM: platform },
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    // 大型 Demo 会同时挂载多个弹层；Vitest 1.6 默认 threads 会忽略 poolOptions.forks 且共享进程 GC，
    // 显式使用独立进程 forks 并限制并发为 2，避免 H5 下 jsdom 样式写入争抢 CPU。
    pool: 'forks',
    poolOptions: {
      forks: {
        minForks: 1,
        maxForks: 2
      }
    },
    coverage: {
      provider: 'v8',
      all: true,
      reportOnFailure: true,
      include: ['uni_modules/wot-ui-x/components/**/*.{ts,vue}'],
      exclude: ['**/*.d.ts'],
      reportsDirectory: `unpackage/coverage-x/${platform}`,
      reporter: ['text-summary', 'json', 'json-summary', 'html']
    }
  }
})
