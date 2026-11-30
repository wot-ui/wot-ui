/** 只依赖 VideoContext 公开的播放/暂停方法，不读取组件实例私有字段。 */
export interface SwiperVideoContext {
  play(): void
  pause(): void
}

export interface SwiperVideoContextCacheOptions {
  /** 公开组件作用域；传给 uni.createVideoContext 的第二个参数，避免落到页面顶层。 */
  scope: () => unknown
  /** 测试可替换的上下文工厂；默认使用 uni.createVideoContext。 */
  create?: (videoId: string, scope: unknown) => unknown
  /** 上下文不可用或调用失败时的诊断出口，不伪造播放成功。 */
  warn?: (message: string) => void
}

function isVideoContext(value: unknown): value is SwiperVideoContext {
  if (typeof value !== 'object' || value === null) return false
  const candidate = value as { play?: unknown; pause?: unknown }
  return typeof candidate.play === 'function' && typeof candidate.pause === 'function'
}

function defaultCreate(videoId: string, scope: unknown): unknown {
  if (typeof uni === 'undefined') return undefined
  const api = uni as unknown as {
    createVideoContext?: (id: string, component?: unknown) => unknown
  }
  if (typeof api.createVideoContext !== 'function') return undefined
  return api.createVideoContext(videoId, scope)
}

/**
 * 按索引缓存视频上下文：
 * - 同一实例同一索引只创建一次；
 * - 列表缩短、媒体类型变化、页面隐藏/卸载时释放，避免继续持有失效上下文；
 * - 创建失败只告警一次，并让调用方走“无上下文”分支，不假装 play 成功。
 */
export function createVideoContextCache(options: SwiperVideoContextCacheOptions) {
  const contexts = new Map<number, SwiperVideoContext>()
  let warned = false

  function warn(message: string) {
    if (warned) return
    warned = true
    options.warn?.(message)
  }

  function get(index: number, videoId: string): SwiperVideoContext | null {
    const cached = contexts.get(index)
    if (cached !== undefined) return cached

    const factory = options.create ?? defaultCreate
    let created: unknown
    try {
      created = factory(videoId, options.scope())
    } catch (error) {
      warn(`wd-swiper: 创建视频上下文失败（${videoId}）：${String(error)}`)
      return null
    }
    if (!isVideoContext(created)) {
      warn(`wd-swiper: 当前平台不支持 id 为 ${videoId} 的 uni.createVideoContext`)
      return null
    }
    contexts.set(index, created)
    return created
  }

  function release(index: number): void {
    contexts.delete(index)
  }

  function releaseFrom(count: number, beforeRelease?: (index: number, context: SwiperVideoContext) => void): void {
    for (const index of Array.from(contexts.keys())) {
      if (index < count) continue
      const context = contexts.get(index)
      if (context !== undefined) beforeRelease?.(index, context)
      contexts.delete(index)
    }
  }

  function clear(beforeRelease?: (index: number, context: SwiperVideoContext) => void): void {
    for (const [index, context] of Array.from(contexts.entries())) beforeRelease?.(index, context)
    contexts.clear()
  }

  return {
    get,
    release,
    releaseFrom,
    clear,
    has(index: number) {
      return contexts.has(index)
    }
  }
}
