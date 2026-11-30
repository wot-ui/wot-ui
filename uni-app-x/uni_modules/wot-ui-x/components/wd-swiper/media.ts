import type { SwiperItem } from './types'

/** 显式 type 的合法值，与旧版 `['video', 'image'].includes(item.type)` 保持一致。 */
const SWIPER_ITEM_TYPES = ['video', 'image'] as const

/** 视频扩展名沿用旧版 common/util 的识别范围。 */
const VIDEO_URL_REGEX = /\.(ogm|webm|ogv|asx|m4v|mp4|mpg|mpeg|dat|asf|avi|rm|rmvb|mov|wmv|flv|mkv|video)(?=$|[?#])/i

/** 判断是否为可读取字段的资源对象；null / 数组不按对象处理。 */
export function isSwiperItemObject(item: string | SwiperItem | null | undefined): item is SwiperItem {
  return typeof item === 'object' && item !== null && !Array.isArray(item)
}

/** 旧版 isVideoUrl 的等价实现，保留扩展名白名单与查询串/锚点边界。 */
export function isVideoUrl(url: string): boolean {
  return VIDEO_URL_REGEX.test(url)
}

/** 读取资源地址：字符串直接使用，对象按 valueKey 读取。 */
export function resolveItemValue(item: string | SwiperItem | null | undefined, valueKey: string): string {
  if (isSwiperItemObject(item)) {
    const value = item[valueKey]
    return value === undefined || value === null ? '' : String(value)
  }
  return item === undefined || item === null ? '' : String(item)
}

/** 读取视频封面；非对象或未设置时返回空串。 */
export function resolveItemPoster(item: string | SwiperItem | null | undefined): string {
  if (!isSwiperItemObject(item)) return ''
  const poster = item.poster
  return poster === undefined || poster === null ? '' : String(poster)
}

/** 读取标题；与旧版 `v-if="isObj(item) && item[textKey]"` 一致，假值不渲染。 */
export function resolveItemText(item: string | SwiperItem | null | undefined, textKey: string): string {
  if (!isSwiperItemObject(item)) return ''
  const text = item[textKey]
  return text ? String(text) : ''
}

/**
 * 资源类型判定：显式 type 优先，其次按 URL 扩展名识别视频。
 * 无法识别为视频的资源仍按图片渲染，与旧版 `v-if="isVideo" / v-else` 的实际渲染一致。
 */
export function resolveMediaType(item: string | SwiperItem | null | undefined, valueKey: string): 'image' | 'video' {
  if (isSwiperItemObject(item) && item.type && SWIPER_ITEM_TYPES.includes(item.type)) {
    return item.type
  }
  return isVideoUrl(resolveItemValue(item, valueKey)) ? 'video' : 'image'
}

/** 动态列表对比签名：索引 + 类型 + 地址，用于释放失效视频上下文与重置播放态。 */
export function resolveMediaSignature(list: (string | SwiperItem)[], valueKey: string): string[] {
  return list.map((item, index) => `${index}:${resolveMediaType(item, valueKey)}:${resolveItemValue(item, valueKey)}`)
}
