import { nextTick, onBeforeUnmount, toValue, watch, type Ref, type WatchSource } from 'vue'
import { getStyleValue } from '../common/props'

/** 仅依赖公开的 UniElement.style；逻辑测试可以提供同接口的元素。 */
export interface ExplicitStyleElement {
  style: { setProperty(name: string, value: string): void; getPropertyValue(name: string): string }
}

/** 保留简写与长写的声明顺序，仅处理调用方列出的 Token 竞争属性。 */
export function explicitStyleEntries(style: string, properties: readonly string[]): [string, string][] {
  const allowed = new Set(properties)
  const entries = new Map<string, { value: string; important: boolean; index: number }>()
  for (const [index, declaration] of style.split(';').entries()) {
    const colon = declaration.indexOf(':')
    if (colon < 0) continue
    const property = declaration.slice(0, colon).trim().toLowerCase()
    if (!allowed.has(property)) continue
    const value = getStyleValue(declaration, property)
    const important = /!important\s*$/i.test(declaration)
    if (value !== undefined && (!entries.get(property)?.important || important)) entries.set(property, { value, important, index })
  }
  return [...entries].sort((a, b) => a[1].index - b[1].index).map(([property, entry]) => [property, entry.value])
}

/**
 * App 的动态 class 更新可能重写未变化的显式内联属性。
 * 等当前渲染结束后重放竞争声明；撤销仍由模板的 style/class 更新恢复当前主题。
 */
export function useExplicitStyle(element: Ref<unknown>, style: WatchSource<string>, revision: WatchSource<unknown>, properties: readonly string[]) {
  // #ifdef APP
  let version = 0
  let alive = true
  watch(
    [
      element,
      style,
      () => {
        const value = toValue(style)
        return value && explicitStyleEntries(value, properties).length ? toValue(revision) : undefined
      }
    ],
    async ([target, value]) => {
      const current = ++version
      const entries = explicitStyleEntries(value, properties)
      if (!target || !entries.length) return
      await nextTick()
      if (!alive || current !== version || target !== element.value || value !== toValue(style)) return
      const surfaceStyle = (target as ExplicitStyleElement).style
      for (const [property, concrete] of entries) surfaceStyle.setProperty(property, concrete)
      // iOS 的虚线边框可能仍使用 class 更新时的旧高度。以当前真实宽度重新提交，
      // 再重放业务边框声明，保留 border 简写及单边长写的最终覆盖关系。
      const borderWidth = surfaceStyle.getPropertyValue('border-width')
      if (borderWidth) {
        surfaceStyle.setProperty('border-width', borderWidth)
        for (const [property, concrete] of entries)
          if (property === 'border' || property.startsWith('border-')) surfaceStyle.setProperty(property, concrete)
      }
    },
    { immediate: true, flush: 'post' }
  )
  onBeforeUnmount(() => {
    alive = false
    version++
  })
  // #endif
}
