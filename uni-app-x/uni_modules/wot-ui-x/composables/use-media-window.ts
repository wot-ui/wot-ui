import { computed, getCurrentScope, onScopeDispose } from 'vue'

/** 邻近首次加载：已访问媒体保留，避免卸载视频丢失暂停位置；列表移除/换源释放身份。 */
export function useMediaWindow<Key extends string | number>(
  keys: () => readonly Key[],
  current: () => number,
  count: () => number,
  loop: () => boolean,
  enabled: () => boolean,
  transitionRange?: () => readonly [number, number] | undefined
) {
  let previous = new Set<Key>()
  let previousKeys: readonly Key[] = []
  let disposed = false
  if (getCurrentScope()) {
    onScopeDispose(() => {
      disposed = true
      previous.clear()
      previousKeys = []
    })
  }
  return computed(() => {
    if (disposed) return previous
    const items = keys()
    // Once every current identity is loaded, current/count/loop/enabled cannot add work.
    // Compare values as well as length so in-place array mutations still invalidate this path.
    if (items.length === previousKeys.length && items.every((key, index) => key === previousKeys[index] && previous.has(key))) return previous
    previousKeys = items.slice()
    const next = new Set(items.filter((key) => previous.has(key)))
    if (!enabled()) items.forEach((key) => next.add(key))
    else if (items.length) {
      const value = current()
      const center = Number.isFinite(value) ? Math.max(0, Math.min(items.length - 1, Math.trunc(value))) : 0
      const visible = Number.isFinite(count()) ? Math.max(1, Math.min(items.length, Math.trunc(count()))) : 1
      const range = transitionRange?.()
      const rawStart = range && range.every(Number.isFinite) ? Math.floor(Math.min(range[0], range[1])) - 1 : center - 1
      const rawEnd = range && range.every(Number.isFinite) ? Math.ceil(Math.max(range[0], range[1])) + visible : center + visible
      const start = loop() ? rawStart : Math.max(0, rawStart)
      const end = loop() ? rawEnd : Math.min(items.length - 1, rawEnd)
      // 循环轨道可能位于负区间；最多检查一轮，避免超长路径重复遍历。
      for (let position = start; position <= Math.min(end, start + items.length - 1); position++) {
        let index = position
        if (loop()) index = ((index % items.length) + items.length) % items.length
        if (index >= 0 && index < items.length) next.add(items[index])
      }
    }
    if (next.size === previous.size && [...next].every((key) => previous.has(key))) return previous
    previous = next
    return next
  })
}
