/**
 * 每个 Swiper 实例分配独立 id 前缀，保证同页多实例的 video id 不互相命中。
 * 只在组件内部使用，不进入公共 API，也不读取实例私有字段。
 */
let nextSwiperId = 0

export function createSwiperId(): string {
  return `wd-swiper-x-${++nextSwiperId}`
}

/** video 元素 id 由 Swiper 实例前缀与当前索引组成。 */
export function createVideoElementId(swiperId: string, index: number): string {
  return `${swiperId}-video-${index}`
}
