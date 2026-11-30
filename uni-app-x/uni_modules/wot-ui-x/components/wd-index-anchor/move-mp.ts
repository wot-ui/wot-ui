/** 微信的插槽 key 移动不会触发 IndexBar 的 Vue updated，使用公开原生 moved 补发测量通知。 */
interface NativeAnchor {
  createSelectorQuery: () => {
    select: (selector: string) => {
      fields: (fields: { id: boolean }) => {
        exec: (callback: (result: Array<{ id?: string } | null>) => void) => void
      }
    }
  }
}

declare const Behavior: undefined | ((options: { lifetimes: { moved: (this: NativeAnchor) => void } }) => string)

const listeners = new Map<string, () => void>()

/** 按稳定锚点 id 隔离实例；卸载后到达的原生查询回调不会再通知父级。 */
export function observeAnchorMove(id: string, listener: () => void): () => void {
  listeners.set(id, listener)
  return () => {
    listeners.delete(id)
  }
}

/** 查询限于原生组件自身，不访问 $vm、私有 VNode 或跨插槽内部节点。 */
export function handleAnchorMoved(this: NativeAnchor) {
  this.createSelectorQuery()
    .select('.wd-index-anchor')
    .fields({ id: true })
    .exec((result) => {
      const id = result[0]?.id
      if (id) listeners.get(id)?.()
    })
}

export const anchorMoveBehavior = typeof Behavior === 'function' ? Behavior({ lifetimes: { moved: handleAnchorMoved } }) : ''
