import { componentCssTokenNames } from '../../uni_modules/wot-ui-x/styles/generated/tokens.generated'
import { expect } from 'vitest'

export const supportsCssPilot =
  process.env.WOT_X_TEST_PLATFORM === 'h5' || ['app-android', 'app-ios'].includes(process.env.WOT_X_TEST_UTS_PLATFORM || '')

// 用生成的开放名单与测试目标推导期望，不调用被测 helper。
const enabled = new Set<string>(componentCssTokenNames)
export function expectedBackground(name: string, fallback: string) {
  const probe = document.createElement('div')
  probe.style.backgroundColor = supportsCssPilot && enabled.has(name) ? `var(--wot-${name}, ${fallback})` : fallback
  return probe.style.backgroundColor
}

/** 同时检查实际声明中的变量名、单层引用和回退颜色；不支持的平台仍要求原具体色。 */
export function expectThemeBackground(actual: string, name: string, expectedColor: string) {
  const normalize = (value: string) => {
    const style = document.createElement('div').style
    style.backgroundColor = value
    expect(style.backgroundColor).not.toBe('')
    return style.backgroundColor
  }
  if (!supportsCssPilot || !enabled.has(name)) {
    expect(actual).toBe(normalize(expectedColor))
    return
  }
  const start = 'var(--wot-' + name + ', '
  expect(actual.startsWith(start) && actual.endsWith(')')).toBe(true)
  const fallback = actual.slice(start.length, -1)
  expect(fallback).not.toMatch(/var\s*\(/i)
  expect(normalize(fallback)).toBe(normalize(expectedColor))
}

/** 分别验证四边，避免 CSSOM 对等价简写的序列化差异掩盖实际间距。 */
export function expectBoxSides(style: CSSStyleDeclaration, property: 'padding' | 'margin', values: readonly [string, string, string, string]) {
  expect(['top', 'right', 'bottom', 'left'].map((side) => style.getPropertyValue(property + '-' + side))).toEqual(values)
}
