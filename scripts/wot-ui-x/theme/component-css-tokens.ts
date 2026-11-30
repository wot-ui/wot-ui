import fs from 'node:fs'
import path from 'node:path'
import type { ThemeSchema } from '../../../uni-app-x/uni_modules/wot-ui-x/styles/theme-schema-types'
import { analyseThemeSchema, parseThemeSchema } from './theme-schema'
import { readCurrentStyleTokens } from './current-style-tokens'

export interface ComponentStyleToken {
  owner: string
  name: string
  value: string
  node: string
  state: string
  properties?: string[]
  consumers?: Array<{ id: string; node: string; state: string; properties: string[] }>
}

export type BackgroundToken = ComponentStyleToken

export function readBackgroundTokens(components: string, themeSchema?: ThemeSchema): BackgroundToken[] {
  const directories = fs
    .readdirSync(components)
    .filter((dir) => dir.startsWith('wd-'))
    .sort()
  const schemaFile = path.join(components, '../styles/theme-schema.json')
  const schema = analyseThemeSchema(themeSchema ?? parseThemeSchema(fs.readFileSync(schemaFile, 'utf8')), directories).schema
  return readCurrentStyleTokens(path.dirname(components), schema)
}

export function approvedBackgrounds(rows: BackgroundToken[], approved: string[]) {
  const names = new Set(rows.map((r) => r.name))
  const seen = new Set<string>()
  for (const name of approved) {
    if (!names.has(name) || seen.has(name)) throw new Error('验收名单重复或不存在：' + name)
    seen.add(name)
  }
  return rows.filter((row) => seen.has(row.name))
}

export function resolveLegacyBackgrounds(rows: ComponentStyleToken[], approved: string[]) {
  const publicRows = approvedBackgrounds(rows, approved).map(({ properties: _properties, consumers: _consumers, ...row }) => row)
  return { publicRows, enabledNames: publicRows.map((row) => row.name).sort() }
}

export function backgroundTable(rows: BackgroundToken[]): string {
  const general = rows.some((row) => row.properties?.some((property) => property !== 'background' && property !== 'background-color'))
  if (general) {
    const old = backgroundTable(rows.map(({ properties: _properties, ...row }) => row))
    const lines = old.replace('# 组件背景 CSS 变量', '# 组件 CSS 变量').split('\n')
    const title = lines.findIndex((line) => line.startsWith('| 变量 |'))
    lines[title] += ' 属性 |'
    lines[title + 1] += ' --- |'
    rows.forEach((row, index) => {
      lines[title + 2 + index] += ' ' + (row.properties ?? ['background-color']).join('、') + ' |'
    })
    return lines.join('\n')
  }
  return [
    '# 组件背景 CSS 变量',
    '',
    '由组件映射和验收名单生成。下表仅适用于 Web、App iOS 和 App Android。基础色、语义色及其它平台请使用 ConfigProvider.themeVars。撤销局部变量恢复到当前主题值。',
    '',
    'Provider 自动发布最终组件变量并形成主题边界；局部覆盖放在其内部容器、组件自身或 Provider customStyle。外部普通祖先的 CSS 不穿透该边界。基础和语义变量请用 themeVars 修改。',
    '',
    '| 变量 | 组件 | 节点 | 状态 | 默认映射 |',
    '| --- | --- | --- | --- | --- |',
    ...rows.map(
      (r) =>
        `| \`--wot-${r.name}\` | ${r.owner} | ${r.node.replace(/\|/g, '\\|')} | ${r.state.replace(/\|/g, '\\|')} | \`${r.value.replace(
          /\|/g,
          '\\|'
        )}\` |`
    ),
    ''
  ].join('\n')
}
