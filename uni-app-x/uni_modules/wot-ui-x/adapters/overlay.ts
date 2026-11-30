interface NodeRect {
  width: number
  height: number
}
interface SelectorQuery {
  in: (scope: unknown) => SelectorQuery
  select: (selector: string) => SelectorQuery
  boundingClientRect: (callback: (rect: NodeRect | null) => void) => SelectorQuery
  exec: () => void
}
declare const uni: { createSelectorQuery: () => SelectorQuery }

interface PortalElement {
  id?: string
  parentElement: PortalElement | null
  getAttribute?: (name: string) => string | null
  getBoundingClientRect: () => NodeRect
}

interface PortalPageScope {
  $page?: { getElementById: (id: string) => PortalElement | null }
}

export function measurePageRoot(scope: unknown, rootId: string, done: (ready: boolean) => void, portalId?: string) {
  try {
    const page = (scope as PortalPageScope | null)?.$page
    const node = page?.getElementById(portalId ?? rootId)
    const rect = node?.getBoundingClientRect()
    const parent = portalId == null ? null : node?.parentElement
    // Android Vapor 的 UniElement 需要通过 getAttribute 读取 id。
    const parentId = parent?.id || parent?.getAttribute?.('id')
    done(rect != null && rect.width > 0 && rect.height > 0 && (portalId == null || parentId === rootId))
  } catch {
    done(false)
  }
}

/** 使用组件公开实例限定查询，零尺寸不能作为宿主就绪证据。 */
export function measurePortalHost(scope: unknown, id: string, done: (ready: boolean) => void) {
  try {
    uni
      .createSelectorQuery()
      .in(scope)
      .select(`#${id}`)
      .boundingClientRect((rect) => {
        done(rect != null && rect.width > 0 && rect.height > 0)
      })
      .exec()
  } catch {
    done(false)
  }
}

/** 核实探针确实处于宿主中，不能仅以 Teleport 已执行或来源节点存在判定成功。 */
export function verifyPortalTarget(scope: unknown, portalId: string, done: (ready: boolean) => void) {
  try {
    uni
      .createSelectorQuery()
      .in(scope)
      .select(`#${portalId}`)
      .boundingClientRect((rect) => {
        done(rect != null && rect.width > 0 && rect.height > 0)
      })
      .exec()
  } catch {
    done(false)
  }
}

/** 有上限的就绪检查；取消后任何晚到回调均不生效，API 不回调也会超时。 */
export function retryPortalProbe(probe: (done: (ready: boolean) => void) => void, finish: (ready: boolean) => void, initialResponseTimeout = 600) {
  let stopped = false
  let retry: ReturnType<typeof setTimeout> | undefined
  let waitingForFirstResponse = true
  let timeout = setTimeout(() => complete(false), initialResponseTimeout)
  function cancel() {
    stopped = true
    clearTimeout(timeout)
    if (retry !== undefined) clearTimeout(retry)
  }
  function complete(ready: boolean) {
    if (stopped) return
    cancel()
    finish(ready)
  }
  function attempt() {
    let answered = false
    probe((ready) => {
      if (stopped || answered) return
      answered = true
      if (ready) complete(true)
      else {
        // 首次异步响应等待和零尺寸重试分开计时；后续失败不能无限延长检查。
        if (waitingForFirstResponse) {
          waitingForFirstResponse = false
          if (initialResponseTimeout > 600) {
            clearTimeout(timeout)
            timeout = setTimeout(() => complete(false), 600)
          }
        }
        retry = setTimeout(attempt, 50)
      }
    })
  }
  attempt()
  return cancel
}

/** 小程序原生 root-portal 只外移到页面根；探针仍在声明组件的查询作用域中。 */
export function measureNativePortalRoot(scope: unknown, done: (ready: boolean) => void) {
  try {
    uni
      .createSelectorQuery()
      .in(scope)
      .select('.wd-root-portal')
      .boundingClientRect((rect) => {
        done(rect != null && rect.width > 0 && rect.height > 0)
      })
      .exec()
  } catch {
    done(false)
  }
}
