import { computed, ref } from 'vue'
import type { SwiperItem } from '../../uni_modules/wot-ui-x/components/wd-swiper/types'

/**
 * Swiper 演示页状态。
 * 数据、初值与旧 src/subPages/swiper/Index.vue 保持一致；远端图片/视频地址原样保留，不做下载代理。
 */

/** 旧 Demo 的 5 张轮播图。 */
export const SWIPER_LIST: string[] = [
  'https://wot-ui.cn/assets/redpanda.jpg',
  'https://wot-ui.cn/assets/capybara.jpg',
  'https://wot-ui.cn/assets/panda.jpg',
  'https://wot-ui.cn/assets/moon.jpg',
  'https://wot-ui.cn/assets/meng.jpg'
]

/** 旧 Demo 指定的 valueKey / textKey 数据。 */
export const CUSTOM_SWIPER_LIST: Array<SwiperItem & { url: string; title: string }> = [
  { url: 'https://wot-ui.cn/assets/redpanda.jpg', title: '小熊猫！' },
  { url: 'https://wot-ui.cn/assets/capybara.jpg', title: '卡！皮！巴！拉！' },
  { url: 'https://wot-ui.cn/assets/panda.jpg', title: '大熊猫！' },
  { url: 'https://wot-ui.cn/assets/moon.jpg', title: '诗画中国！' }
]

/** 旧 Demo 的 3 个远端视频 + 1 张图片，用于视频/图片混合识别。 */
export const VIDEO_LIST: string[] = [
  'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_115503.mp4',
  'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_150752.mp4',
  'https://unpkg.com/wot-design-uni-assets@1.0.3/VID_155516.mp4',
  'https://wot-ui.cn/assets/moon.jpg'
]

/** 旧版视频示例只在微信/H5/钉钉条件编译；uni-app x 三端均展示，这里明确标注扩展。 */
export const VIDEO_SCOPE_NOTE =
  '旧版视频示例仅对 MP-WEIXIN / H5 / MP-DINGTALK 条件编译；uni-app x 的 Web、微信小程序与 App 均渲染本区，属于较旧版的扩展。远端视频是否可播放仍取决于网络与平台编解码支持。'

export const VIDEO_LIFECYCLE_NOTE =
  '验证要点：仅活动项在挂载/切换后发出 play 请求；以实际 play/pause/ended/error 事件更新状态，play() 调用本身不代表播放成功。stop-previous-video=false 时上一个视频在挂载期间继续播放；页面隐藏或卸载仍会停止并释放视频上下文。H5 浏览器可能因自动播放策略拒绝无手势的 play()，此时画面保持暂停并记录错误观感，不伪造为播放成功。'

/** 默认插槽只替换媒体与标题，示例按旧版把字符串项直接交给 image。 */
export function slotImageSource(item: string | SwiperItem): string {
  return typeof item === 'string' ? item : String(item.value ?? '')
}

export interface SwiperChangePayload {
  current: number
  source: string
}

/** 创建页面状态；每个 current 与旧 Demo 的初值一一对应。 */
export function createSwiperDemo() {
  const current = ref(0)
  const current1 = ref(1)
  const current2 = ref(2)
  const current3 = ref(3)
  const current4 = ref(4)
  const current5 = ref(0)
  const current6 = ref(0)
  const current7 = ref(0)
  const current8 = ref(0)
  const current9 = ref(0)
  const isLoop = ref(false)

  const videoAutoplay = ref(true)
  const stopPreviousVideo = ref(true)
  const videoCurrent = ref(0)
  const videoEvent = ref('尚未切换')

  const current8Text = computed(() => String(current8.value))
  const videoCurrentText = computed(() => String(videoCurrent.value))

  function handlePrev() {
    current8.value--
  }

  function handleNext() {
    current8.value++
  }

  function handleVideoChange(payload: SwiperChangePayload) {
    videoCurrent.value = payload.current
    videoEvent.value = `${payload.source || 'programmatic'} → ${payload.current}`
  }

  return {
    current,
    current1,
    current2,
    current3,
    current4,
    current5,
    current6,
    current7,
    current8,
    current9,
    current8Text,
    isLoop,
    videoAutoplay,
    stopPreviousVideo,
    videoCurrent,
    videoCurrentText,
    videoEvent,
    handlePrev,
    handleNext,
    handleVideoChange
  }
}
