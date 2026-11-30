import { nextTick, onScopeDispose, shallowRef } from 'vue'

interface SnapshotElement {
  takeSnapshot?: (options: { type: 'file'; format: 'png'; success: (result: { tempFilePath: string }) => void; fail: () => void }) => void
}

/** 大视口无法同时容纳两端月份时，只暂存一张视口截图，不缓存历史日期节点。 */
export function useCalendarScrollCover() {
  const viewport = shallowRef<SnapshotElement | null>(null)
  const source = shallowRef('')
  const ready = shallowRef(false)
  let version = 0
  let target = 0
  let arrived = false
  let frame: number | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  let resolveCapture: ((value: boolean) => void) | undefined
  function remove(path: string) {
    if (!path || typeof uni === 'undefined') return
    try {
      const api = uni as unknown as { getFileSystemManager?: () => { unlink: (options: { filePath: string; fail: () => void }) => void } }
      api.getFileSystemManager?.().unlink({ filePath: path, fail: () => {} })
    } catch {
      // 缓存目录的文件删除失败不影响定位，平台仍可回收临时文件。
    }
  }
  function cancel() {
    version++
    if (frame !== undefined) cancelAnimationFrame(frame)
    if (timer !== undefined) clearTimeout(timer)
    frame = undefined
    timer = undefined
    resolveCapture?.(false)
    resolveCapture = undefined
    const previous = source.value
    source.value = ''
    ready.value = false
    arrived = false
    if (previous) void nextTick(() => remove(previous))
  }
  async function capture(top: number): Promise<boolean> {
    cancel()
    const current = version
    await nextTick()
    if (current !== version || !viewport.value?.takeSnapshot) return false
    target = top
    return new Promise<boolean>((resolve) => {
      resolveCapture = resolve
      // API/图片异常只降级定位，不能永久遮挡或阻止后续交互。
      timer = setTimeout(cancel, 2000)
      try {
        viewport.value!.takeSnapshot!({
          type: 'file',
          format: 'png',
          success: ({ tempFilePath }) => {
            if (current !== version) {
              remove(tempFilePath)
              return
            }
            source.value = tempFilePath
          },
          fail: () => {
            if (current === version) cancel()
          }
        })
      } catch {
        cancel()
      }
    })
  }
  async function loaded() {
    if (!source.value || !resolveCapture) return
    const current = version
    ready.value = true
    await nextTick()
    if (current !== version) return
    frame = requestAnimationFrame(() => {
      if (current !== version) return
      frame = requestAnimationFrame(() => {
        if (current !== version) return
        frame = undefined
        resolveCapture?.(true)
        resolveCapture = undefined
      })
    })
  }
  function observe(top: number, nativeMaximum?: number) {
    const destination = nativeMaximum !== undefined && Number.isFinite(nativeMaximum) ? Math.min(target, Math.max(0, nativeMaximum)) : target
    if (!ready.value || resolveCapture) return
    arrived = Math.abs(top - destination) < 1
    if (!arrived || frame !== undefined) return
    const current = version
    frame = requestAnimationFrame(() => {
      if (current !== version) return
      frame = requestAnimationFrame(() => {
        if (current !== version) return
        frame = undefined
        if (arrived) cancel()
      })
    })
  }
  onScopeDispose(cancel)
  return { viewport, source, ready, capture, loaded, observe, cancel }
}
