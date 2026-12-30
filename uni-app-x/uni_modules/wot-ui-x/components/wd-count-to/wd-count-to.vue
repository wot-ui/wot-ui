<template>
  <view :class="['wd-count-to', props.customClass]" :style="rootStyle">
    <slot name="prefix">
      <text class="wd-count-to__separator-text" :style="separatorStyle">{{ props.prefix }}</text>
    </slot>
    <slot>
      <text class="wd-count-to__main-text" :style="mainStyle">{{ timeText }}</text>
    </slot>
    <slot name="suffix">
      <text class="wd-count-to__separator-text" :style="separatorStyle">{{ props.suffix }}</text>
    </slot>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { countToProps, type CountToExpose } from './types'
import { createCountdownTimer } from '../wd-count-down/countdown-timer'
import { countToValueAt, formatCountToNumber } from './format'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCountToTheme } from '../../styles/generated/theme-web-count-to.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { countToTheme } from './theme.generated'

defineOptions({ name: 'wd-count-to', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(countToProps)
const emit = defineEmits(['mounted', 'finish'])
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCountToTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCountToTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(countToTheme, tokens)

/** 主体和前后缀分别消费组件令牌，支持 Provider 独立覆盖；颜色由 props.color / type 决定。 */
const separatorStyle = computed(() =>
  styleToString({
    ...theme.style('separator-text-font-size').value,
    ...theme.style('separator-text-line-height').value,
    color: textColor.value
  })
)

/** 原生 text 显式设置颜色，不依赖嵌套 text 继承。类型映射与旧 wd-text 一致。 */
const textColor = computed(() => {
  if (props.color) return props.color
  switch (props.type) {
    case 'primary':
      return tokens.value['primary-6']
    case 'error':
      return tokens.value['danger-main']
    case 'success':
      return tokens.value['success-main']
    case 'warning':
      return tokens.value['warning-main']
    default:
      return tokens.value['text-auxiliary']
  }
})
const mainStyle = computed(() =>
  styleToString({
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value,
    color: textColor.value
  })
)

/** 根节点只承接 customStyle；布局在 index.scss 中用显式 flex 方向表达（旧版为 inline + vertical-align）。 */
const rootStyle = computed(() => props.customStyle)

// 旧版通过 useCountDown 的毫秒模式驱动数值，每帧更新剩余时间；这里复用同一计时内核。
const timer = createCountdownTimer({
  time: props.duration,
  millisecond: true,
  onFinish: () => emit('finish')
})

/**
 * 数值由「剩余时间 → 进度 → 数值 → 格式化」四步得到。
 * 终值、duration = 0、递减与负数边界都在 countToValueAt 内收敛，模板只消费字符串。
 */
const timeText = computed(() =>
  formatCountToNumber(
    countToValueAt({
      startVal: props.startVal,
      endVal: props.endVal,
      duration: props.duration,
      remain: timer.current.value.total,
      useEasing: props.useEasing
    }),
    props.decimals,
    props.decimal,
    props.separator
  )
)

/** 重设：取消旧任务，写回最新 duration，并按 autoStart 决定是否继续。 */
function resetTime() {
  timer.reset(props.duration)
  if (props.autoStart) timer.start()
}

watch([() => props.startVal, () => props.endVal, () => props.duration], resetTime)
onMounted(() => {
  resetTime()
  emit('mounted')
})
// 卸载后取消定时器；内核丢弃过期回调，不会再发 finish。
onBeforeUnmount(timer.stop)

const start = () => timer.start()
const pause = () => timer.pause()

defineExpose<CountToExpose>({ start, pause, reset: resetTime })
</script>

<style lang="scss">
@use './index.scss';
</style>
