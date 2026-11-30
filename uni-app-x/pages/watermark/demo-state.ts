import { ref } from 'vue'

/**
 * Watermark Demo 的初值与交互状态，逐项对应旧
 * `src/subPages/watermark/Index.vue`：
 * - 七个 Switch：true/false/true/false/true/false/true；
 * - 七个 Checkbox：默认选中 1、2；
 * - 七个 Radio：默认选中 1；
 * - 全局水印默认关闭，类型 text，布局 grid。
 */

export const WATERMARK_MULTI_LINE_CONTENT = '多行文字水印测试自动换行效果展示，这是一段很长的文本'
/** 旧页图片水印地址；远程 SVG 在目标 Canvas 的支持情况以实际平台为准。 */
export const WATERMARK_IMAGE_URL = 'https://wot-ui.cn/logo.svg'

export const WATERMARK_SWITCH_TITLES = ['消息通知', '声音提醒', '震动反馈', '深色模式', '自动更新', '定位服务', '省电模式']

export const WATERMARK_CHECKBOX_LABELS = ['查看权限', '编辑权限', '删除权限', '导出数据', '分享链接', '邀请成员', '管理设置']

export const WATERMARK_RADIO_LABELS = ['简体中文', '繁体中文', 'English', '日本語', 'Français', 'Deutsch', 'Español']

export type WatermarkGlobalType = 'text' | 'image'
export type WatermarkGlobalLayout = 'grid' | 'staggered'

export function createWatermarkDemo() {
  const showGlobalWatermark = ref(false)
  const globalType = ref<WatermarkGlobalType>('text')
  const globalLayout = ref<WatermarkGlobalLayout>('grid')

  const switchVal1 = ref(true)
  const switchVal2 = ref(false)
  const switchVal3 = ref(true)
  const switchVal4 = ref(false)
  const switchVal5 = ref(true)
  const switchVal6 = ref(false)
  const switchVal7 = ref(true)

  const checkVal = ref<string[]>(['1', '2'])
  const radioVal = ref('1')

  function toggleGlobalWatermark() {
    showGlobalWatermark.value = !showGlobalWatermark.value
  }

  function toggleGlobalType() {
    globalType.value = globalType.value === 'text' ? 'image' : 'text'
  }

  function toggleGlobalLayout() {
    globalLayout.value = globalLayout.value === 'grid' ? 'staggered' : 'grid'
  }

  return {
    showGlobalWatermark,
    globalType,
    globalLayout,
    switchVal1,
    switchVal2,
    switchVal3,
    switchVal4,
    switchVal5,
    switchVal6,
    switchVal7,
    checkVal,
    radioVal,
    toggleGlobalWatermark,
    toggleGlobalType,
    toggleGlobalLayout
  }
}
