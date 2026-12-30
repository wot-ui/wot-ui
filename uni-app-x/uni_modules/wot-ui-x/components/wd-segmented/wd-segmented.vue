<template>
  <view class="wd-segmented" :class="[rootClass, props.customClass]" :style="rootStyle">
    <view
      v-for="(option, index) in props.options"
      :id="itemId(index)"
      :key="index"
      class="wd-segmented__item"
      :class="itemClass(option, index)"
      :style="itemStyle(option, index)"
      @click="handleClick(option, index)"
    >
      <!-- outline 分隔线用显式节点，不依赖兄弟选择器或伪元素。 -->
      <view v-if="isOutline && index > 0" class="wd-segmented__divider" :style="dividerStyle" />
      <view class="wd-segmented__item-label">
        <slot v-if="slots.label" name="label" :option="slotOption(option)" />
        <text v-else class="wd-segmented__text" :class="labelClass(option, index)" :style="labelStyle(option, index)">{{ optionText(option) }}</text>
      </view>
    </view>
    <view v-if="isCard" class="wd-segmented__slider" :class="sliderClass" :style="sliderStyle" />
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, toRaw, useSlots, watch } from 'vue'
import { segmentedProps, type SegmentedExpose, type SegmentedOption } from './types'
import { createSegmentedMeasure, type SegmentedRect, type SegmentedRects, type SliderGeometry } from './measure'
import { createSegmentedId } from './id'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSegmentedTheme } from '../../styles/generated/theme-web-segmented.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { segmentedTheme } from './theme.generated'

defineOptions({ name: 'wd-segmented', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

interface SegmentedQueryNode {
  boundingClientRect: () => SegmentedQuery
}
interface SegmentedQuery {
  in: (scope: unknown) => SegmentedQuery
  select: (selector: string) => SegmentedQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface VibrateShortOptions {
  fail?: (error?: unknown) => void
}
interface SegmentedHost {
  createSelectorQuery?: () => SegmentedQuery
  vibrateShort?: (options?: VibrateShortOptions) => void
}
declare const uni: SegmentedHost

const props = defineProps(segmentedProps)
const emit = defineEmits<{
  'update:value': [value: string | number]
  change: [option: SegmentedOption | { value: string | number }]
  click: [option: SegmentedOption | { value: string | number }]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSegmentedTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSegmentedTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(segmentedTheme, tokens)
const slots = useSlots()
const instance = getCurrentInstance()
const scope = instance?.proxy
const token = (name: ThemeToken) => readThemeToken(tokens.value, name)

const TRANSITION = 'all 0.2s cubic-bezier(0.645, 0.045, 0.355, 1)'
const RETRY_LIMIT = 2
const RETRY_DELAY = 50
const idPrefix = createSegmentedId()
const optionList = computed<readonly (string | number | SegmentedOption)[]>(() => props.options)

const isOutline = computed(() => props.theme === 'outline')
const isCard = computed(() => props.theme === 'card')

function isObjectOption(option: string | number | SegmentedOption): option is SegmentedOption {
  return typeof option === 'object' && option !== null
}
function optionValue(option: string | number | SegmentedOption): string | number {
  return isObjectOption(option) ? option.value : option
}
function optionPayload(option: string | number | SegmentedOption): SegmentedOption | { value: string | number } {
  // 把调用方传入的对象原样交还，不额外暴露 Vue 的响应式代理。
  return isObjectOption(option) ? toRaw(option) : { value: option }
}
function itemId(index: number) {
  return `${idPrefix}-item-${index}`
}

/** 初始化即定位；未命中且非空时视觉回退第一项，挂载后再请求回写。 */
function findIndex(value: string | number | undefined) {
  if (value === undefined) return -1
  return optionList.value.findIndex((option) => optionValue(option) === value)
}
const initialIndex = findIndex(props.value)
const activeIndex = ref(initialIndex >= 0 ? initialIndex : optionList.value.length > 0 ? 0 : -1)

/**
 * activeDisabled 只跟随当前有效选中项（或全局 disabled），不再永远读取 options[0]。
 * 禁用项仍可被外部 value 选中，保持旧语义。
 */
const activeDisabled = computed(() => {
  if (props.disabled) return true
  const option = optionList.value[activeIndex.value]
  return isObjectOption(option) ? !!option.disabled : false
})

const itemNode = 'wd-segmented__item'
const textNode = 'wd-segmented__text'
const rootClass = computed(() => {
  const classes = ['wd-segmented']
  if (props.theme) classes.push(`wd-segmented--${props.theme}`)
  // outline 变体才消费容器底色/内边距/边框令牌。
  if (isOutline.value)
    classes.push(
      theme.class('outline-bg').value,
      theme.class('outline-padding').value,
      theme.class('border-width').value,
      theme.class('outline-border-color').value
    )
  return classes.filter(Boolean).join(' ')
})

const sliderClass = computed(() => {
  const classes = ['wd-segmented__slider']
  if (activeDisabled.value) classes.push('is-disabled')
  return classes.join(' ')
})

/** 基础、语义令牌在逻辑层解析为具体值；customStyle 最后覆盖根样式。 */
const rootStyle = computed(() => {
  const outline = isOutline.value
  const style: Record<string, string> = {}
  if (outline) {
    Object.assign(
      style,
      theme.style('outline-bg').value,
      theme.style('outline-padding').value,
      theme.style('border-width').value,
      theme.style('outline-border-color').value
    )
  } else {
    style['background-color'] = componentBackground(tokens.value, 'segmented-bg')
    // 容器 padding 与滑块 top/left/bottom 同源，局部覆盖会让测量偏移与内缩不同步，保留具体值。
    style.padding = token('segmented-padding')
  }
  // 两种主题都落在根节点，单值令牌直接由元素类消费。
  Object.assign(style, theme.style('radius').value)
  return styleToString(style) + props.customStyle
})
const dividerStyle = computed(() =>
  styleToString({
    ...theme.style('divider-width').value,
    ...theme.style('divider-color').value
  })
)

/** card 与 outline 各自的令牌类按状态挂载，is-active/is-disabled 保留结构性状态标记。 */
function itemClass(option: string | number | SegmentedOption, index: number) {
  const classes = [itemNode]
  const outline = isOutline.value
  const active = index === activeIndex.value
  const disabled = props.disabled || (isObjectOption(option) && !!option.disabled)
  if (active) classes.push('is-active')
  if (disabled) classes.push('is-disabled')
  if (outline) {
    classes.push(theme.class('outline-item-padding').value, theme.class('outline-radius').value)
    if (active) classes.push(theme.class(outlineActiveBgRole(disabled)).value)
  } else {
    classes.push(theme.class('item-padding').value, theme.class('item-radius').value)
    if (disabled) classes.push(theme.class('item-disabled-opacity').value)
  }
  return classes.filter(Boolean).join(' ')
}
/** outline 选中底色按禁用状态取一个令牌。 */
function outlineActiveBgRole(disabled: boolean): 'outline-item-bg-active-disabled' | 'outline-item-bg-active' {
  return disabled ? 'outline-item-bg-active-disabled' : 'outline-item-bg-active'
}
/** card 使用组件内边距与圆角；outline 改用更紧凑的内边距与零圆角。 */
function itemStyle(option: string | number | SegmentedOption, index: number) {
  const outline = isOutline.value
  const disabled = props.disabled || (isObjectOption(option) && !!option.disabled)
  const active = index === activeIndex.value
  const style: Record<string, string> = {}
  if (outline) {
    Object.assign(style, theme.style('outline-item-padding').value, theme.style('outline-radius').value)
    if (active) Object.assign(style, theme.style(outlineActiveBgRole(disabled)).value)
    else style['background-color'] = 'transparent'
    style.opacity = '1'
  } else {
    Object.assign(style, theme.style('item-padding').value, theme.style('item-radius').value)
    style['background-color'] = 'transparent'
    if (disabled) Object.assign(style, theme.style('item-disabled-opacity').value)
    else style.opacity = '1'
  }
  return styleToString(style)
}
/** 激活/禁用颜色优先级与旧 SCSS 一致：outline 激活禁用取 filled-content + text-disabled。 */
function labelColorRole(
  outline: boolean,
  active: boolean,
  disabled: boolean
): 'outline-item-disabled-color' | 'outline-item-color-active' | 'outline-item-color' | 'item-color-active' | 'item-color' {
  if (outline) {
    if (disabled) return 'outline-item-disabled-color'
    return active ? 'outline-item-color-active' : 'outline-item-color'
  }
  return active ? 'item-color-active' : 'item-color'
}
function labelClass(option: string | number | SegmentedOption, index: number) {
  const active = index === activeIndex.value
  const disabled = props.disabled || (isObjectOption(option) && !!option.disabled)
  return [
    textNode,
    theme.class(labelColorRole(isOutline.value, active, disabled)).value,
    theme.class(active ? 'item-font-weight-active' : 'item-font-weight').value
  ]
    .filter(Boolean)
    .join(' ')
}
function labelStyle(option: string | number | SegmentedOption, index: number) {
  const active = index === activeIndex.value
  const disabled = props.disabled || (isObjectOption(option) && !!option.disabled)
  return styleToString({
    ...theme.style(labelColorRole(isOutline.value, active, disabled)).value,
    ...theme.style('item-font-size').value,
    ...theme.style('item-line-height').value,
    ...theme.style(active ? 'item-font-weight-active' : 'item-font-weight').value,
    'text-align': 'center'
  })
}

function optionText(option: string | number | SegmentedOption) {
  return optionValue(option)
}
function slotOption(option: string | number | SegmentedOption) {
  return isObjectOption(option) ? option : { value: option }
}

/** 滑块几何只来自本次测量；null 时保留基础样式且不写 width/transform。 */
const geometry = ref<SliderGeometry | null>(null)
const animated = ref(false)

const sliderStyle = computed(() => {
  const style: Record<string, string> = {
    position: 'absolute',
    // 内缩与容器 padding 同源：开放变量会让实测宽度与内缩不同步，保留具体值。
    top: token('segmented-padding'),
    left: token('segmented-padding'),
    bottom: token('segmented-padding'),
    'background-color': componentBackground(tokens.value, 'segmented-item-bg-active'),
    ...theme.style('slider-radius').value,
    'z-index': '0'
  }
  const value = geometry.value
  if (value) {
    style.width = `${value.width}px`
    style.transform = `translateX(${value.offset}px)`
    if (animated.value) style.transition = TRANSITION
  }
  return styleToString(style)
})

function toRect(value: unknown): SegmentedRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  return {
    left: Number(source.left),
    top: Number(source.top),
    width: Number(source.width),
    height: Number(source.height)
  }
}

/** 仅查询本组件实例作用域内的内部节点 id；不读取 Vue 私有字段或 Tabs 模块。 */
function readRects(ids: readonly string[], done: (rects: SegmentedRects) => void) {
  try {
    if (!uni || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery().in(scope)
    for (const id of ids) query.select('#' + id).boundingClientRect()
    query.exec((rects) => done(Array.isArray(rects) ? rects.map(toRect) : null))
  } catch {
    done(null)
  }
}

const measure = createSegmentedMeasure(readRects, (value, animate) => {
  geometry.value = value
  animated.value = animate && value !== null
})

let mounted = false
let disposed = false
let retryTimer: ReturnType<typeof setTimeout> | undefined
let requestToken = 0

function clearRetry() {
  if (retryTimer === undefined) return
  clearTimeout(retryTimer)
  retryTimer = undefined
}

/** 有界重试：只在布局尚未就绪时补测，不在隐藏或失败后无限轮询。 */
function requestMeasure(animation: boolean, retries = RETRY_LIMIT) {
  if (!mounted || disposed) return
  if (isOutline.value || activeIndex.value < 0 || optionList.value.length === 0) {
    requestToken++
    clearRetry()
    measure.reset()
    return
  }
  measure.invalidate()
  const tokenId = ++requestToken
  clearRetry()
  void nextTick().then(() => {
    if (!mounted || disposed || tokenId !== requestToken) return
    const ids: string[] = []
    for (let index = 0; index < optionList.value.length; index++) ids.push(itemId(index))
    void measure.update(ids, activeIndex.value, animation).then((result) => {
      if (result !== null || retries <= 0 || !mounted || disposed || tokenId !== requestToken) return
      retryTimer = setTimeout(() => {
        retryTimer = undefined
        if (!mounted || disposed || tokenId !== requestToken) return
        requestMeasure(animation, retries - 1)
      }, RETRY_DELAY)
    })
  })
}

function requestFallback(option: string | number | SegmentedOption) {
  emit('update:value', optionValue(option))
  emit('change', optionPayload(option))
}

/** 只按 props.value 定位；选项变动后找不到当前值时回退第一项并请求一次回写，不形成循环。 */
function syncIndex() {
  if (optionList.value.length === 0) {
    activeIndex.value = -1
    measure.reset()
    return
  }
  const index = findIndex(props.value)
  if (index >= 0) {
    activeIndex.value = index
    return
  }
  activeIndex.value = 0
  requestFallback(optionList.value[0])
}

/**
 * 振动是可选反馈：只由 value watch 触发，API 缺失、同步异常或 fail 回调都不影响选择。
 * 空选项不振动。
 */
function vibrate() {
  if (!props.vibrateShort || optionList.value.length === 0 || activeIndex.value < 0) return
  try {
    if (typeof uni === 'undefined' || typeof uni.vibrateShort !== 'function') return
    uni.vibrateShort({ fail: () => {} })
  } catch {
    // 可选反馈失败不影响选项切换。
  }
}

watch(
  () => props.value,
  () => {
    syncIndex()
    requestMeasure(true)
    vibrate()
  }
)

/** 旧版没有响应 options 删改/重排；本轮补有效值重定位，保持相同值时选中值不变。 */
watch(
  () => props.options,
  () => {
    syncIndex()
    requestMeasure(false)
  },
  { deep: true }
)

/** theme 切换后重新测量；outline 不发起查询，card 恢复时按首次放置处理。 */
watch(
  () => props.theme,
  () => {
    requestToken++
    clearRetry()
    measure.reset()
    if (props.theme === 'card') requestMeasure(false)
  }
)

onMounted(() => {
  mounted = true
  syncIndex()
  requestMeasure(false)
})

onBeforeUnmount(() => {
  disposed = true
  requestToken++
  clearRetry()
  measure.dispose()
})

/**
 * 处理选项点击：先给出即时内部选中反馈并请求测量；
 * 仅当新值与 props.value 严格不等时依次 emit update:value、change，最后 emit click。
 */
function handleClick(option: string | number | SegmentedOption, index: number) {
  if (props.disabled || (isObjectOption(option) && option.disabled)) return
  activeIndex.value = index
  requestMeasure(true)
  const value = optionValue(option)
  if (value !== props.value) {
    emit('update:value', value)
    emit('change', optionPayload(option))
  }
  emit('click', optionPayload(option))
}

/** 保留旧公开方法；仅重测本组件内部节点，不扩展公共 measure/resize 能力。 */
function updateActiveStyle(animation = true) {
  if (!mounted || disposed) return
  requestMeasure(animation)
}

defineExpose<SegmentedExpose>({ updateActiveStyle })
</script>

<style lang="scss">
@use './index.scss';
</style>
