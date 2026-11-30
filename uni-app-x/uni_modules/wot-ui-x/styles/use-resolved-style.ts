import { computed, onScopeDispose, shallowRef, watch, type ComputedRef } from 'vue'

/** 原生属性需要具体值时，关联最终 CSS 读值与本次表达式，避免沿用旧主题的结果。 */
export function useResolvedStyleProperty(
  property: string,
  expression: ComputedRef<string>,
  fallback: ComputedRef<string>,
  cssEnabled?: ComputedRef<boolean>
) {
  let alive = true
  onScopeDispose(() => {
    alive = false
  })
  const enabled = computed(() => (cssEnabled ? cssEnabled.value : expression.value.startsWith('var(')))
  const observation = shallowRef<{ expression: string; value: string } | null>(null)
  watch(
    () => [expression.value, enabled.value],
    () => {
      observation.value = null
    },
    { flush: 'sync' }
  )
  const value = computed(() => (enabled.value && observation.value?.expression === expression.value ? observation.value.value : fallback.value))
  function onResolved(properties: Record<string, string>, revision?: string) {
    if (!alive || !enabled.value || (cssEnabled && revision !== expression.value)) return
    const result = properties[property]?.trim()
    if (result) observation.value = { expression: expression.value, value: result }
  }
  return { enabled, value, onResolved }
}
