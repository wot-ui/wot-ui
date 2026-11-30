/** 诊断页专用：记录公开 SelectorQuery 的原始 id 顺序，不作为组件排序实现。 */
export interface ProbeResult {
  scope: string
  selector: string
  ids: string[] | null
}
interface ProbeQuery {
  in: (scope: unknown) => ProbeQuery
  selectAll: (selector: string) => ProbeQuery
  fields: (options: { id: boolean }, callback: (nodes: { id: string }[] | null) => void) => ProbeQuery
  exec: () => void
}
declare const uni: { createSelectorQuery: () => ProbeQuery }
export function queryProbe(scope: unknown, label: string, selectors: string[]): Promise<ProbeResult[]> {
  return Promise.all(
    selectors.map(
      (selector) =>
        new Promise<ProbeResult>((resolve) => {
          let finished = false
          const timer = setTimeout(() => done(null), 1000)
          function done(ids: string[] | null) {
            if (finished) return
            finished = true
            clearTimeout(timer)
            resolve({ scope: label, selector, ids })
          }
          try {
            const query = uni.createSelectorQuery()
            if (scope != null) query.in(scope)
            query
              .selectAll(selector)
              .fields({ id: true }, (nodes) => done(Array.isArray(nodes) ? nodes.map((node) => node.id) : null))
              .exec()
          } catch {
            done(null)
          }
        })
    )
  )
}
export interface ProbeOwnerExpose {
  read: () => Promise<ProbeResult[]>
}
