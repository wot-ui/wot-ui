/**
 * App / Web 的公开尺寸观察适配层。
 *
 * App 优先使用官方 `UniResizeObserver` 观察公开 `UniElement`；Web 在缺少 Uni 实现时
 * 使用浏览器公开 `ResizeObserver`。两者只负责“尺寸可能变化”的通知，
 * 通知里的 contentRect 一律不参与坐标计算：真正的六字段矩形始终由
 * `createSelectorQuery().boundingClientRect()` 在通知后重新读取。
 *
 * 微信小程序不支持上述 observer，由 `sensor.ts` 的局部滚动传感器分支处理；
 * 本模块在微信分支不会被组件创建。
 */

interface ResizeObserverInstance {
  observe: (target: unknown) => void
  unobserve?: (target: unknown) => void
  disconnect?: () => void
}

type ResizeObserverConstructor = new (callback: (entries?: unknown) => void) => ResizeObserverInstance

declare const UniResizeObserver: ResizeObserverConstructor | undefined

interface ResizeElementHost {
  getElementById?: (id: string) => unknown
}

declare const uni: ResizeElementHost

export type ResizeObserverMode = 'uni' | 'web'

export interface PublicResizeObserver {
  /** 实际使用的公开能力，便于诊断，不进入组件公开 API。 */
  mode: ResizeObserverMode
  /** 断开观察；重复调用安全。 */
  disconnect: () => void
}

/**
 * 解析模板 ref：
 * - 原生端通常是 UniElement；
 * - Web 端组件实例可能带 `$el`，优先取真实节点；
 * - 缺失或非对象返回 null。
 */
export function resolveResizeObserverTarget(value: unknown): unknown | null {
  if (!value || typeof value !== 'object') return null
  const element = (value as { $el?: unknown }).$el
  if (element && typeof element === 'object') return element
  return value
}

/** 公开 `uni.getElementById` 作为模板 ref 不可用时的 App/Web 回退目标。 */
function resolveElementById(id: string | undefined): unknown | null {
  if (!id) return null
  try {
    if (typeof uni === 'undefined' || typeof uni.getElementById !== 'function') return null
    const element = uni.getElementById(id)
    return element && typeof element === 'object' ? element : null
  } catch {
    return null
  }
}

function safeDisconnect(observer: ResizeObserverInstance) {
  try {
    if (typeof observer.disconnect === 'function') observer.disconnect()
  } catch {
    // 断开失败不阻断卸载流程。
  }
}

function connect(observer: ResizeObserverInstance, target: unknown): boolean {
  try {
    observer.observe(target)
    return true
  } catch {
    safeDisconnect(observer)
    return false
  }
}

/**
 * 创建公开尺寸 observer。
 * 顺序固定为 App 的 `UniResizeObserver` -> Web 的 `ResizeObserver`，
 * 每个实现先尝试模板 ref，再尝试按容器 id 调用公开 `uni.getElementById`。
 * 都不可用或 observe 失败时返回 null，由组件保留首次测量/页面恢复路径，
 * 不改成高频轮询。
 */
export function createPublicResizeObserver(target: unknown, onNotify: () => void, id?: string): PublicResizeObserver | null {
  const direct = resolveResizeObserverTarget(target)
  const byId = resolveElementById(id)
  const targets: unknown[] = []
  if (direct) targets.push(direct)
  if (byId && byId !== direct) targets.push(byId)
  if (targets.length === 0) return null

  if (typeof UniResizeObserver !== 'undefined' && UniResizeObserver) {
    for (const element of targets) {
      try {
        const observer = new UniResizeObserver(() => onNotify())
        if (connect(observer, element)) {
          return { mode: 'uni', disconnect: () => safeDisconnect(observer) }
        }
      } catch {
        // 继续尝试下一个目标或 Web 公开实现。
      }
    }
  }

  if (typeof ResizeObserver !== 'undefined' && ResizeObserver) {
    for (const element of targets) {
      try {
        // DOM ResizeObserver 的 observe 只接受 Element；适配层内部统一按 unknown 目标处理。
        const observer = new ResizeObserver(() => onNotify()) as unknown as ResizeObserverInstance
        if (connect(observer, element)) {
          return { mode: 'web', disconnect: () => safeDisconnect(observer) }
        }
      } catch {
        // 能力不可用。
      }
    }
  }

  return null
}
