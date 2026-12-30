<template>
  <view :class="['wd-progress', rootClass]" :style="rootStyle">
    <view class="wd-progress__outer" :style="outerStyle">
      <!-- 内置文案：文字/图标随填充条一起定位，0% 时由零态底色承载，不能被 0 宽裁掉 -->
      <view class="wd-progress__inner" :style="innerStyle">
        <template v-if="isInner">
          <text v-if="!props.hideText" :class="innerLabelClass" :style="innerLabelStyle">{{ labelText }}</text>
          <view v-else-if="props.status" :class="innerIconClass" :style="innerIconStyle">
            <wd-icon :name="iconName" :size="iconSize" :color="iconColor" />
          </view>
        </template>
      </view>
    </view>
    <!-- 外置文案：位于轨道右侧；旧版 outer 的 align 不改变位置，这里同样不新增布局语义 -->
    <template v-if="props.percentPosition.type === 'outer'">
      <text v-if="!props.hideText" class="wd-progress__label" :style="outerLabelStyle">{{ labelText }}</text>
      <view v-else-if="props.status" class="wd-progress__icon" :style="outerIconStyle">
        <wd-icon :name="iconName" :size="iconSize" :color="iconColor" />
      </view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { progressProps, type ProgressColor } from './types'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebProgressTheme } from '../../styles/generated/theme-web-progress.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground, componentBoxSides, componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { progressTheme } from './theme.generated'

defineOptions({ name: 'wd-progress', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(progressProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebProgressTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebProgressTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(progressTheme, tokens)
// 轨道背景沿用旧背景入口，保留其准入与主题回退。
const trackColor = computed(() => componentBackground(tokens.value, 'progress-bg'))
/** 状态图标尺寸：最终落在 wd-icon 的根尺寸与字形字号上。 */
const iconSize = computed(() => componentStyleToken(tokens.value, 'progress-icon-size', 'progress.icon'))

// 填充色由阶段动画写入；为空时依次回落到内置零态、状态色、默认色，
// 与旧版“内联 background 覆盖 SCSS 状态色、无色分支不重置 displayColor”的优先级一致。
const displayColor = ref('')
// 当前渲染的填充百分比（动画中间值），文案始终显示目标值。
const displayPercentage = ref(0)
// 当前阶段宽度差，用于 transition-duration 与阶段等待时长。
const percentageDiff = ref(0)

/** 与旧库 pause() 默认时长一致（1000 / 30 ms）：先让过渡时长落到节点，再写入宽度。 */
const PAUSE_DELAY = 1000 / 30
/** 旧版在写入宽度前固定等待 50ms，让 transition-duration 先生效。 */
const STEP_DELAY = 50

let pauseTimer: ReturnType<typeof setTimeout> | null = null
let startTimer: ReturnType<typeof setTimeout> | null = null
let stageTimer: ReturnType<typeof setTimeout> | null = null
// 每次重新安排动画都自增；过期代次的回调不再写状态。
let animationGeneration = 0
let isUnmounted = false

const isInner = computed(() => props.percentPosition.type === 'inner')
const isZero = computed(() => props.percentage === 0)
const labelText = computed(() => `${props.percentage}%`)
const alignClass = computed(() => (props.percentPosition.align ? `is-align-${props.percentPosition.align}` : ''))
/** 填充条底色：状态色按填充节点取值。 */
const statusFillColor = computed(() => {
  switch (props.status) {
    case 'danger':
      return componentStyleToken(tokens.value, 'progress-danger-color', 'progress.fill')
    case 'success':
      return componentStyleToken(tokens.value, 'progress-success-color', 'progress.fill')
    case 'warning':
      return componentStyleToken(tokens.value, 'progress-warning-color', 'progress.fill')
    default:
      return ''
  }
})
/** 状态图标色：与填充色同源不同节点，按图标口径单独取值。 */
const statusIconColor = computed(() => {
  switch (props.status) {
    case 'danger':
      return componentStyleToken(tokens.value, 'progress-danger-color', 'progress.icon')
    case 'success':
      return componentStyleToken(tokens.value, 'progress-success-color', 'progress.icon')
    case 'warning':
      return componentStyleToken(tokens.value, 'progress-warning-color', 'progress.icon')
    default:
      return ''
  }
})

const iconName = computed(() => {
  switch (props.status) {
    case 'danger':
      return 'close-circle-fill'
    case 'success':
      return 'check-circle-fill'
    case 'warning':
      return 'exclamation-circle-fill'
    default:
      return ''
  }
})

/**
 * 状态图标颜色：内置模式始终使用内置文案色（旧版 !important 覆盖内联色），
 * 外置模式先看字符串 color，再看状态色。
 */
const iconColor = computed(() => {
  if (isInner.value) {
    return isZero.value
      ? componentStyleToken(tokens.value, 'progress-inner-zero-color', 'progress.icon')
      : componentStyleToken(tokens.value, 'progress-inner-label-color', 'progress.icon')
  }
  return typeof props.color === 'string' ? props.color : statusIconColor.value
})

const rootClass = computed(() => [
  isInner.value ? 'wd-progress--inner' : '',
  props.status ? `wd-progress--${props.status}` : '',
  isZero.value ? 'is-zero' : '',
  props.customClass
])

const rootStyle = computed(() => styleToString(theme.style('height').value) + props.customStyle)

const outerStyle = computed(() =>
  styleToString({
    // 内置文案模式固定满高，交由内联覆盖；其余模式由 `.wd-progress__outer` 的高度消费承担。
    ...(isInner.value ? { height: '100%' } : theme.style('bar-height').value),
    'background-color': trackColor.value,
    ...theme.style('track-radius').value
  })
)

const fillColor = computed(() => {
  if (displayColor.value) return displayColor.value
  if (isInner.value && isZero.value) return componentStyleToken(tokens.value, 'progress-inner-zero-bg', 'progress.fill')
  return statusFillColor.value || componentStyleToken(tokens.value, 'progress-color', 'progress.fill')
})

const innerStyle = computed(() =>
  styleToString({
    width: `${displayPercentage.value}%`,
    'background-color': fillColor.value,
    ...theme.style('fill-radius').value,
    'transition-duration': `${percentageDiff.value * props.duration * 0.001}s`,
    // 旧版用 min-width: max-content 保证 0% 零态与窄进度下的文字不被裁掉；原生端不移植该关键字，
    // 以内置文案宽度令牌同源的 n-34 作为最小宽度兜底，视觉差异待目标验收。
    ...(isInner.value ? { 'min-width': componentStyleToken(tokens.value, 'progress-label-width', 'progress.fill') } : {})
  })
)

const innerLabelClass = computed(() => ['wd-progress__label', 'wd-progress__label--inner', alignClass.value])
const innerIconClass = computed(() => ['wd-progress__icon', alignClass.value])
const innerLabelStyle = computed(() =>
  styleToString({
    color: isZero.value
      ? componentStyleToken(tokens.value, 'progress-inner-zero-color', 'progress.inner-label')
      : componentStyleToken(tokens.value, 'progress-inner-label-color', 'progress.inner-label'),
    ...theme.style('inner-label-font-size').value,
    ...theme.style('inner-label-line-height').value,
    ...componentBoxSides(componentStyleToken(tokens.value, 'progress-inner-padding', 'progress.inner-label'), 'padding')
  })
)
// 内置图标沿用旧版 label 规则的内边距，保证与文字模式同一水平起点。
const innerIconStyle = computed(() =>
  styleToString({
    ...componentBoxSides(componentStyleToken(tokens.value, 'progress-inner-padding', 'progress.inner-icon'), 'padding')
  })
)
const outerLabelStyle = computed(() =>
  styleToString({
    ...theme.style('outer-label-color').value,
    ...theme.style('outer-label-font-size').value,
    ...theme.style('outer-label-line-height').value,
    width: componentStyleToken(tokens.value, 'progress-label-width', 'progress.outer-label'),
    'margin-left': componentStyleToken(tokens.value, 'progress-label-margin-left', 'progress.outer-label')
  })
)
const outerIconStyle = computed(() =>
  styleToString({ 'margin-left': componentStyleToken(tokens.value, 'progress-label-margin-left', 'progress.outer-icon') })
)

/** 清理全部待执行任务，避免新旧动画叠加。 */
function clearTimers() {
  if (pauseTimer) {
    clearTimeout(pauseTimer)
    pauseTimer = null
  }
  if (startTimer) {
    clearTimeout(startTimer)
    startTimer = null
  }
  if (stageTimer) {
    clearTimeout(stageTimer)
    stageTimer = null
  }
}

/** 校验 percentage 是否合法；旧版只告警，不修改输入值。 */
function validatePercentage(value: number) {
  if (Number.isNaN(value) || value < 0 || value > 100) {
    console.error('The value of percentage must be between 0 and 100')
  }
}

function isProgressColorArray(array: string[] | ProgressColor[]): array is ProgressColor[] {
  return array.every((color) => typeof color === 'object' && color !== null && 'color' in color && 'percentage' in color)
}

function isStringArray(array: string[] | ProgressColor[]): array is string[] {
  return array.every((item) => typeof item === 'string')
}

/** 校验颜色数组结构；与旧版保持相同的抛出条件与文案。 */
function validateColorArray(colorArray: string[] | ProgressColor[]) {
  const isStrArray = isStringArray(colorArray)
  const isObjArray = isProgressColorArray(colorArray)
  if (!isStrArray && !isObjArray) {
    throw Error('Color must be String or Object with color and percentage')
  }
  if (isObjArray && colorArray.some(({ percentage }) => Number.isNaN(percentage))) {
    throw Error('All the percentage must can be formatted to Number')
  }
}

/** 生成按断点排序的颜色流；对象数组先拷贝再排序，不修改调用方输入。 */
function createPartList(colorArray: string[] | ProgressColor[]): ProgressColor[] {
  const partNum = 100 / colorArray.length
  return isProgressColorArray(colorArray)
    ? [...colorArray].sort((a, b) => a.percentage - b.percentage)
    : (colorArray as string[]).map((item, index) => ({ color: item, percentage: (index + 1) * partNum }))
}

/** 前进：命中下一个断点时停在该断点颜色，最后一个断点处直接走到目标值。 */
function updateProgressForward(partList: ProgressColor[], percentage: number, generation: number) {
  partList.some((part, index) => {
    if (displayPercentage.value < part.percentage && part.percentage <= percentage) {
      renderProgressStep(part.percentage, part.color, generation)
      return true
    } else if (index === partList.length - 1) {
      renderProgressStep(percentage, part.color, generation)
    }
    return false
  })
}

/** 后退：第一个不小于目标值的断点颜色；目标大于全部断点时旧版不渲染，这里保持同一行为。 */
function updateProgressBackward(partList: ProgressColor[], percentage: number, generation: number) {
  partList.some((part) => {
    if (percentage <= part.percentage) {
      renderProgressStep(percentage, part.color, generation)
      return true
    }
    return false
  })
}

/** 写入某一阶段的目标宽度与颜色，并在过渡结束后继续下一阶段。 */
function renderProgressStep(targetPercent: number, color: string, generation: number) {
  const { duration } = props
  percentageDiff.value = Math.abs(targetPercent - displayPercentage.value)
  startTimer = setTimeout(() => {
    startTimer = null
    if (generation !== animationGeneration || isUnmounted) return
    displayPercentage.value = targetPercent
    displayColor.value = color
    stageTimer = setTimeout(() => {
      stageTimer = null
      if (generation !== animationGeneration || isUnmounted) return
      updateProgress()
    }, percentageDiff.value * duration)
  }, STEP_DELAY)
}

/** 更新主入口：每次调用取消旧任务并开启新代次。 */
function updateProgress() {
  const generation = ++animationGeneration
  clearTimers()
  const { percentage, color } = props
  if (color === undefined || color === null || (Array.isArray(color) && color.length === 0)) {
    percentageDiff.value = Math.abs(percentage - displayPercentage.value)
    pauseTimer = setTimeout(() => {
      pauseTimer = null
      if (generation !== animationGeneration || isUnmounted) return
      displayPercentage.value = percentage
    }, PAUSE_DELAY)
    return
  }
  // 旧版在目标值未变化时提前返回：单独修改 color 不会刷新已渲染颜色。
  if (displayPercentage.value === percentage) return
  const colorArray = Array.isArray(color) ? color : [color]
  validateColorArray(colorArray)
  const partList = createPartList(colorArray)
  if (displayPercentage.value > percentage) {
    updateProgressBackward(partList, percentage, generation)
  } else {
    updateProgressForward(partList, percentage, generation)
  }
}

watch(
  () => [props.percentage, props.color, props.duration],
  () => {
    validatePercentage(props.percentage)
    updateProgress()
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  isUnmounted = true
  animationGeneration += 1
  clearTimers()
})
</script>

<style lang="scss">
@use './index.scss';
</style>
