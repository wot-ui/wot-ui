/** 仅用公开的播放器上下文，禁止页面栈顶查询和私有实例读取。 */
export interface PreviewVideoContext {
  pause(): void | Promise<void>
  stop(): void | Promise<void>
  requestFullScreen(options: { direction: number }): void | Promise<void>
  exitFullScreen(): void | Promise<void>
}
let nextId = 0
export function createPreviewVideoId() {
  return `wd-video-preview-x-${++nextId}`
}
export function createPreviewVideoContext(id: string, scope: unknown, element?: unknown): PreviewVideoContext | undefined {
  const api = uni as unknown as { createVideoContext?: (id: string, scope: unknown) => PreviewVideoContext }
  const context = api.createVideoContext?.(id, scope)
  if (context) return context
  // Vapor 外移后的 video 可能无法按组件作用域查询；使用模板引用的公开播放器方法。
  const player = element as Partial<PreviewVideoContext> | null | undefined
  if (
    player &&
    typeof player.pause === 'function' &&
    typeof player.stop === 'function' &&
    typeof player.requestFullScreen === 'function' &&
    typeof player.exitFullScreen === 'function'
  )
    return player as PreviewVideoContext
  return undefined
}
