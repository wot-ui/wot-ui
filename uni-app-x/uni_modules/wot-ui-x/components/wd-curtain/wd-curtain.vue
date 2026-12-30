<template>
  <wd-popup
    :model-value="innerValue"
    transition="zoom-in"
    position="center"
    :close-on-click-modal="props.closeOnClickModal"
    :hide-when-close="props.hideWhenClose"
    :z-index="props.zIndex"
    :root-portal="props.rootPortal"
    :custom-class="popupClass"
    :custom-style="popupStyle"
    @update:model-value="handlePopupUpdate"
    @before-enter="emit('beforeenter')"
    @enter="emit('enter')"
    @after-enter="emit('afterenter')"
    @before-leave="emit('beforeleave')"
    @leave="emit('leave')"
    @after-leave="handleAfterLeave"
    @close="close"
    @click-modal="emit('click-modal')"
  >
    <view class="wd-curtain">
      <view class="wd-curtain__content" :style="contentStyle">
        <!-- 图片外侧的关闭按钮占用真实布局高度；按钮是 image 的兄弟节点，不是 image 的子节点。 -->
        <view v-if="showTopRow" class="wd-curtain__close-row" :style="closeRowStyle">
          <wd-icon
            name="close-circle"
            :size="closeSize"
            :color="closeColor"
            :custom-class="defaultCloseClass"
            :custom-style="props.customCloseStyle"
            @click="close"
          />
        </view>
        <view class="wd-curtain__image-wrap" :style="imageWrapStyle">
          <!-- #ifdef MP-WEIXIN -->
          <image
            v-for="request in imageRequests"
            :key="request.id"
            :class="imageClass"
            :style="imageStyle"
            :src="request.src"
            :show-menu-by-longpress="props.showMenuByLongpress"
            @click="handleImageClick"
            @error="handleImageError(request.id)"
            @load="handleImageLoad($event, request.id)"
          />
          <!-- #endif -->
          <!-- #ifndef MP-WEIXIN -->
          <image
            v-for="request in imageRequests"
            :key="request.id"
            :class="imageClass"
            :style="imageStyle"
            :src="request.src"
            @click="handleImageClick"
            @error="handleImageError(request.id)"
            @load="handleImageLoad($event, request.id)"
          />
          <!-- #endif -->
          <view v-if="showInsetClose" :class="insetClass" :style="insetStyle">
            <wd-icon
              name="close-circle"
              :size="closeSize"
              :color="closeColor"
              :custom-class="defaultCloseClass"
              :custom-style="props.customCloseStyle"
              @click="close"
            />
          </view>
        </view>
        <view v-if="showBottomRow" class="wd-curtain__close-row" :style="closeRowStyle">
          <wd-icon
            name="close-circle"
            :size="closeSize"
            :color="closeColor"
            :custom-class="defaultCloseClass"
            :custom-style="props.customCloseStyle"
            @click="close"
          />
        </view>
        <!-- 旧版 close slot 替换默认按钮且不接收作用域参数；自定义内容由使用方自行定位。 -->
        <slot v-if="hasCustomClose" name="close" />
      </view>
    </view>
  </wd-popup>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useSlots, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdPopup from '../wd-popup/wd-popup.vue'
import { curtainProps } from './types'
import { DEFAULT_IMAGE_SCALE, resolveImageScale, resolveImageStyle, type CurtainImageDetail } from './image-size'
import { getStyleValue, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCurtainTheme } from '../../styles/generated/theme-web-curtain.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { curtainTheme } from './theme.generated'

defineOptions({ name: 'wd-curtain', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(curtainProps)
const emit = defineEmits<{
  beforeenter: []
  enter: []
  afterenter: []
  beforeleave: []
  leave: []
  afterleave: []
  close: []
  closed: []
  'click-modal': []
  load: []
  error: []
  click: []
  'update:modelValue': [value: boolean]
}>()

const slots = useSlots()
const hasCustomClose = computed(() => !!slots.close)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCurtainTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCurtainTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(curtainTheme, tokens)
const closeSize = computed(() => getStyleValue(props.customCloseStyle, 'font-size') || tokens.value['curtain-content-close-size'])
const closeColor = computed(() => getStyleValue(props.customCloseStyle, 'color') || tokens.value['curtain-content-close-color'])

/**
 * 旧版内部值：初始取 `modelValue || value`，之后两个 prop 的 watch 各自覆盖。
 * 两者同时传入时不做优先级合并，保留“最后一次变更生效”的真实语义。
 */
const innerValue = ref<boolean>(props.modelValue || props.value)
watch(
  () => props.modelValue,
  (value) => {
    innerValue.value = value
  }
)
watch(
  () => props.value,
  (value) => {
    innerValue.value = value
  }
)
watch(innerValue, (value) => {
  emit('update:modelValue', value)
  if (!value) emit('close')
})

/** 图片比例；src 变化时回到初始值，避免上一张图的宽高比污染新图。 */
const imageScale = ref<number>(DEFAULT_IMAGE_SCALE)
// 每次换图创建独立请求快照；迟到的旧原生事件不能更新新图比例。
let imageRequestId = 0
const imageRequests = ref([{ id: imageRequestId, src: props.src }])
let active = true
onBeforeUnmount(() => {
  active = false
})
watch(
  () => props.src,
  () => {
    imageScale.value = DEFAULT_IMAGE_SCALE
    imageRequests.value = [{ id: ++imageRequestId, src: props.src }]
  },
  { flush: 'sync' }
)

/** 图片圆角由 SCSS Token 承载；未启用时按当前主题值内联，宽高仍由 props 决定。 */
const imageClass = computed(() => ['wd-curtain__image', theme.class('content-radius').value])
const imageStyle = computed(() => {
  const size = resolveImageStyle(props.width, imageScale.value)
  return styleToString(theme.style('content-radius', { fallback: tokens.value['curtain-content-radius'] }).value) + size
})
const imageWrapStyle = styleToString({
  position: 'relative',
  display: 'flex',
  'flex-direction': 'row',
  'align-items': 'center',
  'justify-content': 'center'
})
const contentStyle = styleToString({
  position: 'relative',
  display: 'flex',
  'flex-direction': 'column',
  'align-items': 'center'
})
const popupStyle = computed(() => {
  // 旧版用 :deep 让弹层透明、不裁剪；x 通过公开 customStyle 覆盖 Popup 面板样式。
  return `background-color:transparent;padding:0px;overflow:visible;box-sizing:border-box;${props.customStyle}`
})
const popupClass = computed(() => (props.customClass ? `wd-curtain ${props.customClass}` : 'wd-curtain'))
const defaultCloseClass = computed(() => (props.customCloseClass ? `wd-curtain__close ${props.customCloseClass}` : 'wd-curtain__close'))

const isTop = computed(() => props.closePosition === 'top' || props.closePosition === 'top-left' || props.closePosition === 'top-right')
const isBottom = computed(() => props.closePosition === 'bottom' || props.closePosition === 'bottom-left' || props.closePosition === 'bottom-right')
const isInset = computed(() => props.closePosition === 'inset')
/** 自定义 close slot 替换默认按钮，不再由组件追加外侧占位或定位。 */
const showTopRow = computed(() => isTop.value && !hasCustomClose.value)
const showBottomRow = computed(() => isBottom.value && !hasCustomClose.value)
const showInsetClose = computed(() => isInset.value && !hasCustomClose.value)

const closeAlign = computed(() => {
  if (props.closePosition === 'top-left' || props.closePosition === 'bottom-left') return 'flex-start'
  if (props.closePosition === 'top-right' || props.closePosition === 'bottom-right') return 'flex-end'
  return 'center'
})
const curtainCloseRowLength = computed(() => {
  const size = Number.parseFloat(closeSize.value)
  const inset = Number.parseFloat(tokens.value['curtain-content-close-inset'])
  const total = (Number.isFinite(size) ? size : 32) + (Number.isFinite(inset) ? inset : 16)
  return `${total}px`
})
const closeRowStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-self': 'stretch',
    'box-sizing': 'border-box',
    height: curtainCloseRowLength.value,
    // 与旧几何一致：行高 48px，图标 32px，靠图片一侧留 16px 间隙。
    'align-items': isTop.value ? 'flex-start' : 'flex-end',
    'justify-content': closeAlign.value
  })
)
/** 内嵌关闭按钮的偏移由 SCSS Token 承载，逻辑层按同一令牌回退具体值。 */
const insetClass = computed(() => ['wd-curtain__inset', theme.class('inset-top').value])
const insetStyle = computed(() =>
  styleToString({
    position: 'absolute',
    ...theme.style('inset-top', { fallback: tokens.value['curtain-content-close-inset'] }).value,
    ...theme.style('inset-right', { fallback: tokens.value['curtain-content-close-inset'] }).value,
    display: 'flex',
    'flex-direction': 'row'
  })
)

function handlePopupUpdate(value: boolean) {
  innerValue.value = value
}
function handleAfterLeave() {
  emit('afterleave')
  emit('closed')
}
/** 只通过内部状态请求关闭，不写 props；重复调用不会产生第二个 close。 */
function close() {
  innerValue.value = false
}
function handleImageLoad(event: unknown, requestId: number) {
  if (!active || requestId !== imageRequestId) return
  const detail = (event as { detail?: CurtainImageDetail } | null | undefined)?.detail
  imageScale.value = resolveImageScale(detail, imageScale.value)
  emit('load')
}
function handleImageError(requestId: number) {
  if (!active || requestId !== imageRequestId) return
  emit('error')
}
/** 旧顺序：先 navigateTo，再 click，最后按 closeOnClick 关闭；默认关闭按钮不触发这三步。 */
function handleImageClick() {
  if (props.to) {
    uni.navigateTo({
      url: props.to
    })
  }
  emit('click')
  if (props.closeOnClick) close()
}
</script>

<style lang="scss">
@use './index.scss';
</style>
