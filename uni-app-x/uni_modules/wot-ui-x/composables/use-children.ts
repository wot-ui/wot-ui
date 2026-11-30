import { onBeforeUnmount, provide, shallowRef, type InjectionKey } from 'vue'
import { createChildCollection, type ChildCollection, type ChildDescriptor } from '../common/child-collection'

export interface ChildrenContext<Context, Entry extends ChildDescriptor> {
  value: Context
  register: ChildCollection<Entry>['register']
  notify: () => void
}
/** 关系原型：传递明确的状态/方法和子项描述，不保存 Vue 内部实例。 */
export function useChildren<Context, Entry extends ChildDescriptor>(
  key: InjectionKey<ChildrenContext<Context, Entry>>,
  value: Context,
  collection = createChildCollection<Entry>()
) {
  const members = shallowRef<readonly Entry[]>(collection.snapshot())
  const unsubscribe = collection.subscribe(() => {
    const next = collection.snapshot()
    if (next.length !== members.value.length || next.some((entry, index) => entry !== members.value[index])) members.value = next
  })
  provide(key, { value, register: collection.register, notify: collection.notify })
  onBeforeUnmount(() => {
    unsubscribe()
    collection.dispose()
    members.value = []
    // #ifdef APP-HARMONY
    // 当前鸿蒙 Vapor 的 shallowRef 延迟更新旧值；读取清空后的公开 value，
    // 避免停止订阅后仍由旧成员快照持有整组子项。无需访问 ref 私有字段。
    void members.value
    // #endif
  })
  // members 仅用于遍历成员/调用方法；有序 children 和 index 由组件的顺序适配器计算。
  return { members }
}
