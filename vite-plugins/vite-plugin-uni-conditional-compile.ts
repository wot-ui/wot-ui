import { initPreContext, preHtml, preJs } from '@dcloudio/uni-cli-shared'
import { createFilter, type FilterPattern } from '@rollup/pluginutils'
import type { Plugin } from 'vite'

interface ConditionalCompileOptions {
  include?: FilterPattern
  exclude?: FilterPattern
  platform?: string
  isTest?: boolean
}

/** 在 Vue 编译单文件组件前，按 uni-app SDK 的规则展开测试目标的平台分支。 */
export default function vitePluginUniConditionalCompile(options: ConditionalCompileOptions = {}): Plugin {
  const { include = /\.(vue|js|ts|css|scss)$/, exclude, platform = 'h5', isTest = process.env.NODE_ENV === 'test' || !!process.env.VITEST } = options
  const filter = createFilter(include, exclude)
  initPreContext(platform, { TEST: isTest, VITEST: isTest })

  return {
    name: 'vite-plugin-uni-conditional-compile',
    enforce: 'pre',
    transform(code, id) {
      if (!filter(id) || !code.includes('#if')) return
      const source = id.endsWith('.vue') ? preHtml(code, id) : code
      return { code: preJs(source, id), map: null }
    }
  }
}
