import { inject, provide, ref, onScopeDispose, type Ref } from 'vue'
import type { VideoPreview, VideoPreviewOptions } from './types'

export const defaultOptions: VideoPreviewOptions = { url: '', poster: '', title: '', show: false, zIndex: 1000 }
export const getVideoPreviewOptionKey = (selector: string) => '__WOT_X_VIDEO_PREVIEW__' + selector

/** 页面 setup 提供选项；子组件/后代复用最近的 provider，不使用全局可变预览状态。 */
export function useVideoPreview(selector = ''): VideoPreview {
  const key = getVideoPreviewOptionKey(selector)
  const inherited = inject<Ref<VideoPreviewOptions> | null>(key, null)
  const state = inherited ?? ref<VideoPreviewOptions>({ ...defaultOptions })
  if (!inherited) provide(key, state)
  let disposed = false
  onScopeDispose(() => {
    disposed = true
  })
  return {
    previewVideo(options: VideoPreviewOptions) {
      if (disposed) return
      const input = options
      state.value = {
        ...defaultOptions,
        ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)),
        show: true
      } as VideoPreviewOptions
    },
    closeVideoPreview() {
      if (!disposed) state.value = { ...state.value, show: false }
    }
  }
}
