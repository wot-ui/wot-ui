import { computed, onBeforeUnmount, shallowRef, watch, type Ref } from 'vue'

interface PanelTransition {
  from: string
  to: string
  duration: number
}

/** 包装组件可能自己建立定位上下文，退场时通过各自组件作用域测量实际纵坐标。 */
export function readPanelTop(scope: unknown, selector: string): Promise<number | null> {
  return new Promise((resolve) => {
    try {
      uni
        .createSelectorQuery()
        .in(scope)
        .select(selector)
        .boundingClientRect((rect) => {
          const box = Array.isArray(rect) ? rect[0] : rect
          resolve(box && Number.isFinite(box.top) ? box.top! : null)
        })
        .exec()
    } catch {
      resolve(null)
    }
  })
}

export function useTabPanels(props: { animated: boolean; duration: number }, ordered: Ref<{ id: string }[]>, activeId: Ref<string>, scope: unknown) {
  const indexes = computed(() => new Map(ordered.value.map((item, index) => [item.id, index])))
  const transition = shallowRef<PanelTransition | null>(null)
  let timer: ReturnType<typeof setTimeout> | undefined
  function finish() {
    if (timer !== undefined) clearTimeout(timer)
    timer = undefined
    transition.value = null
  }
  watch([activeId, () => props.animated, () => props.duration, () => ordered.value.map((item) => item.id).join(',')], ([to], [from]) => {
    finish()
    if (
      !props.animated ||
      !Number.isFinite(props.duration) ||
      props.duration <= 0 ||
      to === from ||
      !indexes.value.has(from) ||
      !indexes.value.has(to)
    )
      return
    transition.value = { from, to, duration: props.duration }
    timer = setTimeout(finish, props.duration)
  })
  onBeforeUnmount(finish)
  return {
    animated: computed(() => props.animated),
    transition,
    side(id: string) {
      if (id === activeId.value) return 0
      return (indexes.value.get(id) ?? 0) < (indexes.value.get(activeId.value) ?? 0) ? -1 : 1
    },
    readTop: () => readPanelTop(scope, '.wd-tabs__panels'),
    finish
  }
}
