<template>
  <view :class="['wd-tabs', props.customClass]" :style="mapMinHeight + rootStyle">
    <view v-if="props.sticky" :id="boxId" class="wd-tabs__box" />
    <view v-if="props.sticky" :id="targetId" class="wd-tabs__sticky-target" :style="targetStyle" />
    <view v-if="spacerHeight" :style="spacerHeight" />
    <view
      :id="headerId"
      class="wd-tabs__header"
      :class="{ 'wd-tabs__header--sticky': props.sticky }"
      :style="headerStyle"
      @touchmove="panelSwipe.cancelAncestors"
    >
      <view :id="barId" class="wd-tabs__header-row">
        <view class="wd-tabs__nav-viewport">
          <scroll-view
            class="wd-tabs__scroller"
            :key="navScrollKey"
            :direction="navDirection"
            :scroll-with-animation="scrollAnimated"
            :scroll-left="scrollLeft"
            :show-scrollbar="props.showScrollbar"
            @touchstart="interruptNav(true)"
            @touchmove="interruptNav(true)"
            @mousedown="interruptNav(true)"
            @wheel="interruptNav(true)"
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
                <view class="wd-tabs__title-wrap">
                  <text :id="item.id + '-title'" class="wd-tabs__title" :class="titleClass(item)" :style="titleStyle(item)">{{ item.title }}</text>
                  <view v-if="item.badgeProps" class="wd-tabs__badge">
                    <wd-badge v-bind="item.badgeProps" :custom-style="'width:100%;height:100%;' + (item.badgeProps.customStyle || '')">
                      <view class="wd-tabs__badge-anchor" />
                    </wd-badge>
                  </view>
                </view>
              </view>
              <view :key="lineRevision" class="wd-tabs__line" :class="lineClass" :style="lineStyle" />
            </view>
          </scroll-view>
          <view
            v-if="showMapButton && !mapOpen"
            class="wd-tabs__map-fade"
            :class="{ 'wd-tabs__map-fade--gradient': fadeIsGradient }"
            :style="fadeStyle"
          />
          <view v-if="mapOpen" class="wd-tabs__map-header" :style="mapHeaderStyle">
            <text class="wd-tabs__map-title" :style="mapTitleStyle">{{ props.mapTitle || translate('all') }}</text>
          </view>
        </view>
        <view v-if="showMapButton" class="wd-tabs__map-btn" :style="mapButtonStyle" @click="mapOpen = !mapOpen">
          <view class="wd-tabs__map-arrow" :class="{ 'wd-tabs__map-arrow--open': mapOpen }" :style="mapArrowStyle">
            <wd-icon name="down" :size="tokens['tabs-map-arrow-size']" :color="tokens['tabs-map-arrow-color']" />
          </view>
          <button class="wd-tabs__map-hit">{{ props.mapTitle || translate('all') }}</button>
        </view>
      </view>
      <scroll-view v-if="mapOpen" :id="mapId" direction="vertical" class="wd-tabs__map-scroll" :style="mapScrollStyle">
        <view class="wd-tabs__map-body" :style="mapBodyStyle">
          <view
            v-for="(row, rowIndex) in mapRows"
            :key="rowIndex"
            class="wd-tabs__map-row"
            :class="{ 'wd-tabs__map-row--spaced': rowIndex > 0 }"
            :style="rowIndex > 0 ? mapRowGap : ''"
          >
            <view
              v-for="(item, column) in row"
              :key="column"
              class="wd-tabs__map-cell"
              :class="{ 'wd-tabs__map-cell--spaced': column < 2 }"
              :style="column < 2 ? mapColumnGap : ''"
            >
              <view
                v-if="item"
                class="wd-tabs__map-nav-item"
                :class="{ 'wd-tabs__map-nav-item--disabled': item.disabled }"
                :style="mapChoiceStyle(item)"
                @click="handleSelect(item.id)"
              >
                <text class="wd-tabs__map-nav-btn" :style="mapLabelStyle(item)">{{ item.title }}</text>
              </view>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>
    <view v-if="mapOpen" class="wd-tabs__mask" :style="maskStyle" @click="mapOpen = false" />
    <view
      ref="panels"
      class="wd-tabs__panels"
      :style="props.animated ? 'position:relative;overflow:hidden;' : ''"
      @touchstart="panelSwipe.start"
      @touchmove="panelSwipe.move"
      @touchend="panelSwipe.end"
      @touchcancel="panelSwipe.cancel"
    >
      <slot />
    </view>
  </view>
</template>
<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, watch } from 'vue'
import { tabsProps, type TabsChange, type TabsExpose, type TabsOrderSnapshot } from './types'
import { createTabRegistry, tabsKey, type OrderedTab, type TabName, type TabsOrderError } from './registry'
import type { TabElement } from './order'
import { useTabPanels } from './panels'
import { usePanelSwipe } from './panel-swipe'
// #ifdef APP || (WEB && VUE3_VAPOR)
import { readElementOrder } from './order'
// #endif
// #ifndef APP || (WEB && VUE3_VAPOR)
// #ifndef MP-WEIXIN || MP-ALIPAY
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif
import { usePageLifecycleRelay } from '../../composables/use-page-lifecycle-relay'
import { addUnit, styleToString } from '../../common/props'
import { createIndicatorController, readIndicatorLayout, type IndicatorLayout } from './indicator'
import { useNavScroll } from './nav-scroll'
import { useChildren } from '../../composables/use-children'
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { tabsTheme } from './theme.generated'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTabsTheme } from '../../styles/generated/theme-web-tabs.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useTranslate } from '../../composables/use-translate'
import WdBadge from '../wd-badge/wd-badge.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { resolveTableShadowGradient } from '../wd-table/style-values'
import { useTabsHeader } from './use-tabs-header'
// #ifdef APP-ANDROID
import { createLineAlignmentCheck } from './line-alignment'
// #endif
defineOptions({ name: 'wd-tabs', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(tabsProps)
const emit = defineEmits<{
  'update:modelValue': [value: TabName]
  change: [value: TabsChange]
  click: [value: TabsChange]
  disabled: [value: TabsChange]
  error: [value: TabsOrderError]
}>()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTabsTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTabsTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(tabsTheme, tokens)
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
const navDirection = computed(() => (slidable.value ? 'horizontal' : 'none'))
let recreateScrollerOnDirectionChange = false
// #ifdef APP-ANDROID
// 原生滚动方向切换时重新创建节点，让 show-scrollbar 随新方向一同初始化。
recreateScrollerOnDirectionChange = true
// #endif
const navScrollKey = computed(() => (recreateScrollerOnDirectionChange ? navDirection.value : 'nav'))
const { translate } = useTranslate('tabs')
const showMapButton = computed(() => props.mapNum !== 0 && ordered.value.length > props.mapNum)
const mapOpen = ref(false)
watch(showMapButton, (show) => {
  if (!show) mapOpen.value = false
})
const { boxId, headerId, barId, mapId, targetId, targetStyle, position, spacerHeight, mapMinHeight, mapScrollStyle, windowWidth } = useTabsHeader(
  scope,
  props,
  () => mapOpen.value,
  () => (mapOpen.value ? [ordered.value, tokens.value, props.mapTitle] : null)
)
const mapRows = computed(() => {
  const rows: (OrderedTab | null)[][] = []
  for (let i = 0; i < ordered.value.length; i += 3) {
    rows.push([ordered.value[i], ordered.value[i + 1] ?? null, ordered.value[i + 2] ?? null])
  }
  return rows
})
function navStyles(...roles: (keyof typeof tabsTheme)[]) {
  const styles = roles.map((role) => theme.style(role))
  return computed(() => styles.map((style) => styleToString(style.value)).join(''))
}
const stickyWidthToken = theme.use('nav-sticky-width')
const stickyWidth = computed(() => {
  let width = stickyWidthToken.value
  // App 的 width 不接受 vw。等待窗口信息时先跟随容器，度量后继续受当前 Tabs 宽度约束。
  // #ifdef APP
  if (width.endsWith('vw')) width = windowWidth.value > 0 ? (parseFloat(width) * windowWidth.value) / 100 + 'px' : '100%'
  // #endif
  return 'width:' + width + ';'
})
const navBackground = computed(() => 'background-color:' + tokens.value['tabs-nav-bg'] + ';')
const headerStyle = computed(
  () => (props.sticky ? stickyWidth.value : '') + (props.sticky || mapOpen.value ? navBackground.value : '') + position.value
)
const headerPadding = navStyles('map-header-padding')
const mapHeaderStyle = computed(() => navBackground.value + headerPadding.value)
const mapTitleStyle = navStyles('map-color', 'map-header-font-size', 'map-header-line-height')
const mapButtonStyle = navStyles('map-btn-width', 'map-btn-height')
const mapArrowStyle = navStyles('duration')
const mapBodyStyle = navStyles('map-body-padding', 'map-body-bg')
const mapColumnGap = navStyles('map-nav-btn-gap')
const mapRowGap = navStyles('map-row-gap')
const maskStyle = navStyles('map-modal-bg')
const choiceStyle = navStyles('map-nav-btn-bg', 'map-nav-btn-padding', 'map-nav-btn-radius')
const disabledChoiceStyle = navStyles('map-nav-btn-disabled-opacity')
const choiceLabelStyle = navStyles('map-nav-btn-color', 'map-nav-btn-font-size', 'map-nav-btn-line-height')
const mapActiveColor = computed(() => props.color || tokens.value['tabs-nav-color-active'])
function mapChoiceStyle(item: OrderedTab) {
  let style = choiceStyle.value
  if (activeId.value === item.id) style += navBackground.value + 'border-color:' + mapActiveColor.value + ';'
  if (item.disabled) style += disabledChoiceStyle.value
  return style
}
function mapLabelStyle(item: OrderedTab) {
  const color = activeId.value === item.id ? mapActiveColor.value : props.inactiveColor
  return choiceLabelStyle.value + (color ? 'color:' + color + ';' : '')
}
const fade = theme.use('map-btn-before-bg')
const fadeIsGradient = computed(() => fade.value.startsWith('linear-gradient('))
const fadeStyle = computed(() =>
  styleToString(fadeIsGradient.value ? { 'background-image': resolveTableShadowGradient(fade.value) } : { 'background-color': fade.value })
)
const navScroll = useNavScroll(scope)
const { scrollLeft, scrollAnimated } = navScroll
let selectionPosition: 'animate' | 'snap' | 'keep' = 'animate'
let placementVersion = 0
let navIntent = 0
let browsingNav = false
let selectionOrder: Promise<OrderedTab[] | null> | null = null
const activeId = ref('')
const status = ref<TabsOrderSnapshot['status']>('pending')
let strategy: TabsOrderSnapshot['strategy'] = 'element-tree'
// #ifndef APP || (WEB && VUE3_VAPOR)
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
let normalize: { seq: number; value: TabName; navTicket: number } | null = null
let normalizeSignature = ''
let lastError = ''
const lineLayout = shallowRef<IndicatorLayout | null>(null)
const lineAnimated = ref(false)
const lineDuration = 300
const lineRevision = ref(0)
// #ifdef APP-ANDROID
const lineAlignment = createLineAlignmentCheck(scope)
// #endif
/** 仅在选择或几何变化时定位，让用户能滑离当前标签自由浏览。 */
function positionNav(scroll: IndicatorLayout['scroll'], animate: boolean) {
  if (!mounted || !pageVisible || browsingNav) return
  if (!scroll) {
    navScroll.reset()
    if (!slidable.value) scrollLeft.value = 0
    return
  }
  navScroll.position(activeId.value, scroll, animate)
}
const indicator = createIndicatorController(
  (id, done) => readIndicatorLayout(scope, id, done, slidable.value),
  (layout, animate) => {
    const previous = lineLayout.value
    // 初次测量直接就位；之后导航平滑滚动，init 仅控制经典版指示线的过渡。
    positionNav(layout?.scroll, previous !== null)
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
    // #ifdef APP-ANDROID
    if (layout) {
      const id = activeId.value
      const version = placementVersion
      lineAlignment.check(id, layout.center, version, animate ? lineDuration : 0, (center) => {
        const current = lineLayout.value
        if (!mounted || !pageVisible || activeId.value !== id || placementVersion !== version || !current) return
        // 同一个 left 可能已提交给原生。失准时用实测标题中心重建静态线，正常切换复用原节点。
        lineAnimated.value = false
        lineLayout.value = { ...current, center }
        lineRevision.value++
      })
    } else {
      lineAlignment.cancel()
    }
    // #endif
  }
)
async function measureActive(animation: boolean, requireScroll: boolean) {
  if (!mounted || !pageVisible) return
  // #ifdef APP-ANDROID
  if (requireScroll) lineAlignment.cancel()
  // #endif
  const version = placementVersion
  await nextTick()
  if (mounted && pageVisible && version === placementVersion) await indicator.update(activeId.value, animation, requireScroll)
}
/** 外部显隐或布局变化后可重测；沿用旧版公开方法。 */
function updateLineStyle(animation = true) {
  return measureActive(animation, false)
}
async function scrollIntoView() {
  if (!mounted || !pageVisible) return
  const ticket = ++navIntent
  browsingNav = false
  // 后发的定位等待已经开始的选择确认顺序，尤其是 setActive(..., false, false)。
  if (selectionOrder && !(await selectionOrder)) return
  await nextTick()
  if (ticket !== navIntent) return
  if (status.value === 'pending' || (normalize && ordered.value.find((item) => item.id === activeId.value)?.value !== props.modelValue)) {
    await refresh()
  }
  if (!mounted || !pageVisible || ticket !== navIntent || !slidable.value) return
  navScroll.reset()
  await measureActive(true, true)
}
const registry = createTabRegistry(
  (done) => {
    // #ifdef APP || (WEB && VUE3_VAPOR)
    done(readElementOrder(panels.value))
    // #endif
    // #ifndef APP || (WEB && VUE3_VAPOR)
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
function activate(index: number, items: OrderedTab[], notify: boolean, navTicket?: number, init = false, setScroll = true) {
  const item = items[index]
  if (!item) {
    activeId.value = ''
    indicator.reset()
    return
  }
  // 禁用阻止切换，不撤销已经显示的活动面板。
  if (item.disabled) return
  if (notify || item.id !== activeId.value) {
    // 仅有效选择取消旧定位，保留选择发出之后的定位或手动浏览意图。
    if (navTicket === navIntent) interruptNav(false)
    // 保留显式选择的定位约定，避免父级 v-model 回显和 onUpdated 重查触发第二次定位。
    placementVersion++
    indicator.cancelPending()
    selectionPosition = !setScroll ? 'keep' : init ? 'snap' : 'animate'
    navScroll.reset(browsingNav)
  }
  activeId.value = item.id
  if (selectionPosition !== 'keep') void updateLineStyle(selectionPosition === 'animate')
  if (notify && item.value !== props.modelValue) {
    emit('change', { index, name: item.value })
    emit('update:modelValue', item.value)
  }
}
/** 初始化/外部绑定才创建规范化请求；结构、布局和标题更新不重复通知。 */
function requestNormalize(value: TabName) {
  normalize = { seq: ++intent, value, navTicket: navIntent }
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
  const pending = normalize
  activate(target.index, items, false, pending?.value === value ? pending.navTicket : undefined)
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
        item.disabled !== previous.disabled ||
        !equalBadgeProps(item.badgeProps, previous.badgeProps)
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
const tabPanels = useTabPanels(props, ordered, activeId, scope)
const panelSwipe = usePanelSwipe(() => props.swipeable, selectAdjacent)
watch([activeId, () => props.swipeable], panelSwipe.cancel)
const { members } = useChildren(tabsKey, { activeId, panels: tabPanels }, registry.collection)
// 小程序可单独更新子组件属性，且标题与徽标不会触发面板自身的渲染。
watch(() => members.value.map((entry) => entry.read()), schedule, { deep: true })
const stopMembership = registry.collection.subscribe(() => {
  if (activeId.value && !registry.collection.snapshot().some((entry) => entry.id === activeId.value)) {
    activeId.value = ''
    indicator.reset()
  }
  status.value = 'pending'
  // 成员变化必须重查顺序；点击/外部请求仍由各自 intent 决定最终生效者。
  schedule()
})
/** 内联 badge-props 可在每轮渲染生成新对象；只在字段变化时提交新快照。 */
function equalBadgeProps(a: OrderedTab['badgeProps'], b: OrderedTab['badgeProps']) {
  if (a === b) return true
  if (!a || !b) return false
  const keys = Object.keys(a) as (keyof typeof a)[]
  return keys.length === Object.keys(b).length && keys.every((key) => a[key] === b[key])
}
function interruptNav(manual: boolean) {
  if (manual && browsingNav) return
  navIntent++
  browsingNav = manual
  navScroll.reset(true)
}
function querySelection() {
  const pending = query()
  selectionOrder = pending
  void pending.then(() => {
    if (selectionOrder === pending) selectionOrder = null
  })
  return pending
}
async function selectBy(indexOf: (items: OrderedTab[]) => number, init = false, setScroll = true) {
  const seq = ++intent
  const navTicket = navIntent
  normalize = null
  normalizeSignature = ''
  const items = await querySelection()
  if (!items || seq !== intent) {
    flushDeferred()
    return
  }
  const index = indexOf(items)
  if (index >= 0 && index < items.length) activate(index, items, true, navTicket, init, setScroll)
  flushDeferred()
}
function setActive(value: TabName = 0, init = false, setScroll = true) {
  return selectBy((items) => resolveIndex(value, items), init, setScroll)
}
function selectAdjacent(delta: number) {
  return selectBy((items) => {
    const current = items.findIndex((item) => item.id === activeId.value)
    return current < 0 ? -1 : current + delta
  })
}
async function handleSelect(id: string) {
  const seq = ++intent
  const navTicket = navIntent
  normalize = null
  normalizeSignature = ''
  const items = await querySelection()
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
  mapOpen.value = false
  activate(index, items, true, navTicket)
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
    browsingNav = false
    navScroll.reset()
    void updateLineStyle(false)
  },
  () => {
    pageVisible = false
    interruptNav(false)
    panelSwipe.cancel()
    tabPanels.finish()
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
  interruptNav(false)
  request++
  stopMembership()
  registry.dispose()
  // useChildren 已在先注册的卸载回调中清空成员；这里只提交本组件的旧快照。
  void members.value
  // #ifdef APP-ANDROID
  lineAlignment.cancel()
  // #endif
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
  style['transition-duration'] = lineAnimated.value ? lineDuration + 'ms' : '0ms'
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
