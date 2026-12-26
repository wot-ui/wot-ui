<template>
  <view :class="rootClass" :id="slideVerifyId" :style="rootStyle">
    <view v-if="!isPass" class="wd-slide-verify__text" :style="promptStyle">
      <text v-if="isDragging && slideText" :class="promptClass">{{ slideText }}</text>
      <slot v-else name="text">
        <text :class="promptClass">{{ slideVerifyText }}</text>
      </slot>
    </view>
    <!-- 滑过区域，包含滑块 -->
    <view class="wd-slide-verify__track" :style="trackStyle">
      <view v-if="isPass" class="wd-slide-verify__track-text">
        <slot name="success-text">
          {{ slideVerifySuccessText }}
        </slot>
      </view>
      <!-- 滑块 -->
      <view
        class="wd-slide-verify__button"
        @touchstart.prevent="onTouchStart"
        @touchmove.prevent="onTouchMove"
        @touchend="onTouchEnd"
        @touchcancel="onTouchCancel"
      >
        <slot v-if="isPass" name="success-icon">
          <wd-icon
            custom-class="wd-slide-verify__button-icon wd-slide-verify__button-icon--success"
            :name="successIcon"
            :size="successIconSize"
            :class-prefix="iconPrefix"
            :css-icon="cssIcon"
          />
        </slot>

        <slot v-else name="icon">
          <wd-icon custom-class="wd-slide-verify__button-icon" :name="icon" :size="iconSize" :class-prefix="iconPrefix" :css-icon="cssIcon" />
        </slot>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-slide-verify',
  options: {
    addGlobalClass: true,
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, getCurrentInstance, type CSSProperties } from 'vue'
import wdIcon from '../wd-icon/wd-icon.vue'
import { slideVerifyProps, type SlideVerifyEmits, type SlideVerifyExpose } from './types'
import { useTranslate } from '../../composables/useTranslate'
import { objToStyle, isDef, getRect, uuid } from '../../common/util'

const props = defineProps(slideVerifyProps)
const emit = defineEmits<SlideVerifyEmits>()

const slideVerifyId = ref<string>(`wd-slide-verify-${uuid()}`)

const { proxy } = getCurrentInstance()!

let activeIdentifier: number | null = null
let startX = 0
const { translate } = useTranslate('slideVerify')

const slideVerifyText = computed(() => {
  return isDef(props.text) && props.text !== '' ? props.text : translate('text')
})

const slideVerifySuccessText = computed(() => {
  return isDef(props.successText) && props.successText !== '' ? props.successText : translate('successText')
})

const rootClass = computed(() => {
  return [
    'wd-slide-verify',
    {
      'is-disabled': props.disabled,
      'is-success': isPass.value,
      'is-dragging': isDragging.value
    },
    props.customClass
  ]
})

const rootStyle = computed(() => {
  const style: CSSProperties = {}
  if (isDef(props.backgroundColor)) {
    style.background = props.backgroundColor
  }
  return `${objToStyle(style)}${props.customStyle}`
})

const trackStyle = computed(() => {
  const style: CSSProperties = {
    width: `${currentPosition.value + containerHeight.value}px`,
    transition: isResetting.value ? 'all 0.3s ease' : 'none'
  }
  if (isDef(props.activeBackgroundColor)) {
    style.background = props.activeBackgroundColor
  }
  if (currentPosition.value === 0) {
    style.background = 'transparent'
  }
  return objToStyle(style)
})

const containerWidth = ref<number>(0)
const containerHeight = ref<number>(0)

const init = async () => {
  try {
    const rect = await getRect(`#${slideVerifyId.value}`, false, proxy)
    containerWidth.value = rect.width || 0
    containerHeight.value = rect.height || 0
  } catch (e) {
    containerWidth.value = 0
    containerHeight.value = 0
  }
}

onMounted(async () => {
  await init()
})

// 最大位置，基于实测容器宽高计算
const maxPosition = computed(() => {
  const { value: w } = containerWidth
  const { value: h } = containerHeight
  if (w <= 0 || h <= 0) return 0
  return Math.max(0, w - h)
})

// 完成状态判断
const isComplete = computed(() => {
  const distance = Math.abs(maxPosition.value - currentPosition.value)
  // 有限容差覆盖全程时，轻触或拖回起点仍不能通过。
  const validPosition = currentPosition.value > 0 || props.tolerance === Number.POSITIVE_INFINITY
  return maxPosition.value > 0 && validPosition && distance <= props.tolerance
})

// 位置状态
const currentPosition = ref<number>(0)
const startPosition = ref<number>(0)
// 成功状态
const isPass = ref<boolean>(false)
// 拖动状态
const isDragging = ref<boolean>(false)
// 回弹
const isResetting = ref(false)

// 拖动时在滑块较宽的一侧显示提示，避免文字被滑块遮挡。
const isPromptOnTrack = computed(() => isDragging.value && currentPosition.value > maxPosition.value / 2)
const promptClass = computed(() => (isPromptOnTrack.value ? 'wd-slide-verify__text-inner is-active' : 'wd-slide-verify__text-inner'))
const promptStyle = computed(() => {
  if (!isDragging.value) return ''
  return isPromptOnTrack.value ? `left:0;width:${currentPosition.value}px;` : `left:${currentPosition.value + containerHeight.value}px;right:0;`
})

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))
const updatePosition = (position: number) => {
  // 限制位置在允许范围内
  currentPosition.value = clamp(position, 0, maxPosition.value)
}

const isDisabled = computed(() => props.disabled || isPass.value)
const onTouchStart = (event: TouchEvent): void => {
  if (isDisabled.value || isDragging.value) return

  const point = event.changedTouches?.[0] ?? event.touches?.[0]
  if (!point || !Number.isFinite(point.clientX)) return
  clearResetTimer()
  activeIdentifier = Number.isFinite(point.identifier) ? point.identifier : null
  startX = point.clientX
  startPosition.value = currentPosition.value
  isDragging.value = true
}

const onTouchMove = (event: TouchEvent): void => {
  if (isDisabled.value || !isDragging.value) return

  const points = event.touches?.length ? event.touches : event.changedTouches
  for (let i = 0; i < points?.length; i++) {
    const point = points[i]
    if (!Number.isFinite(point.clientX)) continue
    if (activeIdentifier !== null && point.identifier !== activeIdentifier) continue
    updatePosition(startPosition.value + (point.clientX - startX))
    break
  }
}
// 控制回弹
const timer = ref<ReturnType<typeof setTimeout> | null>(null)

// 迟到的旧触点事件可能不带剩余触点列表，优先按本次变化的 identifier 判断。
function isActiveTouchReleased(event: TouchEvent): boolean {
  if (activeIdentifier === null) return true
  let hasIdentifier = false
  for (let i = 0; i < event.changedTouches?.length; i++) {
    const id = event.changedTouches[i].identifier
    if (id === activeIdentifier) return true
    if (Number.isFinite(id)) hasIdentifier = true
  }
  if (hasIdentifier) return false
  for (let i = 0; i < event.touches?.length; i++) {
    if (event.touches[i].identifier === activeIdentifier) return false
  }
  return true
}

function onTouchCancel(event: TouchEvent) {
  if (isDragging.value && isActiveTouchReleased(event)) cancelDrag()
}

const onTouchEnd = (event: TouchEvent): void => {
  if (isDisabled.value || !isDragging.value || !isActiveTouchReleased(event)) return
  activeIdentifier = null
  isDragging.value = false

  if (isComplete.value) {
    // 完成
    updatePosition(maxPosition.value)
    isPass.value = true
    emit('success')
  } else {
    reset()
    emit('fail')
  }
}

function cancelDrag() {
  if (isDragging.value) reset()
}

watch(
  () => props.disabled,
  (disabled) => {
    if (disabled) cancelDrag()
  }
)

function clearResetTimer() {
  if (timer.value !== null) {
    clearTimeout(timer.value)
    timer.value = null
  }
  isResetting.value = false
}

onBeforeUnmount(clearResetTimer)

/**
 * 重置验证组件到初始状态
 */
function reset() {
  activeIdentifier = null
  clearResetTimer()
  isResetting.value = true
  currentPosition.value = 0
  startPosition.value = 0
  isPass.value = false
  isDragging.value = false
  timer.value = setTimeout(() => {
    timer.value = null
    isResetting.value = false
  }, 300)
}

defineExpose<SlideVerifyExpose>({ reset, init })
</script>

<style lang="scss">
@use './index.scss';
</style>
