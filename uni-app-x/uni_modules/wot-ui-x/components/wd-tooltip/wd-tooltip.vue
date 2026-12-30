<template>
  <view :class="['wd-tooltip', props.customClass]" :style="rootStyle" @click.stop>
    <!-- target 在前，浮层在后：App 同层兄弟的实际顺序与层级一致。 -->
    <view :id="targetId" class="wd-tooltip__target" @click="toggle"><slot /></view>
    <view class="wd-tooltip__pos" :style="positionStyle">
      <wd-transition
        custom-style="overflow:visible;"
        :show="visible && ready && pageActive"
        :duration="200"
        :destroy="false"
        @after-leave="afterLeave"
      >
        <view :id="contentId" :class="['wd-tooltip__container', props.customPop, ...containerTokenClasses]" :style="containerStyle">
          <view v-if="props.visibleArrow" :class="['wd-tooltip__arrow', props.customArrow]" :style="arrowStyle" />
          <slot name="content">
            <text :class="['wd-tooltip__inner', ...innerTokenClasses]" :style="textStyle">{{ props.content }}</text>
          </slot>
          <view v-if="props.showClose" :class="['wd-tooltip__close', ...closeTokenClasses]" :style="closeStyle" @click="toggle">
            <wd-icon name="close" :size="appearance.closeSize" :color="appearance.closeColor" />
          </view>
        </view>
      </wd-transition>
    </view>
  </view>
</template>
<script setup lang="ts">
import { computed, getCurrentInstance, inject, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import WdTransition from '../wd-transition/wd-transition.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { tooltipProps } from './types'
import { resolveFloatingAppearance } from '../wd-popover/appearance'
import { resolvePopoverPosition } from '../wd-popover/position'
import { createFloatingId, createFloatingMeasure } from '../wd-popover/measure'
import { defaultFloatingQueue, floatingQueueKey } from '../wd-popover/queue'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTooltipTheme } from '../../styles/generated/theme-web-tooltip.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import { useThemeRoles } from '../../styles/theme-role-core'
import { tooltipTheme } from './theme.generated'
defineOptions({ name: 'wd-tooltip', styleIsolation: 'isolated', externalClasses: ['custom-class', 'custom-pop', 'custom-arrow'] })
const props = defineProps(tooltipProps)
const emit = defineEmits(['update:modelValue', 'menuclick', 'change', 'open', 'close'])
const scope = getCurrentInstance()?.proxy
const measurement = createFloatingMeasure(scope)
const queue = inject(floatingQueueKey, defaultFloatingQueue)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTooltipTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTooltipTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: inheritedTokens } = themeConfigContext
const tokens = computed(() => inheritedTokens.value)
const theme = useThemeRoles(tooltipTheme, inheritedTokens)
const appearance = computed(() => resolveFloatingAppearance(tokens.value, 'tooltip'))
const color = computed(() => appearance.value.color)
const rootStyle = computed(() => `z-index:${displayed.value ? appearance.value.zIndex : 0};${props.customStyle}`)
const containerTokenClasses = computed(() => [theme.class('bg').value, theme.class('radius').value, theme.class('box-shadow').value].filter(Boolean))
/** 容器表面仍按当前主题内联具体值；已启用 CSS 消费的平台交给类与单层变量。 */
const containerStyle = computed(() =>
  styleToString({
    ...theme.style('bg', { fallback: appearance.value.bg }).value,
    ...theme.style('radius', { fallback: appearance.value.radius }).value,
    ...theme.style('box-shadow', { fallback: appearance.value.shadow }).value
  })
)
const innerTokenClasses = computed(() =>
  [theme.class('color').value, theme.class('font-size').value, theme.class('line-height').value, theme.class('padding').value].filter(Boolean)
)
const textStyle = computed(() =>
  styleToString({
    ...theme.style('color', { fallback: color.value }).value,
    ...theme.style('font-size', { fallback: appearance.value.fontSize }).value,
    ...theme.style('line-height', { fallback: appearance.value.lineHeight }).value,
    ...theme.style('padding', { fallback: appearance.value.padding }).value
  })
)
const closeTokenClasses = computed(() => [theme.class('close-icon-padding').value].filter(Boolean))
const closeStyle = computed(() => styleToString(theme.style('close-icon-padding', { fallback: appearance.value.closePadding }).value))
const targetId = createFloatingId('tooltip-target')
const contentId = createFloatingId('tooltip-content')
const visible = ref(props.modelValue)
const displayed = ref(props.modelValue)
const pageActive = ref(true)
const ready = ref(false)
const placementStyle = ref('')
const arrowPosition = ref('')
let generation = 0
let disposed = false
let active = true
const positionStyle = computed(
  () =>
    placementStyle.value +
    `z-index:${appearance.value.zIndex};display:${displayed.value ? 'flex' : 'none'};opacity:${ready.value && pageActive.value ? 1 : 0};`
)
const arrowStyle = computed(() => {
  const side = props.placement.split('-')[0]
  const edge = side === 'top' ? 'bottom' : side === 'bottom' ? 'top' : side === 'left' ? 'right' : 'left'
  const size = appearance.value.arrowSize
  const distance = Number.parseFloat(size) * 2
  return `${arrowPosition.value};${edge}:-${distance}px;border-width:${size};border-${side}-color:${appearance.value.bg};box-shadow:${appearance.value.arrowShadow};`
})
/** 每次请求覆盖前次；关闭、隐藏、卸载后迟到结果不回写。 */
async function updatePosition() {
  const ticket = ++generation
  measurement.cancel()
  if (!visible.value || !active || disposed) return
  await nextTick()
  const [target, content] = await Promise.all([measurement.read('#' + targetId), measurement.read('#' + contentId)])
  if (ticket !== generation || disposed || !visible.value || !active) return
  if (!target || !content || target.width <= 0 || target.height <= 0 || content.width <= 0 || content.height <= 0) {
    ready.value = false
    console.warn('[wot-ui-x] tooltip measurement not ready')
    return
  }
  const result = resolvePopoverPosition(target.width, target.height, content.width, content.height, props.placement, props.offset, props.visibleArrow)
  placementStyle.value = result.pop
  arrowPosition.value = result.arrow
  ready.value = true
}
function setVisible(value: boolean, model = true) {
  if (disposed) return
  if (model) emit('update:modelValue', value)
  if (visible.value === value) return
  visible.value = value
  generation++
  measurement.cancel()
  if (value) {
    displayed.value = true
    ready.value = false
    void updatePosition()
  }
}
watch(visible, (value) => {
  if (value) queue.closeOther(close)
  emit('change', { show: value })
  emit(value ? 'open' : 'close')
  if (!value && !ready.value) displayed.value = false
})
function afterLeave() {
  if (!visible.value) {
    displayed.value = false
    ready.value = false
  }
}
function open() {
  setVisible(true)
}
function close() {
  setVisible(false)
}
function toggle() {
  if (!props.disabled) setVisible(!visible.value)
}
const unregister = queue.add(close)
watch(
  () => props.modelValue,
  (value) => setVisible(value, false)
)
watch(
  () => [props.placement, props.offset, props.visibleArrow, props.content],
  () => {
    void updatePosition()
  },
  { deep: true }
)
onShow(() => {
  active = true
  pageActive.value = true
  void updatePosition()
})
onHide(() => {
  active = false
  pageActive.value = false
  generation++
  measurement.cancel()
  ready.value = false
})
onBeforeUnmount(() => {
  disposed = true
  measurement.dispose()
  generation++
  measurement.cancel()
  unregister()
})
nextTick(() => {
  if (!disposed && visible.value) {
    queue.closeOther(close)
    void updatePosition()
  }
})
defineExpose({ open, close, updatePosition })
</script>
<style lang="scss">
@use './index.scss';
</style>
