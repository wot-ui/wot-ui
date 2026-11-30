import { computed, ref } from 'vue'
import type { FabDirection, FabPosition, FabType } from '../../uni_modules/wot-ui-x/components/wd-fab/types'

/** 旧 Demo 的选项顺序原样保留。 */
export const FAB_TYPE_OPTIONS: { value: FabType; label: string }[] = [
  { value: 'primary', label: '主要按钮' },
  { value: 'success', label: '成功按钮' },
  { value: 'warning', label: '警告按钮' },
  { value: 'danger', label: '危险按钮' },
  { value: 'info', label: '信息按钮' }
]

export const FAB_POSITION_OPTIONS: { value: FabPosition; label: string }[] = [
  { value: 'left-top', label: '左上' },
  { value: 'right-top', label: '右上' },
  { value: 'left-center', label: '左中' },
  { value: 'right-center', label: '右中' },
  { value: 'top-center', label: '上中' },
  { value: 'bottom-center', label: '下中' },
  { value: 'left-bottom', label: '左下' },
  { value: 'right-bottom', label: '右下' }
]

export const FAB_DIRECTION_OPTIONS: { value: FabDirection; label: string }[] = [
  { value: 'top', label: '向上' },
  { value: 'bottom', label: '向下' },
  { value: 'right', label: '向右' },
  { value: 'left', label: '向左' }
]

export const FAB_CUSTOM_OPTIONS = [
  { value: 'default', label: '默认样式' },
  { value: 'withText', label: '带文字按钮' },
  { value: 'plain', label: 'plain 变体' },
  { value: 'text', label: 'text 变体' }
] as const

export interface FabDemoAction {
  icon: string
  type: FabType
  message: string
}

/** 默认四菜单：图标、类型、Toast 文案与旧页一致。 */
export const FAB_DEFAULT_ACTIONS: FabDemoAction[] = [
  { icon: 'heart-fill', type: 'primary', message: '一键三连' },
  { icon: 'star', type: 'success', message: '我要收藏' },
  { icon: 'gift', type: 'danger', message: '我要投币' },
  { icon: 'thumb-up', type: 'warning', message: '我要点赞' }
]

/** plain 触发器三菜单。 */
export const FAB_PLAIN_ACTIONS: FabDemoAction[] = [
  { icon: 'settings', type: 'info', message: '设置' },
  { icon: 'share-alt', type: 'success', message: '分享' },
  { icon: 'edit', type: 'warning', message: '编辑' }
]

/** text 触发器两菜单。 */
export const FAB_TEXT_ACTIONS: FabDemoAction[] = [
  { icon: 'copy', type: 'info', message: '复制' },
  { icon: 'delete', type: 'danger', message: '删除' }
]

export type FabCustomType = (typeof FAB_CUSTOM_OPTIONS)[number]['value']
export type FabFeedback = (message: string) => void

/**
 * Demo 状态与旧页初值一致：primary / left-bottom / top / disabled=false /
 * draggable=false / active=false；plain/text 的触发器切换在本轮显式绑定。
 */
export function createFabDemo(feedback: FabFeedback) {
  const active = ref<boolean>(false)
  const active2 = ref<boolean>(false)
  const active3 = ref<boolean>(false)
  const probeA = ref<boolean>(false)
  const probeB = ref<boolean>(false)
  const type = ref<FabType>('primary')
  const position = ref<FabPosition>('left-bottom')
  const direction = ref<FabDirection>('top')
  const disabled = ref<boolean>(false)
  const draggable = ref<boolean>(false)
  const customType = ref<FabCustomType>('default')

  const useTriggerSlot = computed(() => customType.value === 'withText')
  const useVariantSlot = computed(() => customType.value === 'plain')
  const useTextSlot = computed(() => customType.value === 'text')

  function toggleActive() {
    active.value = !active.value
  }

  /** 旧 plain trigger 未绑定切换，点击无效；这里显式接线，组件本身仍不自动 toggle。 */
  function togglePlain() {
    active2.value = !active2.value
  }

  /** 旧 text trigger 同样未绑定切换；显式接线并保留 Fab 的 slot 契约。 */
  function toggleText() {
    active3.value = !active3.value
  }

  function handleCustomClick() {
    feedback('分享给朋友')
  }

  function showMessage(message: string) {
    feedback(message)
  }

  return {
    active,
    active2,
    active3,
    probeA,
    probeB,
    type,
    position,
    direction,
    disabled,
    draggable,
    customType,
    useTriggerSlot,
    useVariantSlot,
    useTextSlot,
    toggleActive,
    togglePlain,
    toggleText,
    handleCustomClick,
    showMessage
  }
}
