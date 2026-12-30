<template>
  <view ref="root" class="wd-collapse" :class="[rootClass, props.customClass]" :style="rootStyle">
    <view v-if="props.viewmore" class="wd-collapse__content" :class="contentClass" :style="contentStyle">
      <slot />
    </view>
    <slot v-else />
    <view v-if="props.viewmore" class="wd-collapse__more" :style="moreStyle" @click="handleMore">
      <!-- 自定义展开按钮；未启用时使用内置文案与箭头 -->
      <view v-if="props.useMoreSlot" :class="props.customMoreSlotClass"><slot name="more" /></view>
      <template v-else>
        <text class="wd-collapse__more-text" :style="moreTextStyle">{{ moreText }}</text>
        <view class="wd-collapse__arrow" :class="arrowClass">
          <WotStyleResolver
            v-if="arrowSizeCssEnabled"
            :key="arrowSizeRevision"
            class="wd-collapse__icon-size-probe"
            :revision="arrowSizeRevision"
            :properties="['font-size']"
            @resolved="onArrowSizeResolved"
          />
          <wd-icon class="wd-collapse__icon" name="down" :size="arrowSize" :color="arrowColor" />
        </view>
      </template>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, shallowRef, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import {
  collapseKey,
  collapseProps,
  type CollapseExpose,
  type CollapseItemEntry,
  type CollapseProvide,
  type CollapseProps,
  type CollapseToggleAllOptions,
  type CollapseValue
} from './types'
import type { CollapseElement } from './order'
import { createChildCollection } from '../../common/child-collection'
import { useChildren } from '../../composables/use-children'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCollapseTheme } from '../../styles/generated/theme-web-collapse.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { collapseTheme } from './theme.generated'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useTranslate } from '../../composables/use-translate'
// #ifdef APP
import { readElementOrder } from './order'
// #endif
// #ifndef APP
// #ifndef MP-WEIXIN
import { readVNodeOrder } from './order-vnode'
// #ifdef WEB
import { observeVNodeOrder } from './order-vnode'
// #endif
// #endif
// #endif

const { translate } = useTranslate('collapse')

defineOptions({ name: 'wd-collapse', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(collapseProps)
const emit = defineEmits<{
  'update:modelValue': [value: CollapseValue]
  change: [value: { value: CollapseValue }]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCollapseTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCollapseTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(collapseTheme, themeTokens)

/** 与旧版 isDef 一致：undefined / null 视为未受控。 */
function isDefined(value: unknown): boolean {
  return value !== undefined && value !== null
}

function defaultValue(): CollapseValue {
  if (props.viewmore) return false
  return props.accordion ? '' : []
}

const innerValue = shallowRef<CollapseValue>(defaultValue())
const currentValue = computed<CollapseValue>(() => (isDefined(props.modelValue) ? (props.modelValue as CollapseValue) : innerValue.value))

/* 旧版 is-viewmore 改成平坦 BEM 变体；内边距令牌落在这个变体上。 */
const rootClass = computed(() => (props.viewmore ? 'wd-collapse wd-collapse--viewmore' : 'wd-collapse'))

const rootStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(themeTokens.value, 'collapse-bg')
  const style: Record<string, string> = {
    ...(roleBackground['background-color'] ? (legacyBackground.startsWith('var(') ? { 'background-color': legacyBackground } : roleBackground) : {})
  }
  if (props.viewmore) Object.assign(style, theme.style('padding').value)
  return styleToString(style) + props.customStyle
})

/* 折叠态用平坦变体标记，裁剪高度仍由逻辑层计算后内联。 */
const contentClass = computed(() => (currentValue.value ? 'wd-collapse__content' : 'wd-collapse__content wd-collapse__content--retract'))

/**
 * 旧版用 -webkit-line-clamp 限制行数，原生 view 不保证支持 box 布局的 clamp。
 * 这里用“行数 × 行高”的显式高度 + overflow 裁剪实现同等可见范围；行高不是 px 时
 * 关闭裁剪，宁可完整显示也不截断（差异记录在 01-handoff.md）。
 */
const collapsedHeight = computed(() => {
  if (currentValue.value) return 0
  if (!(props.lineNum > 0)) return 0
  const match = /^(-?\d+(?:\.\d+)?)px$/.exec(String(themeTokens.value['typography-label-line-height-size-large']).trim())
  const lineHeight = match ? Number(match[1]) : null
  return lineHeight && lineHeight > 0 ? lineHeight * props.lineNum : 0
})

const contentStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style('body-font-size').value,
    ...theme.style('body-color').value,
    // 行高没有声明消费者的组件令牌，仍是几何计算的输入，保留具体值。
    'line-height': themeTokens.value['typography-label-line-height-size-large']
  }
  if (collapsedHeight.value > 0) style.height = `${collapsedHeight.value}px`
  return styleToString(style)
})

const moreText = computed(() => translate(currentValue.value ? 'retract' : 'expand'))
const moreStyle = computed(() => styleToString(theme.style('more-margin-top').value))
const moreTextStyle = computed(() =>
  styleToString({
    ...theme.style('more-font-size').value,
    ...theme.style('more-color').value,
    ...theme.style('more-text-margin-right').value
  })
)
const arrowClass = computed(() => (currentValue.value ? 'wd-collapse__arrow wd-collapse__arrow--retract' : 'wd-collapse__arrow'))
const arrowSizeFallback = theme.use('arrow-font-size')
const arrowSizeCssEnabled = theme.enabled('arrow-font-size')
const arrowSizeRevision = computed(() => JSON.stringify(['collapse-arrow-size', arrowSizeFallback.value, arrowSizeCssEnabled.value]))
const arrowSizeBridge = useResolvedStyleProperty('font-size', arrowSizeRevision, arrowSizeFallback, arrowSizeCssEnabled)
const arrowSize = arrowSizeBridge.value
function onArrowSizeResolved(values: Record<string, string>, revision?: string) {
  arrowSizeBridge.onResolved(values, revision)
}
const arrowColor = computed(() => themeTokens.value['icon-main'])

const collection = createChildCollection<CollapseItemEntry>()
const order = shallowRef<string[]>([])
const context: CollapseProvide = { props: props as Readonly<CollapseProps>, currentValue, order, toggle }
const { members } = useChildren<CollapseProvide, CollapseItemEntry>(collapseKey, context, collection)

const root = shallowRef<CollapseElement | null>(null)
const instance = getCurrentInstance()
let mounted = false
let scheduled = false
let stopped = false
let orderReady = false
let warned = false
let stopOrderObserver: (() => void) | undefined

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

/**
 * 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信回落到注册顺序。
 * App/Web 查询不完整时清空顺序，不能把注册顺序伪装成渲染顺序。
 */
function readOrder(): string[] | null {
  let ids: string[] | null = null
  // #ifdef APP
  ids = readElementOrder(root.value)
  // #endif
  // #ifndef APP
  // #ifndef MP-WEIXIN
  ids = readVNodeOrder(instance)
  // #endif
  // #endif
  // #ifdef MP-WEIXIN
  ids = registeredIds()
  // #endif
  return ids
}

function refresh() {
  if (!mounted || stopped) return
  const registered = registeredIds()
  const tree = readOrder()
  const known = new Set(registered)
  const own = tree?.filter((id) => known.has(id))
  orderReady = !!own && own.length === registered.length && new Set(own).size === own.length
  const next = orderReady ? own! : []
  if (!orderReady && !warned) {
    console.warn('[wd-collapse] 顺序查询不完整，isFirst 与 toggleAll 暂不可用；展开身份仍按 name 匹配')
    warned = true
  }
  if (orderReady) warned = false
  if (next.length !== order.value.length || next.some((id, index) => id !== order.value[index])) order.value = next
}

function schedule() {
  if (!mounted || scheduled || stopped) return
  scheduled = true
  nextTick(() => {
    scheduled = false
    refresh()
  })
}

const stopSubscription = collection.subscribe(schedule)

onMounted(() => {
  mounted = true
  // #ifdef WEB
  stopOrderObserver = observeVNodeOrder(instance, schedule)
  // #endif
  schedule()
})
onUpdated(schedule)
onBeforeUnmount(() => {
  stopped = true
  stopOrderObserver?.()
  stopSubscription()
})

/**
 * 按局部顺序返回成员；顺序查询未完成或失败时，未进入快照的成员按注册顺序补在末尾，
 * 不丢成员、也不把注册顺序当作跨端渲染顺序。
 */
function orderedEntries(): CollapseItemEntry[] {
  const pending = new Map(members.value.map((entry) => [entry.id, entry]))
  const ordered: CollapseItemEntry[] = []
  for (const id of order.value) {
    const entry = pending.get(id)
    if (!entry) continue
    ordered.push(entry)
    pending.delete(id)
  }
  for (const entry of pending.values()) ordered.push(entry)
  return ordered
}

/**
 * 更新绑定值：未受控时同步内部值；受控时只发事件，不写本地替代值。
 * 事件顺序与旧版一致：先 update:modelValue，再 change。
 */
function updateChange(next: CollapseValue) {
  if (!isDefined(props.modelValue)) innerValue.value = next
  emit('update:modelValue', next)
  emit('change', { value: next })
}

/**
 * 切换单个面板：手风琴只保留一个 name，其余模式按数组增删。
 * @param name 唯一标识符
 * @param expanded 是否展开
 */
function toggle(name: string, expanded: boolean) {
  const value = currentValue.value
  if (props.accordion) {
    updateChange(name === value ? '' : name)
    return
  }
  const active = Array.isArray(value) ? value : []
  if (expanded) {
    updateChange(active.concat(name))
    return
  }
  updateChange(active.filter((item) => item !== name))
}

/**
 * 切换所有面板展开状态，传 true 为全部展开，false 为全部收起，不传参为全部切换。
 * 手风琴模式保持旧版空操作；skipDisabled 保留禁用项现状。
 */
const toggleAll = (options: CollapseToggleAllOptions = {}) => {
  if (props.accordion) return
  refresh()
  if (!orderReady) return
  const normalized = typeof options === 'boolean' ? { expanded: options } : options
  const { expanded, skipDisabled } = normalized
  const names: string[] = []
  orderedEntries().forEach((entry, index) => {
    // 旧版对空 name 回落到注册下标；这里沿用同样兜底，但不新增公共 index 属性。
    const name = entry.getName() || String(index)
    if (skipDisabled && entry.isDisabled()) {
      if (entry.getExpanded()) names.push(name)
      return
    }
    const target = expanded === undefined ? !entry.getExpanded() : expanded
    if (target) names.push(name)
  })
  updateChange(names)
}

/** 查看更多点击：展开/收起整个内容区。 */
function handleMore() {
  updateChange(!currentValue.value)
}

watch(
  () => props.modelValue,
  (value) => {
    if (!isDefined(value)) return
    if (props.accordion && typeof value !== 'string') {
      console.error('accordion value must be string')
    } else if (!props.accordion && !props.viewmore && !Array.isArray(value)) {
      console.error('value must be Array')
    }
  },
  { deep: true }
)

watch([() => props.accordion, () => props.viewmore], () => {
  if (!isDefined(props.modelValue)) innerValue.value = defaultValue()
})

watch(
  () => props.lineNum,
  (value) => {
    if (!(value > 0)) console.error('lineNum must greater than 0')
  },
  { immediate: true }
)

defineExpose<CollapseExpose>({ toggleAll })
</script>

<style lang="scss">
@use './index.scss';
</style>
