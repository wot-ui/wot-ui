import type { InjectionKey, Ref } from 'vue'
import type { TabOrderReader } from './order'
import type { useTabPanels } from './panels'
import type { BadgeProps } from '../wd-badge/types'
import { createChildCollection } from '../../common/child-collection'
import type { ChildrenContext } from '../../composables/use-children'

export type TabName = string | number
export interface TabData {
  name?: TabName
  title: string
  disabled: boolean
  badgeProps?: Partial<BadgeProps>
}
export interface TabEntry {
  id: string
  read: () => TabData
}
export interface OrderedTab extends TabData {
  id: string
  value: TabName
}
export interface TabsOrderError {
  code: 'order-unavailable' | 'duplicate-name'
  message: string
}
export interface TabsContext {
  activeId: Ref<string>
  panels: ReturnType<typeof useTabPanels>
}
export const tabsKey: InjectionKey<ChildrenContext<TabsContext, TabEntry>> = Symbol('wot-tabs-x')
let sequence = 0
export function createTabId() {
  return 'wot-tab-x-' + ++sequence
}

/** 原型局部注册表；只提交完整的新快照，取消/超时/卸载均不回退旧顺序。 */
export function createTabRegistry(readOrder: TabOrderReader, fail: (error: TabsOrderError) => void) {
  const collection = createChildCollection<TabEntry>()
  let disposed = false
  let revision = 0
  let cancel: (() => void) | undefined
  function invalidate() {
    revision++
    cancel?.()
    cancel = undefined
  }
  const unsubscribe = collection.subscribe(invalidate)
  function refresh(): Promise<OrderedTab[] | null> {
    invalidate()
    if (disposed) return Promise.resolve(null)
    const current = revision
    const snapshot = collection.snapshot()
    const entries = new Map(snapshot.map((entry) => [entry.id, entry]))
    return new Promise((resolve) => {
      let finished = false
      const timer = setTimeout(() => finish(null), 500)
      const abort = () => {
        if (finished) return
        finished = true
        clearTimeout(timer)
        resolve(null)
      }
      cancel = abort
      function finish(ids: string[] | null) {
        if (finished || disposed || current !== revision) return
        finished = true
        clearTimeout(timer)
        cancel = undefined
        const own = ids?.filter((id) => entries.has(id))
        if (!own || own.length !== snapshot.length || new Set(own).size !== snapshot.length) {
          fail({
            code: 'order-unavailable',
            message:
              'Tabs 无法确认完整子项顺序，已停止切换。预期 ' + snapshot.map((entry) => entry.id).join(',') + '；查询 ' + (ids?.join(',') ?? 'null')
          })
          resolve(null)
          return
        }
        const ordered = own.map((id, index) => {
          const data = entries.get(id)!.read()
          return { ...data, badgeProps: data.badgeProps ? { ...data.badgeProps } : undefined, id, value: data.name ?? index }
        })
        if (new Set(ordered.map((item) => item.value)).size !== ordered.length) {
          fail({ code: 'duplicate-name', message: 'Tabs 子项标识重复，请为 name 设置唯一值。' })
          resolve(null)
          return
        }
        resolve(ordered)
      }
      try {
        readOrder(finish)
      } catch {
        finish(null)
      }
    })
  }
  function dispose() {
    disposed = true
    invalidate()
    unsubscribe()
    collection.dispose()
  }
  return { register: collection.register, collection, refresh, dispose }
}
