/** 构建期主题契约；运行期仅使用预编译结果，不解释这些表达式。 */
export type ThemeExpression = string | { ref: string } | { concat: Array<string | { ref: string }> }
export type ThemeTokenLayer = 'base' | 'semantic' | 'component'
export type ThemeValueType = 'color' | 'number' | 'length' | 'time' | 'css'

export interface ThemeSchemaToken {
  layer: ThemeTokenLayer
  valueType: ThemeValueType
  value: ThemeExpression
  modes?: { light?: ThemeExpression; dark?: ThemeExpression }
  /** 组件 Token 的唯一源码归属，不表示该 Token 已公开 CSS 能力。 */
  owner?: string
  cssVar?: string
}

export interface ThemeSchema {
  version: 1
  tokens: Record<string, ThemeSchemaToken>
}
