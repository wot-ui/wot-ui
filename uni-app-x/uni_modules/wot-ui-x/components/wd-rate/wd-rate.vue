<template>
  <view
    :class="['wd-rate', rootClass, props.customClass]"
    :style="rootStyle"
    @touchstart="handleTouchStart"
    @touchmove="handleTouchMove"
    @touchend="handleTouchEnd"
    @touchcancel="handleTouchEnd"
  >
    <WotStyleResolver
      v-if="rateList.length > 0 && sizeCssEnabled"
      :key="sizeRevision"
      class="wd-rate__size-probe"
      :revision="sizeRevision"
      :properties="['width', 'height', 'font-size', 'line-height']"
      @resolved="onSizeResolved"
    />
    <view
      v-for="(fill, index) in rateList"
      :id="itemId(index)"
      :key="index"
      class="wd-rate__item"
      :class="itemClass(index)"
      :style="itemStyle(index)"
    >
      <!-- 整选只显示选中图标；半选的两层使用同一字形，避免不同轮廓叠出残影。 -->
      <wd-icon v-if="fill < 1" class="wd-rate__icon" :name="fill > 0 ? props.activeIcon : props.icon" :color="inactiveColor" :size="resolvedSize" />
      <view v-if="fill > 0" :class="['wd-rate__fill', fill < 1 ? 'wd-rate__fill--half' : '']" :style="fillStyle(fill)">
        <!-- #ifndef APP -->
        <text v-if="showGradientGlyph" class="wd-rate__glyph wd-rate__glyph--gradient" :style="gradientStyle">{{ activeIconGlyph }}</text>
        <!-- #endif -->
        <wd-icon v-if="!showGradientGlyph" class="wd-rate__icon" :name="props.activeIcon" :color="activePaint.solid" :size="resolvedSize" />
      </view>
      <!-- 点击热区始终在视觉层之上：左半区 0.5 分，右半区整星；与滑动命中测量互不依赖。 -->
      <view v-if="props.allowHalf" class="wd-rate__zone wd-rate__zone--half" @click="handleZoneClick(index, true)" />
      <view class="wd-rate__zone wd-rate__zone--rest" :style="restZoneStyle" @click="handleZoneClick(index, false)" />
    </view>
    <!-- 颜色探针只读取最终 CSS 颜色；未验收平台仍由下方具体值内联供给。 -->
    <WotStyleResolver
      v-if="resolveActiveColorProbe"
      :key="activeColorRevision"
      :class="['wd-rate__icon', 'wd-rate__icon--active-color']"
      :revision="activeColorRevision"
      :properties="['color']"
      @resolved="onActiveColorResolved"
    />
    <WotStyleResolver
      v-if="resolveInactiveColorProbe"
      :key="inactiveColorRevision"
      :class="['wd-rate__icon', 'wd-rate__icon--color']"
      :revision="inactiveColorRevision"
      :properties="['color']"
      @resolved="onInactiveColorResolved"
    />
  </view>
</template>

<script setup lang="ts">
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, getCurrentInstance, onBeforeUnmount, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { iconCodepoints } from '../wd-icon/icons.generated'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebRateTheme } from '../../styles/generated/theme-web-rate.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { rateTheme } from './theme.generated'
import { rateProps, type RateChangePayload } from './types'
import { createRateId } from './id'
import { createRateMeasure, hitTestRate, type RateRect, type RateRects } from './measure'
import { resolveRateActivePaint, resolveRateColor, type RateColorDiagnostic } from './paint'
import { readRateTouch } from './touch'

defineOptions({ name: 'wd-rate', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(rateProps)
const effectiveDisabled = useFormDisabled(props)
const emit = defineEmits<{
  'update:modelValue': [value: number]
  change: [payload: RateChangePayload]
}>()

interface RateQueryNode {
  boundingClientRect: () => RateQuery
}
interface RateQuery {
  in: (scope: unknown) => RateQuery
  select: (selector: string) => RateQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface RateHost {
  createSelectorQuery?: () => RateQuery
}
declare const uni: RateHost

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebRateTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebRateTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(rateTheme, tokens)
/** 只按调用方字符串里出现的键读取令牌，不访问不存在的 typed token。 */
const readToken = (key: string) => (tokens.value as Record<string, string>)[key]
/**
 * 颜色探针：Icon 颜色是自定义组件 props 的终点，命中主题变量时把最终 CSS 颜色回填成具体值。
 * 公开 props activeColor / color 仍然优先，探针只提供未传值时的主题默认色。
 */
const activeColorRevision = computed(() => JSON.stringify([tokens.value['rate-active-color']]))
const activeColorBridge = useResolvedStyleProperty('color', activeColorRevision, theme.use('active-color'), theme.enabled('active-color'))
const inactiveColorRevision = computed(() => JSON.stringify([tokens.value['rate-color']]))
const inactiveColorBridge = useResolvedStyleProperty('color', inactiveColorRevision, theme.use('color'), theme.enabled('color'))
const activeColorFallback = activeColorBridge.value
const inactiveColorFallback = inactiveColorBridge.value
const resolveActiveColorProbe = activeColorBridge.enabled
const resolveInactiveColorProbe = inactiveColorBridge.enabled
function onActiveColorResolved(values: Record<string, string>, revision?: string) {
  activeColorBridge.onResolved(values, revision)
}
function onInactiveColorResolved(values: Record<string, string>, revision?: string) {
  inactiveColorBridge.onResolved(values, revision)
}

// App 不支持 background-clip: text（官方兼容表 iOS/HarmonyOS 不支持），本轮只做纯色降级。
let supportsGradientText = false
// #ifndef APP
supportsGradientText = true
// #endif

const instance = getCurrentInstance()
const scope = instance?.proxy
const idPrefix = createRateId()
const itemId = (index: number) => `${idPrefix}-item-${index}`

/**
 * 旧 computeRateList 的循环事实：i 从 0 到 num（不含）逐个生成，
 * i < floor(modelValue) 为整星，i === floor(modelValue) 且允许半选且分数有小数时为半星。
 * 小数 num 会生成 ceil(num) 个；num <= 0 / 非有限值给空列表；null / 非 number 也给空列表（旧首次渲染行为）。
 * 显示不合法不会回写父值：父级仍是唯一数据源。
 */
const rateList = computed<number[]>(() => {
  const value = props.modelValue
  if (value === null) return []
  if (typeof value !== 'number' || !Number.isFinite(value)) return []
  const num = Number(props.num)
  if (!Number.isFinite(num) || num <= 0) return []
  const count = Math.ceil(num)
  const fullLength = Math.floor(value)
  const list: number[] = []
  for (let index = 0; index < count; index++) {
    if (index < fullLength) list.push(1)
    else if (index === fullLength && props.allowHalf && value % 1 !== 0) list.push(0.5)
    else list.push(0)
  }
  return list
})

const activeIconGlyph = computed(() => {
  const name = props.activeIcon
  if (!name || name.includes('/')) return ''
  return iconCodepoints[name] || ''
})

/** 选中色：数组按总分 60% 阈值取色；渐变只在非 App 且图标是字体字形时启用文字着色。 */
const activePaint = computed(() =>
  resolveRateActivePaint({
    activeColor: props.activeColor,
    modelValue: props.modelValue,
    num: props.num,
    readToken,
    fallback: activeColorFallback.value,
    gradientText: supportsGradientText && activeIconGlyph.value !== ''
  })
)

/** 未选中色：旧 rate-color 解析为 $filled-extra-strong = $coolgrey-4；渐变同样只取首个有效色。 */
const inactivePaint = computed(() =>
  resolveRateColor({
    value: props.color,
    readToken,
    fallback: inactiveColorFallback.value
  })
)
const inactiveColor = computed(() => inactivePaint.value.solid)

const DIAGNOSTIC_MESSAGES: Record<RateColorDiagnostic, string> = {
  'empty-active-color-array': '[wd-rate] activeColor 不接受空数组，已回退默认选中色',
  'invalid-gradient': '[wd-rate] activeColor 线性渐变无法解析，已回退默认选中色',
  'missing-token': '[wd-rate] activeColor 引用的主题令牌不存在，已回退默认选中色'
}
const warnedDiagnostics = new Set<RateColorDiagnostic>()
const diagnostics = computed<RateColorDiagnostic[]>(() => [...inactivePaint.value.diagnostics, ...activePaint.value.diagnostics])
watch(
  diagnostics,
  (codes) => {
    for (const code of codes) {
      if (warnedDiagnostics.has(code)) continue
      warnedDiagnostics.add(code)
      console.warn(DIAGNOSTIC_MESSAGES[code])
    }
  },
  { immediate: true }
)

let warnedModelValue = false
watch(
  () => props.modelValue,
  (value) => {
    if (value === null || typeof value === 'number' || warnedModelValue) return
    warnedModelValue = true
    console.warn('[wd-rate] modelValue 不是 number，已按空评分显示，且不会自动转换父级值')
  },
  { immediate: true }
)

// 尺寸的四个最终 CSS 属性必须同值，随后把该值统一落到条目、Icon、字形与命中几何。
const sizeWidthCssEnabled = computed(() => !props.size && theme.enabled('size-width').value)
const sizeHeightCssEnabled = computed(() => !props.size && theme.enabled('size-height').value)
const sizeFontCssEnabled = computed(() => !props.size && theme.enabled('size-font-size').value)
const sizeLineCssEnabled = computed(() => !props.size && theme.enabled('size-line-height').value)
const sizeCssEnabled = computed(() => sizeWidthCssEnabled.value && sizeHeightCssEnabled.value && sizeFontCssEnabled.value && sizeLineCssEnabled.value)
const sizeRevision = computed(() =>
  JSON.stringify([
    'rate-size',
    tokens.value['rate-size'],
    props.size,
    sizeWidthCssEnabled.value,
    sizeHeightCssEnabled.value,
    sizeFontCssEnabled.value,
    sizeLineCssEnabled.value
  ])
)
const sizeFallback = computed(() => (props.size ? addUnit(props.size) : theme.use('size-font-size').value))
const sizeWidthBridge = useResolvedStyleProperty('width', sizeRevision, sizeFallback, sizeWidthCssEnabled)
const sizeHeightBridge = useResolvedStyleProperty('height', sizeRevision, sizeFallback, sizeHeightCssEnabled)
const sizeFontBridge = useResolvedStyleProperty('font-size', sizeRevision, sizeFallback, sizeFontCssEnabled)
const sizeLineBridge = useResolvedStyleProperty('line-height', sizeRevision, sizeFallback, sizeLineCssEnabled)
const resolvedSize = computed(() => {
  const values = [sizeWidthBridge.value.value, sizeHeightBridge.value.value, sizeFontBridge.value.value, sizeLineBridge.value.value]
  return values.every((value) => value === values[0]) ? values[0] : sizeFallback.value
})
function onSizeResolved(values: Record<string, string>, revision?: string) {
  sizeWidthBridge.onResolved(values, revision)
  sizeHeightBridge.onResolved(values, revision)
  sizeFontBridge.onResolved(values, revision)
  sizeLineBridge.onResolved(values, revision)
}
const resolvedSpace = computed(() => (props.space === undefined || props.space === '' ? theme.use('item-space').value : addUnit(props.space)))
function itemClass(index: number): string {
  if (index === rateList.value.length - 1 || (props.space !== undefined && props.space !== '')) return ''
  return theme.class('item-space').value
}

const isDisabled = computed(() => effectiveDisabled.value)

/** 禁用态透明度只在 is-disabled 时进入主题通道；类名与内联回退成对出现。 */
const rootTokenClasses = computed(() => (isDisabled.value ? [theme.class('disabled-opacity', { explicit: props.customStyle }).value] : []))
const rootClass = computed(() => {
  const classes = ['wd-rate', ...rootTokenClasses.value]
  if (props.block) classes.push('wd-rate--block')
  if (isDisabled.value) classes.push('is-disabled')
  return classes.join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  // 禁用透明度由 .wd-rate--disabled-opacity 承担；未验收平台继续内联具体值。
  if (isDisabled.value) Object.assign(style, theme.style('disabled-opacity').value)
  return styleToString(style) + props.customStyle
})

/** 最后一个星星不留右间距；space 支持 number（按 px）与带单位字符串。 */
function itemStyle(index: number) {
  const spacing = props.space === undefined || props.space === '' ? theme.style('item-space').value['margin-right'] : addUnit(props.space)
  return styleToString({
    width: resolvedSize.value,
    height: resolvedSize.value,
    ...(index === rateList.value.length - 1 ? { 'margin-right': '0px' } : spacing !== undefined ? { 'margin-right': spacing } : {})
  })
}

function fillStyle(fill: number) {
  return styleToString({ width: fill >= 1 ? '100%' : '50%' })
}

/** allowHalf 时右半区从 50% 开始，否则整块都是整星热区。 */
const restZoneStyle = computed(() => (props.allowHalf ? styleToString({ left: '50%', width: '50%' }) : styleToString({ left: '0%', width: '100%' })))

const showGradientGlyph = computed(() => supportsGradientText && activePaint.value.gradient !== '' && activeIconGlyph.value !== '')

/** 非 App 的局部字形着色：宽高、字号、行高按 Icon 的尺寸对齐，渐变只放在 background-image。 */
const gradientStyle = computed(() =>
  styleToString({
    width: resolvedSize.value,
    height: resolvedSize.value,
    'font-size': resolvedSize.value,
    'line-height': resolvedSize.value,
    'background-image': activePaint.value.gradient
  })
)

const rects = ref<RateRects>(null)

function toRect(value: unknown): RateRect | null {
  if (!value || typeof value !== 'object') return null
  const source = value as Record<string, unknown>
  return { left: Number(source.left), top: Number(source.top), width: Number(source.width), height: Number(source.height) }
}

/** 只查询本实例内部节点 id；不使用全局选择器，避免同页多实例互相命中。 */
function readRects(ids: readonly string[], done: (value: RateRects) => void) {
  try {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      done(null)
      return
    }
    const query = uni.createSelectorQuery().in(scope)
    for (const id of ids) query.select('#' + id).boundingClientRect()
    query.exec((values) => done(Array.isArray(values) ? values.map(toRect) : null))
  } catch {
    done(null)
  }
}

const measure = createRateMeasure(readRects, (value) => {
  rects.value = value
  applyPendingPoint()
})

let touching = false
let suppressClick = false
let lastEmittedValue: number | null = null
let pendingClientX: number | null = null
let touchOrigin: { clientX: number; clientY: number } | null = null

function requestRects() {
  const ids: string[] = []
  for (let index = 0; index < rateList.value.length; index++) ids.push(itemId(index))
  if (ids.length === 0) {
    measure.reset()
    return
  }
  void measure.update(ids)
}

/** 测量晚于首次滑动时，只补算最近一次触点，不追放历史位置。 */
function applyPendingPoint() {
  if (!touching || props.readonly || effectiveDisabled.value || pendingClientX === null) return
  const clientX = pendingClientX
  pendingClientX = null
  const hit = hitTestRate(rects.value, clientX, props.allowHalf)
  if (!hit) return
  applyDragValue(hit.value)
}

/**
 * 一次手势内同值不重复触发，避免旧版每个 touchmove 都发一次相同 change；
 * 首次滑动仍会确认命中的值。
 */
function applyDragValue(value: number) {
  suppressClick = true
  if (value === lastEmittedValue) return
  lastEmittedValue = value
  updateValue(value)
}

function handleTouchStart(event: unknown) {
  if (props.readonly || isDisabled.value) return
  touchOrigin = readRateTouch(event)
  touching = true
  suppressClick = false
  lastEmittedValue = null
  pendingClientX = null
  // 手势开始时丢弃上一次矩形：首次测量返回前不按旧布局命中，返回后只补算最近触点。
  rects.value = null
  requestRects()
}

/** 不调用 preventDefault：横向评分不能锁死页面竖向滚动。 */
function handleTouchMove(event: unknown) {
  if (!touching || props.readonly || isDisabled.value) return
  const touch = readRateTouch(event)
  if (!touch) return
  const { clientX, clientY } = touch
  if (touchOrigin) {
    const dx = Math.abs(clientX - touchOrigin.clientX)
    const dy = Math.abs(clientY - touchOrigin.clientY)
    if (dy > 4 && dy > dx) {
      handleTouchEnd()
      suppressClick = true
      return
    }
    if (dx > 4) touchOrigin = null
  }
  const hit = hitTestRate(rects.value, clientX, props.allowHalf)
  if (!hit) {
    pendingClientX = clientX
    return
  }
  pendingClientX = null
  applyDragValue(hit.value)
}

function handleTouchEnd() {
  touching = false
  pendingClientX = null
  measure.invalidate()
}

/**
 * 点击只由热区决定，不依赖测量结果。
 * 手势里已经产生过拖动值时才吞掉随后合成的 click；普通点按不带 suppressClick，不会误删。
 */
function handleZoneClick(index: number, half: boolean) {
  if (suppressClick) {
    suppressClick = false
    return
  }
  if (props.readonly || isDisabled.value) return
  const value = half ? index + 0.5 : index + 1
  let next = value
  if (props.clearable) {
    const minValue = props.allowHalf ? 0.5 : 1
    if (next === props.modelValue && next === minValue) next = 0
  }
  updateValue(next)
}

function updateValue(value: number) {
  emit('update:modelValue', value)
  emit('change', { value })
}

// num / size / space 会改变星星数量或几何，重新测量前先丢弃旧矩形。
watch(
  [
    () => props.num,
    resolvedSize,
    resolvedSpace,
    () => props.allowHalf,
    () => props.readonly,
    () => effectiveDisabled.value,
    () => rateList.value.length
  ],
  () => {
    touching = false
    pendingClientX = null
    measure.reset()
  },
  { flush: 'sync' }
)

onBeforeUnmount(() => {
  touching = false
  pendingClientX = null
  measure.dispose()
})
</script>

<style lang="scss">
@use './index.scss';
</style>
