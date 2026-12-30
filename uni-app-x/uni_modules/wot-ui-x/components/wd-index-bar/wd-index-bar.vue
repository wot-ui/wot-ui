<template>
  <view :id="barId" class="wd-index-bar">
    <scroll-view direction="vertical" class="wd-index-bar__content" :scroll-top="scrollTopTarget" @scroll="handleScroll">
      <view :id="contentId" ref="content" class="wd-index-bar__body">
        <slot />
      </view>
    </scroll-view>

    <view v-if="state.touching && state.activeIndex !== null" class="wd-index-bar__current-index" :style="currentIndexStyle">
      <text class="wd-index-bar__current-index-text" :style="currentIndexTextStyle">{{ state.activeIndex }}</text>
    </view>

    <view
      class="wd-index-bar__sidebar"
      :style="sidebarStyle"
      @touchstart.stop.prevent="handleTouchStart"
      @touchmove.stop.prevent="handleTouchMove"
      @touchend.stop.prevent="handleTouchEnd"
      @touchcancel.stop.prevent="handleTouchCancel"
    >
      <view
        v-for="item in sidebarEntries"
        :key="item.id"
        class="wd-index-bar__index"
        :class="{ 'is-active': item.index === state.activeIndex }"
        :style="indexStyle(item)"
        @click="handleIndexClick(item.id)"
      >
        <text class="wd-index-bar__index-text" :style="indexTextStyle(item)">{{ item.index }}</text>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, reactive, ref, shallowRef, watch } from 'vue'
import { onHide, onResize, onShow } from '@dcloudio/uni-app'
import {
  indexBarInjectionKey,
  indexBarProps,
  type AnchorIndex,
  type IndexAnchorEntry,
  type IndexAnchorMeasure,
  type IndexBarAnchorSnapshot,
  type IndexBarAnchorState,
  type IndexBarProps,
  type IndexBarProvide
} from './types'
import { createIndexBarId } from './id'
import { createChildCollection } from '../../common/child-collection'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebIndexBarTheme } from '../../styles/generated/theme-web-index-bar.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground, componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { indexBarTheme } from './theme.generated'
import { styleToString } from '../../common/props'
import { createIndexBarMeasureController, type IndexBarSidebarMetrics } from './measure'
import {
  normalizeScrollTop,
  resolveActiveSnapshotIndex,
  resolveAnchorOffsets,
  resolveNextOffsets,
  resolveScrollRequest,
  resolveSidebarIndex
} from './geometry'
import { readIndexBarTouchY, shouldAcceptIndexBarClick, stopIndexBarTouch, type IndexBarTouchEvent } from './gesture'
import { alignIndexBarOrder, sameIndexBarIds, type IndexBarElement, type IndexBarOrderFailure, type IndexBarOrderResult } from './order'
// #ifdef APP
import { readElementOrder } from './order'
// #endif
// #ifndef APP
// #ifndef MP-WEIXIN || MP-ALIPAY
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif
// #ifdef WEB
import { observeVNodeOrder } from './order-vnode'
// #endif

defineOptions({ name: 'wd-index-bar', styleIsolation: 'isolated' })

const props = defineProps(indexBarProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebIndexBarTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebIndexBarTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(indexBarTheme, themeTokens)

const instance = getCurrentInstance()
const scope = instance?.proxy
const barId = createIndexBarId('bar')
const contentId = createIndexBarId('content')
const content = shallowRef<IndexBarElement | null>(null)

const state = reactive<IndexBarAnchorState>({
  activeIndex: null,
  activeId: '',
  touching: false,
  scrollTop: 0,
  sticky: props.sticky,
  anchors: [],
  contentHeight: 0
})
// 观测滚动仅更新吸顶/高亮，不把每帧位置写回原生 scroll-top。
const scrollTopTarget = ref(0)
const anchorOffsets = computed(() => state.anchors.map((anchor) => anchor.offset))

const members = shallowRef<readonly IndexAnchorEntry[]>([])
const collection = createChildCollection<IndexAnchorEntry>()
const entryMap = computed(() => new Map(members.value.map((entry) => [entry.id, entry] as const)))
const orderIds = shallowRef<readonly string[]>([])
const orderState = ref<'pending' | 'ready' | 'unavailable'>('pending')
const sidebarEntries = computed(() => {
  const entries: Array<{ id: string; index: AnchorIndex }> = []
  for (const id of orderIds.value) {
    const entry = entryMap.value.get(id)
    if (entry) entries.push({ id, index: entry.getIndex() })
  }
  return entries
})

const sidebar = reactive<IndexBarSidebarMetrics>({ top: 0, itemHeight: 0 })
const measurement = createIndexBarMeasureController(scope)

let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN || MP-ALIPAY
strategy = 'registration'
// #endif

let mounted = false
let pageVisible = true
let disposed = false
let scheduled = false
let orderGeneration = 0
let orderAttempts = 0
let lastOrderWarning = ''
let lastIndexSignature = ''

let measureQueued = false
let idleMeasureTimer: ReturnType<typeof setTimeout> | undefined
let measuring = false
let measureAgain = false
let measureGeneration = 0
let measureRetries = 0
let measureRetryTimer: ReturnType<typeof setTimeout> | undefined
let lastMeasureWarning = ''

let sidebarGeneration = 0

let requestedScrollTop = 0
let scrollRequest = 0
let pendingSelectId = ''

let touchIndex = -1
let touchTargetId = ''
let touchEndTimer: ReturnType<typeof setTimeout> | undefined
let suppressClickUntil = 0
let stopVNodeObserver: (() => void) | undefined

watch(
  () => props.sticky,
  (value) => {
    state.sticky = value
  },
  { immediate: true }
)

const indexSignature = (ids: readonly string[]) =>
  ids
    .map((id) => {
      const index = entryMap.value.get(id)?.getIndex()
      return id + ':' + typeof index + ':' + String(index)
    })
    .join('|')

/** 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信明确使用注册顺序。 */
function readOrder(registered: readonly string[]): IndexBarOrderResult {
  if (strategy === 'registration') return { ids: registered }
  let ids: string[] | null = null
  // #ifdef APP
  ids = readElementOrder(content.value)
  // #endif
  // #ifndef APP
  // #ifndef MP-WEIXIN || MP-ALIPAY
  ids = readVNodeOrder(instance)
  // #endif
  // #endif
  return alignIndexBarOrder(ids, registered)
}

const failureText: Record<IndexBarOrderFailure, string> = {
  'query-failed': '查询没有返回已渲染顺序',
  'duplicate-id': '顺序中出现重复 id',
  incomplete: '只返回部分已注册成员'
}

/** 失败降级是显式状态：不提交注册顺序冒充渲染顺序，侧栏与定位在恢复前保持不可用。 */
function warnOrderUnavailable(failure: IndexBarOrderFailure, registered: number) {
  const message = `[wd-index-bar] 顺序不可用（${failureText[failure]}，已注册 ${registered} 个锚点）：侧栏与定位暂停；恢复完整查询后自动恢复。该降级不代表平台排序验证通过`
  if (lastOrderWarning === message) return
  lastOrderWarning = message
  console.warn(message)
}

function setActive(id: string) {
  const entry = entryMap.value.get(id)
  if (!entry) return
  state.activeId = id
  state.activeIndex = entry.getIndex()
}

function reconcileActive() {
  if (!state.anchors.length) {
    state.activeId = ''
    state.activeIndex = null
    return
  }
  if (!state.activeId || !state.anchors.some((anchor) => anchor.id === state.activeId)) {
    const first = state.anchors[0]
    state.activeId = first.id
    state.activeIndex = first.index
    return
  }
  const entry = entryMap.value.get(state.activeId)
  if (entry) state.activeIndex = entry.getIndex()
}

function clearGeometry() {
  if (state.anchors.length) state.anchors = []
  if (state.contentHeight !== 0) state.contentHeight = 0
}

function scheduleOrder() {
  if (!mounted || scheduled || disposed) return
  scheduled = true
  const ticket = ++orderGeneration
  nextTick(() => {
    scheduled = false
    if (disposed || ticket !== orderGeneration) return
    refreshOrder()
  })
}

function refreshOrder() {
  if (!mounted || disposed) return
  const registered = members.value.map((entry) => entry.id)
  const result = readOrder(registered)
  if (!result.ids) {
    // 有界重试：普通包装组件/插槽的渲染完成晚于成员注册，但超时后必须明确失败。
    if (strategy !== 'registration' && orderAttempts < 2) {
      orderAttempts++
      const ticket = orderGeneration
      nextTick(() => {
        if (disposed || ticket !== orderGeneration) return
        refreshOrder()
      })
      return
    }
    orderAttempts = 0
    orderState.value = 'unavailable'
    orderIds.value = []
    clearGeometry()
    state.activeId = ''
    state.activeIndex = null
    warnOrderUnavailable(result.failure || 'query-failed', registered.length)
    return
  }

  orderAttempts = 0
  lastOrderWarning = ''
  orderState.value = 'ready'
  const ids = result.ids
  const changed = !sameIndexBarIds(orderIds.value, ids)
  if (changed) orderIds.value = ids
  const signature = indexSignature(ids)
  const signatureChanged = signature !== lastIndexSignature
  lastIndexSignature = signature
  if (changed) {
    clearGeometry()
    if (state.activeId && !ids.some((id) => id === state.activeId)) {
      state.activeId = ''
      state.activeIndex = null
    }
  }
  if (!state.activeId && ids.length) {
    setActive(ids[0])
  }
  if (changed || signatureChanged) {
    measureRetries = 0
    scheduleMeasure()
    scheduleSidebar()
  }
}

/** 空闲测量：布局/重排可能改变位置但注册顺序与 index 不变，滚动结束后再校正一次。 */
function scheduleIdleMeasure() {
  if (!mounted || !pageVisible || disposed) return
  if (idleMeasureTimer !== undefined) clearTimeout(idleMeasureTimer)
  idleMeasureTimer = setTimeout(() => {
    idleMeasureTimer = undefined
    scheduleMeasure()
  }, 120)
}

function scheduleMeasure() {
  if (!mounted || !pageVisible || measureQueued || disposed) return
  measureQueued = true
  nextTick(() => {
    measureQueued = false
    if (mounted && !disposed) void measureAll()
  })
}

function failMeasure() {
  if (measureRetries < 2) {
    measureRetries++
    if (measureRetryTimer !== undefined) clearTimeout(measureRetryTimer)
    measureRetryTimer = setTimeout(() => {
      measureRetryTimer = undefined
      scheduleMeasure()
    }, 50)
    return
  }
  measureRetries = 0
  clearGeometry()
  const message = '[wd-index-bar] 锚点测量不可用：清除过期几何并暂停定位，布局恢复后自动重测。'
  if (lastMeasureWarning !== message) {
    lastMeasureWarning = message
    console.warn(message)
  }
}

async function measureAll() {
  if (!mounted || !pageVisible || disposed) return
  if (measuring) {
    measureAgain = true
    return
  }
  measuring = true
  const ticket = ++measureGeneration
  try {
    await runMeasure(ticket)
  } finally {
    measuring = false
    if (measureAgain && !disposed) {
      measureAgain = false
      scheduleMeasure()
    }
  }
}

async function runMeasure(ticket: number) {
  if (orderState.value !== 'ready') return
  const ids = orderIds.value.slice()
  const orderKey = ids.join('|')
  const signatureAtStart = lastIndexSignature
  const entries = ids.map((id) => entryMap.value.get(id)).filter((entry): entry is IndexAnchorEntry => !!entry)
  if (!ids.length || entries.length !== ids.length) {
    clearGeometry()
    reconcileActive()
    return
  }

  if (disposed || !pageVisible || ticket !== measureGeneration) return
  const scrollAtMeasure = state.scrollTop
  const layout = await measurement.layout(barId, contentId)
  if (disposed || !pageVisible || ticket !== measureGeneration) return
  if (!layout) {
    failMeasure()
    return
  }

  const rects = await Promise.all(entries.map((entry) => entry.measure()))
  if (disposed || !pageVisible || ticket !== measureGeneration) return
  if (scrollAtMeasure !== state.scrollTop) {
    measureAgain = true
    return
  }
  if (orderKey !== orderIds.value.join('|') || signatureAtStart !== lastIndexSignature) return
  if (rects.some((rect) => !rect)) {
    failMeasure()
    return
  }

  const offsets = resolveAnchorOffsets(layout.viewport, rects as IndexAnchorMeasure[], scrollAtMeasure)
  if (!offsets) {
    failMeasure()
    return
  }

  measureRetries = 0
  lastMeasureWarning = ''
  const nextOffsets = resolveNextOffsets(offsets, layout.contentHeight)
  const anchors: IndexBarAnchorSnapshot[] = ids.map((id, index) => ({
    id,
    index: entries[index].getIndex(),
    offset: offsets[index],
    height: (rects[index] as IndexAnchorMeasure).height,
    nextOffset: nextOffsets[index]
  }))
  // 相同几何不重复提交，避免 onUpdated → 空闲测量 → 再提交的循环。
  const sameGeometry =
    state.contentHeight === layout.contentHeight &&
    state.anchors.length === anchors.length &&
    anchors.every((anchor, index) => {
      const current = state.anchors[index]
      return (
        !!current &&
        current.id === anchor.id &&
        current.index === anchor.index &&
        current.offset === anchor.offset &&
        current.height === anchor.height &&
        current.nextOffset === anchor.nextOffset
      )
    })
  if (!sameGeometry) {
    state.contentHeight = layout.contentHeight
    state.anchors = anchors
  }
  reconcileActive()
  // 重排/增删不会必然触发 scroll；几何变化后立即按当前视口校正高亮。
  // 触摸和待执行的点选仍由用户选择主导，不被后台重测覆盖。
  if (!sameGeometry && !state.touching && !pendingSelectId) {
    const visibleIndex = resolveActiveSnapshotIndex(offsets, state.scrollTop)
    const visibleAnchor = anchors[visibleIndex]
    if (visibleAnchor) setActive(visibleAnchor.id)
  }
  scheduleSidebar()

  if (pendingSelectId) {
    const id = pendingSelectId
    pendingSelectId = ''
    scrollToAnchor(id)
  }
}

function scheduleSidebar() {
  if (!mounted || disposed) return
  const ticket = ++sidebarGeneration
  void measurement.sidebar().then((metrics) => {
    if (disposed || ticket !== sidebarGeneration) return
    if (metrics) {
      sidebar.top = metrics.top
      sidebar.itemHeight = metrics.itemHeight
    }
  })
}

function handleScroll(event: { detail?: { scrollTop?: number } } | null | undefined) {
  const next = normalizeScrollTop(Math.floor(Number(event?.detail?.scrollTop) || 0))
  state.scrollTop = next
  if (state.touching) return
  if (!state.anchors.length) return
  const index = resolveActiveSnapshotIndex(anchorOffsets.value, next)
  const anchor = state.anchors[index]
  if (anchor && anchor.id !== state.activeId) setActive(anchor.id)
}

function applyScrollTop(target: number) {
  const request = resolveScrollRequest(requestedScrollTop, target)
  const ticket = ++scrollRequest
  requestedScrollTop = request.first
  scrollTopTarget.value = request.first
  state.scrollTop = request.first
  if (request.second === null) {
    requestedScrollTop = target
    return
  }
  nextTick(() => {
    if (disposed || ticket !== scrollRequest) return
    requestedScrollTop = request.second as number
    state.scrollTop = request.second as number
    scrollTopTarget.value = request.second as number
  })
}

function scrollToAnchor(id: string) {
  const anchor = state.anchors.find((item) => item.id === id)
  if (anchor) {
    applyScrollTop(anchor.offset)
    return
  }
  // 测量未就绪：保留身份，待本轮完整测量结束后再定位；不按旧索引或注册位置猜测。
  pendingSelectId = id
  scheduleOrder()
  scheduleMeasure()
}

function selectEntry(id: string) {
  if (!entryMap.value.has(id)) return
  setActive(id)
  scrollToAnchor(id)
}

function handleIndexClick(id: string) {
  if (!shouldAcceptIndexBarClick(Date.now(), suppressClickUntil)) return
  selectEntry(id)
}

function sidebarIndexAt(clientY: number | null): number {
  if (clientY === null) return -1
  return resolveSidebarIndex(clientY, sidebar.top, sidebar.itemHeight, sidebarEntries.value.length)
}

function finishTouch() {
  if (touchEndTimer !== undefined) clearTimeout(touchEndTimer)
  touchEndTimer = setTimeout(() => {
    touchEndTimer = undefined
    state.touching = false
  }, 50)
}

function handleTouchStart(event: IndexBarTouchEvent) {
  if (disposed) return
  stopIndexBarTouch(event)
  if (touchEndTimer !== undefined) clearTimeout(touchEndTimer)
  touchEndTimer = undefined
  state.touching = true
  touchTargetId = state.activeId
  touchIndex = state.anchors.findIndex((anchor) => anchor.id === state.activeId)
  if (sidebar.itemHeight <= 0) scheduleSidebar()
}

function handleTouchMove(event: IndexBarTouchEvent) {
  if (!state.touching) return
  stopIndexBarTouch(event)
  const index = sidebarIndexAt(readIndexBarTouchY(event))
  if (index < 0) return
  const item = sidebarEntries.value[index]
  if (!item || index === touchIndex) return
  touchIndex = index
  touchTargetId = item.id
  selectEntry(item.id)
}

function handleTouchEnd(event: IndexBarTouchEvent) {
  if (!state.touching) return
  stopIndexBarTouch(event)
  const index = sidebarIndexAt(readIndexBarTouchY(event, true))
  const item = sidebarEntries.value[index]
  if (item) {
    touchIndex = index
    touchTargetId = item.id
    selectEntry(item.id)
    suppressClickUntil = Date.now() + 400
  } else if (touchTargetId) {
    // 缺 touch 数据时保留已经定位的身份，不读取 undefined[0]。
    scrollToAnchor(touchTargetId)
  }
  finishTouch()
}

function handleTouchCancel(event: IndexBarTouchEvent) {
  if (!state.touching) return
  stopIndexBarTouch(event)
  // 取消不按取消点改选；已经发生的 move 选择保留。
  suppressClickUntil = Date.now() + 400
  finishTouch()
}

provide(indexBarInjectionKey, {
  props: props as Readonly<IndexBarProps>,
  anchorState: state,
  registerAnchor: collection.register,
  requestMeasure: scheduleMeasure,
  scrollToAnchor
} as IndexBarProvide)

const stopMembership = collection.subscribe(() => {
  const next = collection.snapshot()
  const changed = next.length !== members.value.length || next.some((entry, index) => entry !== members.value[index])
  if (changed) members.value = next
  if (state.activeId && !next.some((entry) => entry.id === state.activeId)) {
    state.activeId = ''
    state.activeIndex = null
  }
  if (pendingSelectId && !next.some((entry) => entry.id === pendingSelectId)) pendingSelectId = ''
  clearGeometry()
  scheduleOrder()
  scheduleMeasure()
})

onMounted(() => {
  mounted = true
  // #ifdef WEB
  stopVNodeObserver = observeVNodeOrder(instance, scheduleOrder)
  // #endif
  scheduleOrder()
  scheduleSidebar()
})
onUpdated(() => {
  scheduleOrder()
  scheduleIdleMeasure()
})
onShow(() => {
  if (!mounted || disposed) return
  pageVisible = true
  scheduleOrder()
  measureRetries = 0
  scheduleMeasure()
  scheduleSidebar()
})
onHide(() => {
  pageVisible = false
  state.touching = false
  scrollRequest++
  sidebarGeneration++
  if (touchEndTimer !== undefined) clearTimeout(touchEndTimer)
  touchEndTimer = undefined
  measureGeneration++
  measurement.cancel()
  if (measureRetryTimer !== undefined) clearTimeout(measureRetryTimer)
  measureRetryTimer = undefined
  if (idleMeasureTimer !== undefined) clearTimeout(idleMeasureTimer)
  idleMeasureTimer = undefined
  clearGeometry()
})
onResize(() => {
  if (!mounted || disposed) return
  scheduleOrder()
  measureRetries = 0
  scheduleMeasure()
  scheduleSidebar()
})
onBeforeUnmount(() => {
  disposed = true
  scrollRequest++
  orderGeneration++
  measureGeneration++
  sidebarGeneration++
  stopVNodeObserver?.()
  stopVNodeObserver = undefined
  if (touchEndTimer !== undefined) clearTimeout(touchEndTimer)
  touchEndTimer = undefined
  if (measureRetryTimer !== undefined) clearTimeout(measureRetryTimer)
  measureRetryTimer = undefined
  if (idleMeasureTimer !== undefined) clearTimeout(idleMeasureTimer)
  idleMeasureTimer = undefined
  pendingSelectId = ''
  stopMembership()
  collection.dispose()
  measurement.dispose()
})

// 侧边栏右侧偏移、当前索引气泡与字母索引的普通视觉值由各自的 SCSS 单层消费承担；
// 激活态背景（旧背景入口）与激活态文字色仍按状态输出具体值。
const sidebarStyle = computed(() => styleToString(theme.style('sidebar-right').value))

const currentIndexStyle = computed(() =>
  styleToString({
    ...theme.style('current-width').value,
    ...theme.style('current-height').value,
    ...theme.style('current-font-size').value,
    ...theme.style('current-color').value,
    ...theme.style('current-bg').value,
    'border-radius': '50%',
    ...theme.style('current-z-index').value
  })
)

const currentIndexTextStyle = computed(() =>
  styleToString({
    ...theme.style('current-text-font-size').value,
    ...theme.style('current-text-color').value
  })
)

function indexStyle(item: { index: AnchorIndex }) {
  const active = item.index === state.activeIndex
  return styleToString({
    ...theme.style('index-width').value,
    ...theme.style('index-height').value,
    ...theme.style('index-radius').value,
    'background-color': active ? componentBackground(themeTokens.value, 'index-bar-index-bg-active') : 'transparent'
  })
}

function indexTextStyle(item: { index: AnchorIndex }) {
  const active = item.index === state.activeIndex
  return styleToString({
    ...theme.style('index-text-font-size').value,
    ...theme.style('index-text-line-height').value,
    ...theme.style('index-text-font-weight').value,
    ...(active
      ? { color: componentStyleToken(themeTokens.value, 'index-bar-index-color-active', 'index-bar.index-text') }
      : theme.style('index-text-color').value)
  })
}
</script>

<style lang="scss">
@use './index.scss';
</style>
