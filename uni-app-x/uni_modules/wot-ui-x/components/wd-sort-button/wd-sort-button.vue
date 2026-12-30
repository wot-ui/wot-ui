<template>
  <view class="wd-sort-button" :class="rootClass" :style="rootStyle" @click="handleClick">
    <view class="wd-sort-button__wrapper" :style="wrapperStyle">
      <view class="wd-sort-button__left" :class="{ 'wd-sort-button__left--active': isActive }">
        <text class="wd-sort-button__text" :class="{ 'wd-sort-button__text--active': isActive }" :style="textStyle">{{ props.title }}</text>
        <!-- 旧版用 ::after 画下划线；原生端改为真实节点，靠 opacity 过渡保留显隐。 -->
        <view v-if="props.line" class="wd-sort-button__line" :style="lineStyle" />
      </view>
      <view class="wd-sort-button__right" :style="rightStyle">
        <WotStyleResolver
          v-if="upIconColorCssEnabled"
          :key="upIconColorRevision"
          :class="['wd-sort-button__up-icon-probe', isUpActive ? 'wd-sort-button__up-icon-probe--active' : '']"
          :revision="upIconColorRevision"
          :properties="['color']"
          @resolved="onUpIconColorResolved"
        />
        <WotStyleResolver
          v-if="downIconColorCssEnabled"
          :key="downIconColorRevision"
          :class="['wd-sort-button__down-icon-probe', isDownActive ? 'wd-sort-button__down-icon-probe--active' : '']"
          :revision="downIconColorRevision"
          :properties="['color']"
          @resolved="onDownIconColorResolved"
        />
        <wd-icon
          class="wd-sort-button__arrow wd-sort-button__arrow--up wd-sort-button__up-icon"
          name="caret-up"
          :size="tokens['sort-button-arrow-icon-size']"
          :color="upIconColor"
          :custom-style="upArrowStyle"
        />
        <wd-icon
          class="wd-sort-button__arrow wd-sort-button__arrow--down wd-sort-button__down-icon"
          name="caret-down"
          :size="tokens['sort-button-arrow-icon-size']"
          :color="downIconColor"
          :custom-style="downArrowStyle"
        />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { sortButtonProps, type SortButtonEmits, type SortButtonValue } from './types'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSortButtonTheme } from '../../styles/generated/theme-web-sort-button.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useThemeRoles } from '../../styles/theme-role-core'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { sortButtonTheme } from './theme.generated'

defineOptions({ name: 'wd-sort-button', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(sortButtonProps)
const emit = defineEmits<SortButtonEmits>()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSortButtonTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSortButtonTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(sortButtonTheme, tokens)

/** 只接受数字与 px 字符串；其它单位无法在原生端推导具体像素时返回 null。 */
function parseSortButtonPx(value: string | undefined | null): number | null {
  if (typeof value !== 'string') return null
  const match = /^(-?\d+(?:\.\d+)?)(?:px)?$/.exec(value.trim())
  if (!match) return null
  const px = Number(match[1])
  return Number.isFinite(px) ? px : null
}

/** 旧 SCSS 用 calc(line-height / 2) 求下划线圆角；这里在逻辑层输出具体值。 */
function halfSortButtonPx(value: string): string {
  const px = parseSortButtonPx(value)
  return px === null ? '9999px' : `${px / 2}px`
}

/** 旧版只在非 0 时高亮文字与下划线；0 是有效值，不是缺失值。 */
const isActive = computed(() => props.modelValue !== 0)
/** 保留旧版实际映射：caret-up 在 -1 激活，caret-down 在 1 激活。 */
const isUpActive = computed(() => props.modelValue === -1)
const isDownActive = computed(() => props.modelValue === 1)

const rootClass = computed(() => {
  const classes = ['wd-sort-button']
  if (props.line) classes.push('wd-sort-button--line')
  if (props.customClass) classes.push(props.customClass)
  return classes.join(' ')
})
const rootStyle = computed(() => styleToString(theme.style('height').value) + props.customStyle)
const wrapperStyle = computed(() =>
  styleToString({
    height: '100%',
    ...theme.style('wrapper-font-size').value,
    ...theme.style('wrapper-line-height').value,
    ...theme.style('wrapper-color').value
  })
)
/*
 * 激活态文字色落在 __text--active，激活字重落在 __left--active（旧版写在左区、由子 text 继承）；
 * 两个变体都按状态无条件输出，未验收时内联值优先，验收后由 SCSS 规则接管。
 */
const textStyle = computed(() =>
  styleToString({
    ...(isActive.value ? theme.style('text-color-active').value : theme.style('text-color').value),
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value,
    ...(isActive.value ? theme.style('text-font-weight-active').value : { 'font-weight': 'normal' }),
    // nowrap/break-all 是文本排版约定，不随主题变化，保留内联避免与夹具断言脱节。
    'white-space': 'nowrap',
    'word-break': 'break-all'
  })
)
/** 宽度同时参与箭头偏移的 px 派生，保留具体值与箭头偏移同源。 */
const rightStyle = computed(() =>
  styleToString({
    width: tokens.value['sort-button-right-size'],
    height: tokens.value['sort-button-right-size'],
    ...theme.style('right-spacing-left').value
  })
)
const lineStyle = computed(() =>
  styleToString({
    position: 'absolute',
    ...theme.style('line-width').value,
    height: tokens.value['sort-button-line-height'],
    ...theme.style('line-bottom').value,
    left: '50%',
    transform: 'translate(-50%, 0)',
    ...theme.style('line-color').value,
    // 圆角是 line-height 的一半，px 派生留在逻辑层。
    'border-radius': halfSortButtonPx(tokens.value['sort-button-line-height']),
    opacity: isActive.value ? '1' : '0',
    'transition-property': 'opacity',
    'transition-duration': '0.15s',
    'transition-timing-function': 'ease'
  })
)

/** 每个箭头按自身激活态选择 Token 与真实落点，最终颜色经 wd-icon :color 输出。 */
const upIconRole = computed(() => (isUpActive.value ? 'up-icon-color-active' : 'up-icon-color'))
const upIconColorCssEnabled = computed(() => theme.enabled(upIconRole.value).value)
const upIconColorFallback = computed(() => theme.use(upIconRole.value).value)
const upIconColorRevision = computed(() => JSON.stringify([upIconRole.value, upIconColorFallback.value, upIconColorCssEnabled.value]))
const upIconColorBridge = useResolvedStyleProperty('color', upIconColorRevision, upIconColorFallback, upIconColorCssEnabled)
const upIconColor = upIconColorBridge.value
function onUpIconColorResolved(values: Record<string, string>, revision?: string) {
  upIconColorBridge.onResolved(values, revision)
}

const downIconRole = computed(() => (isDownActive.value ? 'down-icon-color-active' : 'down-icon-color'))
const downIconColorCssEnabled = computed(() => theme.enabled(downIconRole.value).value)
const downIconColorFallback = computed(() => theme.use(downIconRole.value).value)
const downIconColorRevision = computed(() => JSON.stringify([downIconRole.value, downIconColorFallback.value, downIconColorCssEnabled.value]))
const downIconColorBridge = useResolvedStyleProperty('color', downIconColorRevision, downIconColorFallback, downIconColorCssEnabled)
const downIconColor = downIconColorBridge.value
function onDownIconColorResolved(values: Record<string, string>, revision?: string) {
  downIconColorBridge.onResolved(values, revision)
}

/** 24px 图标放在 16px 箭头区域内时向左偏移半个差值，保持水平居中。 */
const arrowLeft = computed(() => {
  const right = parseSortButtonPx(tokens.value['sort-button-right-size'])
  const icon = parseSortButtonPx(tokens.value['sort-button-arrow-icon-size'])
  return right !== null && icon !== null ? `${(right - icon) / 2}px` : '0px'
})
const upArrowStyle = computed(() =>
  styleToString({
    position: 'absolute',
    top: '0px',
    left: arrowLeft.value,
    'transform-origin': 'top',
    transform: `scale(0.5) translateY(-${tokens.value['sort-button-sort-spacing']})`
  })
)
const downArrowStyle = computed(() =>
  styleToString({
    position: 'absolute',
    bottom: '0px',
    left: arrowLeft.value,
    'transform-origin': 'bottom',
    transform: `scale(0.5) translateY(${tokens.value['sort-button-sort-spacing']})`
  })
)

/**
 * 处理点击事件，按排序循环切换排序方向。
 * descFirst 开启时循环：0 → -1 → 1 → (0 或 -1)
 * descFirst 关闭时循环：0 → 1 → -1 → (0 或 1)
 *
 * 纯受控：每次都从当前 props.modelValue 计算，不保存内部选中值。
 */
function handleClick() {
  const { modelValue: value, allowReset, descFirst } = props
  let next: SortButtonValue
  if (descFirst) {
    if (value === 0) {
      next = -1
    } else if (value === -1) {
      next = 1
    } else {
      next = allowReset ? 0 : -1
    }
  } else {
    if (value === 0) {
      next = 1
    } else if (value === 1) {
      next = -1
    } else {
      next = allowReset ? 0 : 1
    }
  }
  emit('update:modelValue', next)
  emit('change', { value: next })
}
</script>

<style lang="scss">
@use './index.scss';
</style>
