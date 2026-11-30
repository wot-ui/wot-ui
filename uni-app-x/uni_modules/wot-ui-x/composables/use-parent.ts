import { inject, onBeforeUnmount, onMounted, onUpdated, type InjectionKey } from 'vue'
import type { ChildDescriptor } from '../common/child-collection'
import type { ChildrenContext } from './use-children'

/** 就近连接父级，支持插槽和普通组件包装；仅注册调用方显式提供的数据/方法。 */
export function useParent<Context, Entry extends ChildDescriptor>(key: InjectionKey<ChildrenContext<Context, Entry>>, entry: Entry) {
  const parent = inject(key, null)
  let unregister: (() => void) | undefined
  onMounted(() => {
    unregister = parent?.register(entry)
  })
  onUpdated(() => parent?.notify())
  onBeforeUnmount(() => {
    unregister?.()
    unregister = undefined
  })
  return parent?.value ?? null
}
