import { inject, provide, ref, onScopeDispose, type Ref } from 'vue'
import type { ImagePreview, ImagePreviewOptions } from './types'

export const defaultOptions: ImagePreviewOptions = {
  images: [],
  startPosition: 0,
  showIndex: true,
  loop: true,
  closeable: true,
  closeIcon: 'close',
  closeIconPosition: 'top-right',
  closeOnClick: true,
  showMenuByLongpress: true,
  show: false,
  zIndex: 1000
}
export const getImagePreviewOptionKey = (selector: string) => '__WOT_X_IMAGE_PREVIEW__' + selector

/** 页面 setup 提供选项；子组件/后代复用最近的 provider，不使用全局可变预览状态。 */
export function useImagePreview(selector = ''): ImagePreview {
  const key = getImagePreviewOptionKey(selector)
  const inherited = inject<Ref<ImagePreviewOptions> | null>(key, null)
  const state = inherited ?? ref<ImagePreviewOptions>({ ...defaultOptions })
  if (!inherited) provide(key, state)
  let disposed = false
  onScopeDispose(() => {
    disposed = true
  })
  return {
    previewImage(options: ImagePreviewOptions | string[]) {
      if (disposed) return
      const input = Array.isArray(options) ? { images: [...options] } : options
      state.value = {
        ...defaultOptions,
        ...Object.fromEntries(Object.entries(input).filter(([, value]) => value !== undefined)),
        show: true
      } as ImagePreviewOptions
    },
    closeImagePreview() {
      if (!disposed) state.value = { ...state.value, show: false }
    }
  }
}

export function getImageUrl(image: string | { url?: string; value?: string }): string {
  return typeof image === 'string' ? image : image.url ?? image.value ?? ''
}
