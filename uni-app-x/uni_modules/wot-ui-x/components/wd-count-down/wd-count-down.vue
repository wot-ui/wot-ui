<template>
  <view :class="['wd-count-down', props.customClass]" :style="rootStyle">
    <!-- 默认插槽接收 { current }；无插槽时使用显式 text 展示格式化结果，不依赖 Web 文本继承。 -->
    <slot v-if="hasDefaultSlot" :current="current" />
    <text v-else class="wd-count-down__text" :style="textStyle">{{ timeText }}</text>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, useSlots, watch } from 'vue'
import { countDownProps, type CountDownExpose } from './types'
import { createCountdownTimer } from './countdown-timer'
import { parseCountDownFormat } from './format'
import { getStyleValue, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCountDownTheme } from '../../styles/generated/theme-web-count-down.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { countDownTheme } from './theme.generated'

defineOptions({ name: 'wd-count-down', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(countDownProps)
const emit = defineEmits(['change', 'finish'])
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCountDownTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCountDownTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(countDownTheme, themeTokens)

/** 只复制真实存在的显式属性，保持 customStyle 高于默认令牌。 */
function explicitStyle(style: string, properties: string[]) {
  const result: Record<string, string> = {}
  for (const property of properties) {
    const value = getStyleValue(style, property)
    if (value !== undefined) result[property] = value
  }
  return result
}

/** 原版正文继承根节点的这三项；文本与根节点各自消费同一组单层组件变量。 */
const textStyle = computed(() =>
  styleToString({
    ...theme.style('text-color').value,
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value,
    ...explicitStyle(props.customStyle, ['color', 'font-size', 'line-height'])
  })
)

/** 根节点同样带上令牌，插槽内未显式设置样式的文本在 Web 上仍可继承旧版的颜色与字号。 */
const rootStyle = computed(
  () =>
    styleToString({
      ...theme.style('root-color').value,
      ...theme.style('root-font-size').value,
      ...theme.style('root-line-height').value
    }) + props.customStyle
)

const hasDefaultSlot = computed(() => !!slots.default)

// millisecond 在创建时固定，与旧版 useCountDown 的快照语义一致；运行中变更不重建计时器。
const timer = createCountdownTimer({
  time: props.time,
  millisecond: props.millisecond,
  onChange: (current) => emit('change', current),
  onFinish: () => emit('finish')
})

const current = timer.current
const timeText = computed(() => parseCountDownFormat(props.format, current.value))

/** 重设：取消旧循环，写入最新 time，并按 autoStart 决定是否继续。 */
function resetTime() {
  timer.reset(props.time)
  if (props.autoStart) timer.start()
}

watch(() => props.time, resetTime)
onMounted(resetTime)
// 卸载后取消定时器；内核同时丢弃队列中的过期回调，不会再发 change/finish。
onBeforeUnmount(timer.stop)

const start = () => timer.start()
const pause = () => timer.pause()

defineExpose<CountDownExpose>({ start, pause, reset: resetTime })
</script>

<style lang="scss">
@use './index.scss';
</style>
