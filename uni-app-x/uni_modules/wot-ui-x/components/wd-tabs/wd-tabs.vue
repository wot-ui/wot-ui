<template>
  <view :class="['wd-tabs', props.customClass]" :style="rootStyle">
    <scroll-view
      class="wd-tabs__scroller"
      :direction="slidable ? 'horizontal' : 'none'"
      :scroll-left="scrollLeft"
      :show-scrollbar="props.showScrollbar"
    >
      <view class="wd-tabs__nav" :class="slidable ? 'wd-tabs__nav--slidable' : 'wd-tabs__nav--fixed'">
        <view
          v-for="item in ordered"
          :id="item.id + '-nav'"
          :key="item.id"
          class="wd-tabs__nav-item"
          :class="{ 'wd-tabs__nav-item--slidable': slidable }"
          :style="itemStyle"
          @click="handleSelect(item.id)"
        >
          <text :id="item.id + '-title'" class="wd-tabs__title" :class="titleClass(item)" :style="titleStyle(item)">{{ item.title }}</text>
        </view>
        <view class="wd-tabs__line" :class="lineClass" :style="lineStyle" />
      </view>
    </scroll-view>
    <view ref="panels" class="wd-tabs__panels"><slot /></view>
  </view>
</template>
<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, watch } from 'vue'
import { tabsProps, type TabsChange, type TabsExpose, type TabsOrderSnapshot } from './types'
import { createTabRegistry, tabsKey, type OrderedTab, type TabName, type TabsOrderError } from './registry'
import type { TabElement } from './order'
// #ifdef APP
import { readElementOrder } from './order'
// #endif
// #ifndef APP
// #ifndef MP-WEIXIN || MP-ALIPAY
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif
import { usePageLifecycleRelay } from '../../composables/use-page-lifecycle-relay'
import { addUnit, styleToString } from '../../common/props'
import { createIndicatorController, readIndicatorLayout, type IndicatorLayout } from './indicator'
import { useChildren } from '../../composables/use-children'
import { componentBackground } from '../../styles/theme'
import { useComponentTheme } from '../../styles/theme-role'
import { tabsTheme } from './theme.generated'
import { useGlobalConfig } from '../../composables/use-global-config'
defineOptions({ name: 'wd-tabs', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(tabsProps)
const emit = defineEmits<{
  'update:modelValue': [value: TabName]
  change: [value: TabsChange]
  click: [value: TabsChange]
  disabled: [value: TabsChange]
  error: [value: TabsOrderError]
}>()
const { tokens } = useGlobalConfig()
const theme = useComponentTheme(tabsTheme)
/** 根节点背景读取组件级变量；customStyle 仍后置覆盖。 */
const rootStyle = computed(() => {
  const roleBackground = theme.style('nav-bg').value
  const legacyBackground = componentBackground(tokens.value, 'tabs-nav-bg')
  return (
    styleToString({
      ...(roleBackground['background-color'] ? (legacyBackground.startsWith('var(') ? { 'background-color': legacyBackground } : roleBackground) : {})
    }) + props.customStyle
  )
})
const panels = shallowRef<TabElement | null>(null)
const instance = getCurrentInstance()
const scope = instance?.proxy
const ordered = shallowRef<OrderedTab[]>([])
const slidable = computed(() => props.slidable === 'always' || ordered.value.length > props.slidableNum)
const scrollLeft = ref(0)
let lastScroll: { id: string; target: number } | null = null
const activeId = ref('')
const status = ref<TabsOrderSnapshot['status']>('pending')
let strategy: TabsOrderSnapshot['strategy'] = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN || MP-ALIPAY
strategy = 'registration'
// #endif
let mounted = false
let pageVisible = true
let queued = false
let refreshAfterQuery = false
let request = 0
let intent = 0
let inFlight: { request: number; seq: number } | null = null
let normalize: { seq: number; value: TabName } | null = null
let normalizeSignature = ''
let lastError = ''
const lineLayout = shallowRef<IndicatorLayout | null>(null)
const lineAnimated = ref(false)
/** 仅在选择或几何变化时定位，让用户能滑离当前标签自由浏览。 */
function positionNav(scroll: IndicatorLayout['scroll']) {
  if (!scroll) {
    lastScroll = null
    if (!slidable.value) scrollLeft.value = 0
    return
  }
  const id = activeId.value
  const { target, current } = scroll
  if (lastScroll?.id === id && Math.abs(lastScroll.target - target) < 0.5) return
  const placement = { id, target }
  lastScroll = placement
  if (scrollLeft.value === target && Math.abs(current - target) >= 1) {
    // 手动滑动不更新绑定值；先同步真实位置，再重新下发同一目标。
    scrollLeft.value = current
    nextTick(() => {
      if (mounted && lastScroll === placement) scrollLeft.value = target
    })
  } else {
    scrollLeft.value = target
  }
}
const indicator = createIndicatorController(
  (id, done) => readIndicatorLayout(scope, id, done, slidable.value),
  (layout, animate) => {
    positionNav(layout?.scroll)
    const previous = lineLayout.value
    if (
      previous !== layout &&
      (!previous ||
        !layout ||
        previous.center !== layout.center ||
        previous.offsetY !== layout.offsetY ||
        previous.itemWidth !== layout.itemWidth ||
        previous.textWidth !== layout.textWidth)
    )
      lineLayout.value = layout
    lineAnimated.value = animate
  }
)
/** 外部显隐或布局变化后可重测；沿用旧版公开方法。 */
async function updateLineStyle(animation = true) {
  if (!mounted || !pageVisible) return
  await nextTick()
  if (mounted && pageVisible) await indicator.update(activeId.value, animation)
}
async function scrollIntoView() {
  if (!slidable.value) return
  lastScroll = null
  await updateLineStyle(false)
}
const registry = createTabRegistry(
  (done) => {
    // #ifdef APP
    done(readElementOrder(panels.value))
    // #endif
    // #ifndef APP
    // #ifndef MP-WEIXIN || MP-ALIPAY
    done(readVNodeOrder(instance))
    // #endif
    // #endif
    // #ifdef MP-WEIXIN || MP-ALIPAY
    // 小程序按注册顺序展示；纯 key 移动不改变顺序，重新挂载项追加。
    done(registry.collection.snapshot().map((entry) => entry.id))
    // #endif
  },
  (error) => {
    status.value = 'failed'
    activeId.value = ''
    indicator.reset()
    if (lastError !== error.code) emit('error', error)
    lastError = error.code
  }
)
function resolveTarget(value: TabName, items: OrderedTab[]) {
  const named = items.findIndex((item) => item.name != null && item.name === value)
  if (named >= 0) return { index: named, exact: true }
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < items.length) return { index: value, exact: true }
  return { index: 0, exact: false }
}
function resolveIndex(value: TabName, items: OrderedTab[]) {
  return resolveTarget(value, items).index
}
function activate(index: number, items: OrderedTab[], notify: boolean) {
  const item = items[index]
  if (!item) {
    activeId.value = ''
    indicator.reset()
    return
  }
  // 禁用阻止切换，不撤销已经显示的活动面板。
  if (item.disabled) return
  if (notify) lastScroll = null
  activeId.value = item.id
  void updateLineStyle()
  if (notify && item.value !== props.modelValue) {
    emit('change', { index, name: item.value })
    emit('update:modelValue', item.value)
  }
}
/** 初始化/外部绑定才创建规范化请求；结构、布局和标题更新不重复通知。 */
function requestNormalize(value: TabName) {
  normalize = { seq: ++intent, value }
  normalizeSignature = ''
  schedule()
}
/** 只消费与当前绑定值一致的请求，父级已回显或请求已被替代时保持待定。 */
function consumeNormalize(value: TabName) {
  const pending = normalize
  if (!pending || pending.value !== value) return null
  normalize = null
  return pending
}
/** 成功顺序快照上定位当前绑定值；只有显式外部请求且解析值不同才回写。 */
function apply(items: OrderedTab[]) {
  const value = props.modelValue
  const target = resolveTarget(value, items)
  const item = items[target.index]
  if (!item) {
    activeId.value = ''
    indicator.reset()
    normalizeSignature = ''
    return
  }
  // 请求命中禁用项：保留当前活动面板，也不声明成功规范化。
  if (item.disabled) {
    normalizeSignature = ''
    consumeNormalize(value)
    return
  }
  activate(target.index, items, false)
  const pending = normalize
  if (!pending || pending.value !== value) {
    normalizeSignature = ''
    return
  }
  if (item.value === value) {
    normalize = null
    normalizeSignature = ''
    return
  }
  // 名称不存在或索引越界会回退首项；分批注册时要求连续两次快照一致，避免提前回写临时首项。
  if (!target.exact) {
    const signature = items.map((entry) => entry.id + ':' + entry.value).join('|')
    if (normalizeSignature !== signature) {
      normalizeSignature = signature
      schedule()
      return
    }
  }
  normalize = null
  normalizeSignature = ''
  emit('change', { index: target.index, name: item.value })
  emit('update:modelValue', item.value)
}
/** 查询完成前只保留展示快照；所有点击都重新确认顺序，不按旧索引切换。 */
async function query() {
  const current = ++request
  const seq = intent
  inFlight = { request: current, seq }
  await nextTick()
  if (!mounted || current !== request || seq !== intent) {
    if (inFlight?.request === current) inFlight = null
    return null
  }
  const items = await registry.refresh()
  if (inFlight?.request === current) inFlight = null
  if (!mounted || current !== request || seq !== intent || !items) return null
  lastError = ''
  status.value = 'ready'
  if (
    ordered.value.length !== items.length ||
    items.some((item, index) => {
      const previous = ordered.value[index]
      return (
        item.id !== previous.id ||
        item.name !== previous.name ||
        item.value !== previous.value ||
        item.title !== previous.title ||
        item.disabled !== previous.disabled
      )
    })
  ) {
    ordered.value = items
  }
  return items
}
/** 成员变化落在请求处理中时，等当前请求结束后再按最新结构确认一次。 */
function flushDeferred() {
  if (!refreshAfterQuery) return
  refreshAfterQuery = false
  schedule()
}
async function refresh(): Promise<TabsOrderSnapshot> {
  const items = await query()
  if (items) apply(items)
  flushDeferred()
  // 被新查询取消时不能把旧快照报告为本次查询成功。
  return { status: items ? 'ready' : status.value === 'failed' ? 'failed' : 'pending', names: items ? items.map((item) => item.value) : [], strategy }
}
/** 同一 intent 的查询在途时只登记复查，避免重复调度取消正在处理的请求。 */
function schedule() {
  if (queued || !mounted) return
  queued = true
  nextTick(() => {
    queued = false
    if (!mounted) return
    if (inFlight?.seq === intent) {
      refreshAfterQuery = true
      return
    }
    void refresh()
  })
}
const { members } = useChildren(tabsKey, { activeId }, registry.collection)
const stopMembership = registry.collection.subscribe(() => {
  if (activeId.value && !registry.collection.snapshot().some((entry) => entry.id === activeId.value)) {
    activeId.value = ''
    indicator.reset()
  }
  status.value = 'pending'
  // 成员变化必须重查顺序；点击/外部请求仍由各自 intent 决定最终生效者。
  schedule()
})
async function setActive(value: TabName = 0) {
  const seq = ++intent
  normalize = null
  normalizeSignature = ''
  const items = await query()
  if (!items || seq !== intent) {
    flushDeferred()
    return
  }
  activate(resolveIndex(value, items), items, true)
  flushDeferred()
}
async function handleSelect(id: string) {
  const seq = ++intent
  normalize = null
  normalizeSignature = ''
  const items = await query()
  if (!items || seq !== intent) {
    flushDeferred()
    return
  }
  const index = items.findIndex((item) => item.id === id)
  if (index < 0) {
    flushDeferred()
    return
  }
  const item = items[index]
  const payload = { index, name: item.value }
  if (item.disabled) {
    emit('disabled', payload)
    flushDeferred()
    return
  }
  activate(index, items, true)
  emit('click', payload)
  flushDeferred()
}
watch(
  () => props.modelValue,
  (value) => requestNormalize(value)
)
onMounted(() => {
  mounted = true
  requestNormalize(props.modelValue)
})
onUpdated(schedule)
usePageLifecycleRelay(
  () => {
    pageVisible = true
    void updateLineStyle(false)
  },
  () => {
    pageVisible = false
    indicator.reset()
  },
  () => {
    void updateLineStyle(false)
  }
)
onBeforeUnmount(() => {
  panels.value = null
  // 读取清空后的公开值，提交 Vapor ref 的延迟更新并释放旧引用。
  void panels.value
  mounted = false
  request++
  stopMembership()
  registry.dispose()
  // useChildren 已在先注册的卸载回调中清空成员；这里只提交本组件的旧快照。
  void members.value
  indicator.dispose()
})
const lineNode = 'wd-tabs__line'
const titleNode = 'wd-tabs__title'
const itemStyle = computed(() => styleToString(theme.style('nav-item-padding').value))
/**
 * 指示线的高度与下沿令牌覆盖 normal 与 text 两种形态（基线语义），
 * underline 用 n-2、dot 用 n-6，显式 lineWidth/lineHeight 始终优先。
 */
const lineWidthRole = computed<'nav-line-width' | null>(() =>
  props.lineWidth === undefined && props.lineTheme === 'normal' ? 'nav-line-width' : null
)
const lineHeightRole = computed<'nav-line-height' | null>(() =>
  props.lineHeight === undefined && (props.lineTheme === 'normal' || props.lineTheme === 'text') ? 'nav-line-height' : null
)
const lineBottomRole = computed<'nav-line-bottom' | null>(() =>
  props.lineTheme === 'normal' || props.lineTheme === 'text' ? 'nav-line-bottom' : null
)
const lineClass = computed(() =>
  [
    lineNode,
    lineWidthRole.value ? theme.class(lineWidthRole.value).value : '',
    lineHeightRole.value ? theme.class(lineHeightRole.value).value : '',
    lineBottomRole.value ? theme.class(lineBottomRole.value).value : ''
  ]
    .filter(Boolean)
    .join(' ')
)
const lineStyle = computed(() => {
  const layout = lineLayout.value
  const lineTheme = props.lineTheme
  const style: Record<string, string> = { ...theme.style('nav-line-bg').value }
  // 未验收时由兼容入口给出具体值；已验收时属性整体交给 SCSS。
  if (lineWidthRole.value) Object.assign(style, theme.style(lineWidthRole.value).value)
  else
    style.width =
      props.lineWidth !== undefined
        ? addUnit(props.lineWidth)
        : lineTheme === 'text'
        ? (layout?.textWidth ?? 0) + 'px'
        : lineTheme === 'underline'
        ? (layout?.itemWidth ?? 0) + 'px'
        : tokens.value['n-6']
  if (lineHeightRole.value) Object.assign(style, theme.style(lineHeightRole.value).value)
  else style.height = props.lineHeight !== undefined ? addUnit(props.lineHeight) : lineTheme === 'dot' ? tokens.value['n-6'] : tokens.value['n-2']
  style['border-radius'] = lineTheme === 'underline' && props.lineHeight === undefined ? '0px' : tokens.value['radius-full']
  // underline/dot 贴底使用静态 0px；其余形态由下沿令牌决定。
  if (lineBottomRole.value) Object.assign(style, theme.style(lineBottomRole.value).value)
  else style.bottom = '0px'
  const visible = !!layout && !!activeId.value && (lineTheme !== 'text' || layout.textWidth > 0 || props.lineWidth !== undefined)
  // 中心位置交给 left，避免 Android 将连续 translate 的水平分量覆盖。
  // 保留百分比居中，使自定义 px/rpx/% 宽度无需在逻辑层换算。
  style.left = (layout?.center ?? 0) + 'px'
  style.transform = 'translate(-50%,' + (layout?.offsetY ?? 0) + 'px)'
  style.opacity = visible ? '1' : '0'
  style['transition-duration'] = lineAnimated.value ? '300ms' : '0ms'
  return styleToString(style)
})
/** 标题颜色令牌三态互斥；显式 color/inactiveColor 生效时不挂令牌类，由内联值优先。 */
function titleColorRole(item: OrderedTab, active: boolean): 'nav-color-disabled' | 'nav-color-active' | 'nav-color' | null {
  if (item.disabled) return 'nav-color-disabled'
  if (active) return props.color ? null : 'nav-color-active'
  return props.inactiveColor ? null : 'nav-color'
}
function titleClass(item: OrderedTab) {
  const active = activeId.value === item.id
  const colorRole = titleColorRole(item, active)
  return [titleNode, colorRole ? theme.class(colorRole).value : '', active ? theme.class('nav-font-weight-active').value : '']
    .filter(Boolean)
    .join(' ')
}
function titleStyle(item: OrderedTab) {
  const active = activeId.value === item.id
  const colorRole = titleColorRole(item, active)
  const style: Record<string, string> = {}
  const explicitColor = item.disabled ? '' : active ? props.color : props.inactiveColor
  // 禁用项忽略 color/inactiveColor，与旧版一致。
  if (explicitColor) style.color = explicitColor
  else if (colorRole) Object.assign(style, theme.style(colorRole).value)
  Object.assign(style, theme.style('nav-item-font-size').value)
  Object.assign(style, theme.style('nav-item-line-height').value)
  if (active) Object.assign(style, theme.style('nav-font-weight-active').value)
  else style['font-weight'] = '400'
  return styleToString(style)
}
defineExpose<TabsExpose>({ setActive, refresh, updateLineStyle, scrollIntoView })
</script>
<style lang="scss">
@use './index.scss';
</style>
