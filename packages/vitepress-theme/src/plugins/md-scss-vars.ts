import { type Plugin } from 'vite'
import fs from 'fs'
import path from 'path'
import type { WotMdScssVarsOptions } from '../types.js'

const COMPONENT_MAP: Record<string, string[]> = {
  table: ['wd-table', 'wd-table-column'],
  radio: ['wd-radio', 'wd-radio-group'],
  checkbox: ['wd-checkbox', 'wd-checkbox-group'],
  collapse: ['wd-collapse', 'wd-collapse-item'],
  'swipe-action': ['wd-swipe-action', 'wd-swipe-action-item'],
  grid: ['wd-grid', 'wd-grid-item'],
  tabs: ['wd-tabs', 'wd-tab'],
  steps: ['wd-steps', 'wd-step'],
  sidebar: ['wd-sidebar', 'wd-sidebar-item'],
  'index-bar': ['wd-index-bar', 'wd-index-anchor'],
  form: ['wd-form', 'wd-form-item']
}

function parseScssVariables(scssContent: string) {
  // Descriptions are written in either of these forms. A trailing comment wins:
  // $picker-bg: var(--wot-picker-bg, $filled) !default; // background
  // // background
  // $picker-bg: var(--wot-picker-bg, $filled) !default;
  // A previous line's trailing comment must not become the next variable's description.
  const VARIABLE_REGEX = /^\$([a-zA-Z0-9-]+):\s*var\(--wot-([a-zA-Z0-9-]+),\s*(.+)\)(?:\s*!default)?\s*;(?:\s*\/\/\s*(.*))?$/

  const variables: Array<{ name: string; defaultValue: string; desc: string }> = []
  let pendingDesc = ''

  for (const rawLine of scssContent.split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) {
      pendingDesc = ''
      continue
    }

    const variableMatch = line.match(VARIABLE_REGEX)
    if (variableMatch) {
      const trailingDesc = variableMatch[4]?.trim() ?? ''
      variables.push({
        desc: trailingDesc || pendingDesc || '-',
        name: `--wot-${variableMatch[2]}`,
        defaultValue: variableMatch[3].trim()
      })
      pendingDesc = ''
      continue
    }

    const commentMatch = line.match(/^\/\/\s*(.*)$/)
    if (commentMatch) {
      pendingDesc = commentMatch[1].trim()
      continue
    }

    pendingDesc = ''
  }

  return variables
}

export function mdScssVarsPlugin(options: WotMdScssVarsOptions, includePage?: (id: string) => boolean): Plugin {
  const componentMap = options.componentMap || COMPONENT_MAP
  return {
    name: 'md-scss-vars',
    enforce: 'pre',
    async transform(code, id) {
      if (!id.endsWith('.md') || (includePage && !includePage(id))) return
      if (!id.includes('/component/')) return
      if (id.includes('/use-')) return

      const componentId = path.basename(id, '.md')

      // Find which components map to this doc
      const targetComponents = componentMap[componentId] || [`wd-${componentId}`]
      let allVariables: Array<{ name: string; defaultValue: string; desc: string }> = []

      // Extract variables from each component's index.scss
      for (const comp of targetComponents) {
        const scssPath = path.resolve(options.componentScssRoot, comp, 'index.scss')
        if (fs.existsSync(scssPath)) {
          const scssContent = fs.readFileSync(scssPath, 'utf8')
          const vars = parseScssVariables(scssContent)
          allVariables = allVariables.concat(vars)
        }
      }

      if (allVariables.length === 0) {
        return { code }
      }

      const isEnglish = id.includes('/en-US/')
      const isX = id.includes('/x/component/')
      const configProviderPath = `${isEnglish ? '/en-US' : ''}${isX ? '/x' : ''}/component/config-provider`

      // Format markdown table
      let tableMd = isEnglish
        ? `\n## Theme Customization\n\n### CSS Variables\n\nThe component provides the following CSS variables for custom styles. See [ConfigProvider](/en-US${
            isX ? '/x' : ''
          }/component/config-provider) for usage.\n\n| Name | Default Value | Description |\n| --- | --- | --- |\n`
        : `\n## 主题定制\n\n### CSS 变量\n\n组件提供了下列 CSS 变量，可用于自定义样式，使用方法请参考 [ConfigProvider 全局配置](${configProviderPath})。\n\n| 名称 | 默认值 | 描述 |\n| --- | --- | --- |\n`

      for (const v of allVariables) {
        tableMd += `| ${v.name} | ${v.defaultValue} | ${v.desc} |\n`
      }

      // Replace an existing generated section or append it.
      const themeSectionRegex = isEnglish ? /\n*##\s+Theme Customization[\s\S]*?(?=\n##\s+|$)/ : /\n*##\s+主题定制[\s\S]*?(?=\n##\s+|$)/
      let newCode = code
      if (themeSectionRegex.test(code)) {
        newCode = code.replace(themeSectionRegex, tableMd)
      } else {
        newCode = `${code}${tableMd}`
      }

      return { code: newCode }
    }
  }
}
