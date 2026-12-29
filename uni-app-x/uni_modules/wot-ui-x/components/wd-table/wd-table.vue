<template>
  <view :id="rootId" :class="['wd-table', props.customClass]" :style="rootStyle">
    <!-- 表头与表体共用横向滚动，避免两个原生滚动容器互相回写位置。 -->
    <scroll-view
      ref="viewportRef"
      class="wd-table__hscroll"
      direction="horizontal"
      :show-scrollbar="false"
      :bounces="false"
      :style="hscrollStyle"
      @scroll="handleHorizontalScroll"
    >
      <view class="wd-table__horizontal-content" :style="horizontalContentStyle">
        <!-- 固定表头只在纵向滚动区外，横向随同一容器自然滚动。 -->
        <view v-if="props.showHeader && props.fixedHeader" class="wd-table__header-scroll" :style="headerScrollStyle">
          <wot-table-header
            :columns="columns"
            :index-prop="indexProp"
            :content-width="contentWidth"
            :scroll-left="scrollLeft"
            :max-scroll-left="maxScrollLeft"
            :has-horizontal-offset="hasHorizontalOffset"
            :has-right-horizontal-offset="hasRightHorizontalOffset"
            :height="headerHeight"
            :border="props.border"
            :stripe="props.stripe"
            :ellipsis="props.ellipsis"
            @sort="handleSort"
          />
        </view>
        <view class="wd-table__body-wrap" :style="bodyWrapStyle">
          <scroll-view
            v-if="hasVertical"
            class="wd-table__vscroll"
            direction="vertical"
            :show-scrollbar="true"
            :scroll-top="scrollTopTarget"
            :style="vscrollStyle"
            @scroll="handleVerticalScroll"
          >
            <wot-table-header
              v-if="props.showHeader && !props.fixedHeader"
              :columns="columns"
              :index-prop="indexProp"
              :content-width="contentWidth"
              :scroll-left="scrollLeft"
              :max-scroll-left="maxScrollLeft"
              :has-horizontal-offset="hasHorizontalOffset"
              :has-right-horizontal-offset="hasRightHorizontalOffset"
              :height="headerHeight"
              :border="props.border"
              :stripe="props.stripe"
              :ellipsis="props.ellipsis"
              @sort="handleSort"
            />
            <view ref="bodyRef" class="wd-table__body" :style="bodyStyle">
              <wd-table-column
                v-if="showIndex"
                :prop="indexProp"
                :label="indexConfig.label"
                :width="indexConfig.width"
                :sortable="indexConfig.sortable"
                :fixed="indexConfig.fixed"
                :align="indexConfig.align"
              >
                <template #value="{ index }">
                  <text class="wd-table__index-text" :style="indexTextStyle">{{ index + 1 }}</text>
                </template>
              </wd-table-column>
              <slot />
            </view>
          </scroll-view>
          <template v-else>
            <wot-table-header
              v-if="props.showHeader && !props.fixedHeader"
              :columns="columns"
              :index-prop="indexProp"
              :content-width="contentWidth"
              :scroll-left="scrollLeft"
              :max-scroll-left="maxScrollLeft"
              :has-horizontal-offset="hasHorizontalOffset"
              :has-right-horizontal-offset="hasRightHorizontalOffset"
              :height="headerHeight"
              :border="props.border"
              :stripe="props.stripe"
              :ellipsis="props.ellipsis"
              @sort="handleSort"
            />
            <view ref="bodyRef" class="wd-table__body" :style="bodyStyle">
              <wd-table-column
                v-if="showIndex"
                :prop="indexProp"
                :label="indexConfig.label"
                :width="indexConfig.width"
                :sortable="indexConfig.sortable"
                :fixed="indexConfig.fixed"
                :align="indexConfig.align"
              >
                <template #value="{ index }">
                  <text class="wd-table__index-text" :style="indexTextStyle">{{ index + 1 }}</text>
                </template>
              </wd-table-column>
              <slot />
            </view>
          </template>
        </view>
      </view>
    </scroll-view>
    <scroll-view v-if="isEmpty && hasEmptyHeightBudget" direction="vertical" class="wd-table__empty-scroll" :style="emptyScrollStyle">
      <view class="wd-table__empty" :style="emptyStyle">
        <slot name="empty">
          <text class="wd-table__empty-text" :style="emptyTextStyle">{{ resolvedEmptyText }}</text>
        </slot>
      </view>
    </scroll-view>
    <view v-else-if="isEmpty" class="wd-table__empty" :style="emptyStyle">
      <slot name="empty">
        <text class="wd-table__empty-text" :style="emptyTextStyle">{{ resolvedEmptyText }}</text>
      </slot>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, reactive, ref, shallowRef, watch } from 'vue'
import { onShow, onResize } from '@dcloudio/uni-app'
import WdTableColumn from '../wd-table-column/wd-table-column.vue'
import WotTableHeader from './header.vue'
import { tableProps, type SortDirection, type TableColumnData, type TableIndexConfig, type TableSortColumn } from './types'
import {
  cumulativeOffsets,
  normalizeSpanResult,
  resolveAlign,
  resolveLength,
  resolveRowHeight,
  resolveRowHeights,
  resolveTableColumns,
  resolveVirtualWindow,
  type ResolvedColumn,
  type RowCellMeasure
} from './layout'
import { createTableColumnId, createTableId, createTableRegistry, tableKey, type TableContext, type TableOrderFailure } from './registry'
import { resolveBorderWidth, TABLE_HEADER_HEIGHT } from './style-values'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { componentBackground, componentStyleToken } from '../../styles/theme'
import { useComponentTheme } from '../../styles/theme-role'
import { tableTheme } from './theme.generated'
import { readElementOrder, type TableColumnElement } from './order'
import { createFixedScrollSync } from './fixed-scroll'
import { useTranslate } from '../../composables/use-translate'
// #ifndef APP
// #ifndef MP-WEIXIN || MP-ALIPAY
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif

const { translate } = useTranslate('tableCol')
const { translate: translateTable } = useTranslate('table')

defineOptions({ name: 'wd-table', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(tableProps)
const emit = defineEmits<{
  'sort-method': [column: TableSortColumn]
  'row-click': [payload: { rowIndex: number }]
}>()

const instance = getCurrentInstance()
const scope = instance?.proxy
const { tokens } = useGlobalConfig()
const theme = useComponentTheme(tableTheme)
const borderWidth = computed(() => resolveBorderWidth(tokens.value['table-border-width']))

const rootId = createTableId()
const bodyRef = ref<unknown>(null)
const viewportRef = ref<unknown>(null)
const orderState = ref<'pending' | 'ready' | 'failed'>('pending')
const orderedData = shallowRef<TableColumnData[]>([])
const sortDirections = reactive<Record<string, SortDirection>>({})
const windowWidth = ref(readWindowWidth())
const viewportWidth = ref(windowWidth.value)
const measuredHeights = ref<number[]>([])
const scrollLeft = ref(0)
const hasHorizontalOffset = ref(false)
const hasRightHorizontalOffset = ref(false)
const fixedScroll = createFixedScrollSync()
let nativeFixedScroll = false
// #ifdef APP
nativeFixedScroll = true
// #endif
const scrollTop = ref(0)
// 原生位置指令独立于滚动事件，避免把手势位置逐帧回写给 scroll-view。
const scrollTopTarget = ref(0)
let mounted = false
let orderTimer: ReturnType<typeof setTimeout> | undefined
let lastScrollAt = 0
let webOrderDirty = false
let orderRequest = 0
let measureGeneration = 0
let measureScheduled = false
let lastOrderError = ''
let lastInvalidWidths = ''
let viewportRequest = 0
let viewportTimer: ReturnType<typeof setTimeout> | undefined
let updateTimer: ReturnType<typeof setTimeout> | undefined
let orderObserver: MutationObserver | undefined
let viewportObserver: ResizeObserver | undefined

function clearViewportTimer() {
  if (viewportTimer !== undefined) {
    clearTimeout(viewportTimer)
    viewportTimer = undefined
  }
}

// #ifdef APP
let viewportScrollTimer: ReturnType<typeof setTimeout> | undefined

function clearViewportScrollTimer() {
  if (viewportScrollTimer !== undefined) {
    clearTimeout(viewportScrollTimer)
    viewportScrollTimer = undefined
  }
}

function scheduleViewportAfterScroll() {
  if (!mounted) return
  const elapsed = Date.now() - lastScrollAt
  const remaining = Math.max(0, 121 - elapsed)
  clearViewportScrollTimer()
  viewportScrollTimer = setTimeout(() => {
    viewportScrollTimer = undefined
    if (!mounted) return
    if (Date.now() - lastScrollAt <= 120) {
      scheduleViewportAfterScroll()
      return
    }
    measureViewport()
  }, remaining)
}
// #endif

function readWindowWidth() {
  try {
    if (typeof uni !== 'undefined' && typeof uni.getWindowInfo === 'function') {
      const width = uni.getWindowInfo().windowWidth
      if (typeof width === 'number' && Number.isFinite(width) && width > 0) return width
    }
  } catch {
    // 非目标端或测试环境没有 uni 时使用稳定回退。
  }
  return 375
}

/** 只读取表体列锚点；嵌套表格的列由各自注册集合过滤。 */
function readOrder(done: (ids: string[] | null) => void) {
  // #ifdef APP
  done(readElementOrder(bodyRef.value as unknown as TableColumnElement))
  // #endif
  // #ifndef APP
  // #ifndef MP-WEIXIN || MP-ALIPAY
  // Web 默认走隔离 VNode；纯 key 重排时使用元素顺序兜底，避免表格未重渲染导致旧顺序。
  done(webOrderDirty ? readElementOrder(bodyRef.value as unknown as TableColumnElement) : readVNodeOrder(instance))
  // #endif
  // #endif
  // #ifdef MP-WEIXIN || MP-ALIPAY
  // 小程序以注册顺序为基线：纯 key 重排不移动，重新挂载项追加。
  done(registry.collection.snapshot().map((entry) => entry.id))
  // #endif
}

function handleOrderFailure(error: TableOrderFailure) {
  if (lastOrderError === error.message) return
  lastOrderError = error.message
  console.warn('[wot-ui-x] ' + error.message + '，本次列布局未就绪。')
}

const registry = createTableRegistry(readOrder, handleOrderFailure)

const data = computed<Record<string, any>[]>(() => (Array.isArray(props.data) ? props.data : []))
const virtual = computed(() => props.virtual)
const rowHeightPx = computed(() => resolveRowHeight(props.rowHeight))
const rowHeights = computed(() =>
  props.virtual || measuredHeights.value.length !== data.value.length ? new Array(data.value.length).fill(rowHeightPx.value) : measuredHeights.value
)
const rowTops = computed(() => cumulativeOffsets(rowHeights.value))
const bodyHeight = computed(() => rowHeights.value.reduce((sum, height) => sum + height, 0))
const layout = computed(() => resolveTableColumns(orderedData.value, viewportWidth.value, windowWidth.value, sortDirections))
const columns = computed(() => layout.value.columns)
const contentWidth = computed(() => layout.value.contentWidth)
const maxScrollLeft = computed(() => Math.max(0, contentWidth.value - viewportWidth.value))
const isEmpty = computed(() => props.showEmpty && data.value.length === 0)
const resolvedEmptyText = computed(() => props.emptyText || translateTable('emptyText'))
const columnById = computed(() => new Map(columns.value.map((column) => [column.id, column])))
const headerHeight = computed(() => {
  if (!props.showHeader) return 0
  const padding = tokens.value['table-cell-padding'].trim().split(/\s+/)
  const top = resolveLength(padding[0], 0, windowWidth.value) ?? 12
  const bottom = resolveLength(padding[2] ?? padding[0], 0, windowWidth.value) ?? top
  const line = resolveLength(tokens.value['table-cell-line-height'], 0, windowWidth.value) ?? 20
  const sort = columns.value.some((column) => column.sortable)
    ? resolveLength(tokens.value['table-sort-button-height'], 0, windowWidth.value) ?? 20
    : 0
  return Math.max(line, sort) + top + bottom || TABLE_HEADER_HEIGHT
})
const hasVertical = computed(() => (props.height !== undefined && props.height !== null ? true : props.virtual && data.value.length > 0))
const heightPx = computed(() => resolveLength(props.height, 0, windowWidth.value))
const bodyViewport = computed(() => {
  if (!hasVertical.value) return bodyHeight.value
  const available = heightPx.value
  if (available === null) {
    // 非像素高度（如 height="100%"）在空数据时不可撑出 400px 空白表体，避免把空态推到下方。
    if (data.value.length === 0) return props.fixedHeader && props.showHeader ? 0 : headerHeight.value
    return 400
  }
  if (props.fixedHeader && props.showHeader) {
    return Math.min(Math.max(0, available - headerHeight.value), bodyHeight.value)
  }
  return Math.min(available, headerHeight.value + bodyHeight.value)
})
const contentHeight = computed(() => (props.fixedHeader ? 0 : headerHeight.value) + bodyHeight.value)
const hscrollHeight = computed(() => (hasVertical.value ? bodyViewport.value : contentHeight.value))

const virtualWindow = computed(() =>
  resolveVirtualWindow({
    total: data.value.length,
    scrollTop: scrollTop.value,
    viewportHeight: bodyViewport.value > 0 ? bodyViewport.value : 400,
    rowHeight: props.rowHeight,
    buffer: props.buffer
  })
)

// 同一行窗口内滚动时复用范围，避免使列的单元格配置重复失效。
const visibleStart = computed(() => (props.virtual ? virtualWindow.value.start : 0))
const visibleEnd = computed(() => (props.virtual ? virtualWindow.value.end : data.value.length - 1))
const visibleRange = computed(() => ({ start: visibleStart.value, end: visibleEnd.value }))
const virtualSlotCount = computed(() => (props.virtual ? virtualWindow.value.slotCount : 0))

const showIndex = computed(() => props.index !== false)
const indexProp = createTableColumnId()
const indexConfig = computed(() => {
  const source: TableIndexConfig = typeof props.index === 'object' && props.index !== null ? props.index : {}
  return {
    label: source.label ?? translate('indexLabel'),
    width: source.width ?? '100rpx',
    sortable: source.sortable ?? false,
    fixed: source.fixed ?? false,
    align: source.align ?? 'left'
  }
})

const hasEmptyHeightBudget = computed(
  () => isEmpty.value && props.height !== undefined && props.height !== null && String(props.height).trim() !== ''
)
const emptyMaxHeightPx = computed(() => {
  if (!hasEmptyHeightBudget.value || heightPx.value === null) return null
  const borderTotal = props.border ? (resolveLength(borderWidth.value, 0, windowWidth.value) ?? 1) * 2 : 0
  return Math.max(0, heightPx.value - horizontalHeight.value - borderTotal)
})

const rootStyle = computed(() => {
  let style = styleToString({
    'background-color': componentBackground(tokens.value, 'table-bg')
  })
  if (props.border) {
    style += styleToString({
      border: `${borderWidth.value} solid ${tokens.value['table-border-color']}`
    })
  }
  if (hasEmptyHeightBudget.value) {
    const maxHeight = heightPx.value !== null ? heightPx.value + 'px' : String(props.height).trim()
    style += styleToString({
      'max-height': maxHeight,
      'box-sizing': 'border-box'
    })
  }
  return style + props.customStyle
})
const headerScrollStyle = computed(() => styleToString({ height: headerHeight.value + 'px', width: '100%', 'flex-shrink': '0' }))
const horizontalHeight = computed(() => hscrollHeight.value + (props.fixedHeader && props.showHeader ? headerHeight.value : 0))
const hscrollStyle = computed(() => styleToString({ width: '100%', height: horizontalHeight.value + 'px' }))
const horizontalContentStyle = computed(() => styleToString({ width: contentWidth.value + 'px', height: horizontalHeight.value + 'px' }))
const vscrollStyle = computed(() => styleToString({ width: contentWidth.value + 'px', height: bodyViewport.value + 'px' }))
const bodyWrapStyle = computed(() => styleToString({ position: 'relative', width: contentWidth.value + 'px', height: hscrollHeight.value + 'px' }))
const bodyStyle = computed(() =>
  styleToString({
    position: 'relative',
    width: contentWidth.value + 'px',
    height: bodyHeight.value + 'px'
  })
)
// 序号列文字颜色与字号由 `.wd-table__index-text` 的 SCSS 单层消费承担；
// 行高参与表头高度测量，保持具体值以与几何一致。
const indexTextStyle = computed(() =>
  styleToString({
    ...theme.style('index-text-color').value,
    ...theme.style('index-text-font-size').value,
    'line-height': tokens.value['table-cell-line-height']
  })
)
const emptyScrollStyle = computed(() =>
  styleToString({
    width: '100%',
    'flex-shrink': '1',
    'min-height': '0',
    ...(emptyMaxHeightPx.value !== null ? { 'max-height': emptyMaxHeightPx.value + 'px' } : {})
  })
)
const emptyStyle = computed(() =>
  styleToString({
    'background-color': componentBackground(tokens.value, 'table-bg')
  })
)
const emptyTextStyle = computed(() =>
  styleToString({
    color: tokens.value['text-secondary'],
    'font-size': tokens.value['table-cell-font-size'],
    'line-height': tokens.value['table-cell-line-height']
  })
)

/** 成员变化和属性变化分开通知；滚动/测高更新不会重复查询顺序。 */
const stopMembership = registry.collection.subscribe(() => {
  scheduleOrder()
})

provide(tableKey, {
  value: {
    orderState,
    columns,
    columnById,
    data,
    virtual,
    rowHeight: rowHeightPx,
    visibleRange,
    virtualSlotCount,
    border: computed(() => props.border),
    stripe: computed(() => props.stripe),
    ellipsis: computed(() => props.ellipsis),
    rowTops,
    rowHeights,
    bodyHeight,
    scrollLeft,
    maxScrollLeft,
    hasHorizontalOffset,
    hasRightHorizontalOffset,
    fixedScroll,
    getSpan,
    getSortDirection,
    setSortDirection: (id, direction) => {
      sortDirections[id] = direction
    },
    rowClick
  } satisfies TableContext,
  register: registry.collection.register,
  notify: registry.collection.notify
})

/**
 * 纯 key 重排不会改变注册集合；等本轮更新稳定后再查一次实际元素/VNode 顺序。
 * 80ms 去抖避免滚动时每个 scrollLeft 更新都触发顺序查询。
 */
function scheduleUpdateOrder() {
  if (!mounted) return
  if (updateTimer !== undefined) clearTimeout(updateTimer)
  updateTimer = setTimeout(() => {
    updateTimer = undefined
    if (mounted) scheduleOrder()
  }, 80)
}

function scheduleOrder() {
  if (!mounted) return
  const now = Date.now()
  const scrolling = now - lastScrollAt < 120
  // 滚动期间列组件也会 updated；持续滚动时重置计时，停止后再查一次。
  if (orderTimer !== undefined) {
    if (!scrolling) return
    clearTimeout(orderTimer)
    orderTimer = undefined
  }
  orderTimer = setTimeout(() => {
    orderTimer = undefined
    if (mounted) void queryOrder()
  }, Math.max(0, 120 - (now - lastScrollAt)))
}

async function queryOrder(waitForRender = true) {
  const request = ++orderRequest
  if (waitForRender) {
    await nextTick()
    await nextTick()
  }
  if (!mounted || request !== orderRequest) return
  const before = registry.collection
    .snapshot()
    .map((entry) => entry.id)
    .join('|')
  const next = await registry.refresh()
  if (!mounted || request !== orderRequest) return
  if (!next) {
    // 查询期间成员又变了属于正常取消，重排一次而不是误报顺序不可用。
    if (
      before !==
      registry.collection
        .snapshot()
        .map((entry) => entry.id)
        .join('|')
    ) {
      scheduleOrder()
      return
    }
    orderedData.value = []
    orderState.value = 'failed'
    return
  }
  const signature = JSON.stringify(next)
  if (signature !== JSON.stringify(orderedData.value)) orderedData.value = next
  webOrderDirty = false
  orderState.value = 'ready'
  lastOrderError = ''
  cleanupSortDirections()
}

function cleanupSortDirections() {
  const ids = new Set(orderedData.value.map((column) => column.id))
  for (const id of Object.keys(sortDirections)) {
    if (!ids.has(id)) delete sortDirections[id]
  }
}

function getSortDirection(id: string): SortDirection {
  return sortDirections[id] || 0
}

function handleSort(payload: { id: string; direction: SortDirection }) {
  const active = columns.value.find((column) => column.id === payload.id)
  if (!active) return
  sortDirections[active.id] = payload.direction
  for (const column of columns.value) {
    if (column.id !== active.id) sortDirections[column.id] = 0
  }
  emit('sort-method', {
    prop: active.prop,
    label: active.label,
    width: active.width,
    sortable: active.sortable,
    align: resolveAlign(active.align),
    sortDirection: payload.direction,
    fixed: active.fixed
  })
}

/** 合并参数使用含索引列的绝对下标；越界跨度夹到表格边界，0 仍表示隐藏。 */
function getSpan(rowIndex: number, columnIndex: number) {
  const column = columns.value[columnIndex]
  const row = data.value[rowIndex]
  if (!column || !row || typeof props.spanMethod !== 'function') return { rowspan: 1, colspan: 1 }
  return normalizeSpanResult(
    props.spanMethod({
      row,
      column: { prop: column.prop, label: column.label },
      rowIndex,
      columnIndex
    })
  )
}

function updateRightHorizontalOffset(currentScrollLeft?: number) {
  const left = currentScrollLeft ?? (nativeFixedScroll ? fixedScroll.getOffset() : scrollLeft.value)
  hasRightHorizontalOffset.value = maxScrollLeft.value > 1 && left < maxScrollLeft.value - 1
}

function handleHorizontalScroll(event: any) {
  lastScrollAt = Date.now()
  const value = Number(event?.detail?.scrollLeft)
  if (!Number.isFinite(value) || value < 0) return
  // #ifdef APP
  fixedScroll.update(value)
  // #endif
  // #ifndef APP
  if (Math.abs(value - scrollLeft.value) > 0.1) scrollLeft.value = value
  // #endif
  hasHorizontalOffset.value = value > 0
  updateRightHorizontalOffset(value)
}

function handleVerticalScroll(event: any) {
  lastScrollAt = Date.now()
  if (!props.virtual) return
  const value = Number(event?.detail?.scrollTop)
  if (Number.isFinite(value) && value >= 0) {
    scrollTop.value = value
  }
}

function rowClick(index: number) {
  emit('row-click', { rowIndex: index })
}

/** 数据/行高变化后把虚拟滚动位置夹回新的内容范围，避免空白视口。 */
function clampScrollTop() {
  if (!props.virtual) return
  const max = Math.max(0, bodyHeight.value - bodyViewport.value)
  if (scrollTop.value <= max) return
  // 先同步当前位置，再发出归位指令；连续两次归位到 0 也必须触发原生更新。
  scrollTopTarget.value = scrollTop.value
  scrollTop.value = max
  nextTick(() => {
    scrollTopTarget.value = Math.min(max, Math.max(0, bodyHeight.value - bodyViewport.value))
  })
}

/** 非虚拟模式测量内容高度；虚拟模式固定 rowHeight，不发起测量。 */
function scheduleMeasure() {
  if (props.virtual || !mounted || data.value.length === 0 || orderState.value === 'pending') {
    measuredHeights.value = []
    return
  }
  if (measureScheduled) return
  measureScheduled = true
  nextTick(() => {
    measureScheduled = false
    if (mounted) void measureRows()
  })
}

/** 测量独立内容层，保留当前可见行高，结果就绪后再一次性更新布局。 */
async function measureRows() {
  const generation = ++measureGeneration
  const expected = data.value.length
  await nextTick()
  await nextTick()
  if (generation !== measureGeneration || !mounted || props.virtual || data.value.length !== expected) {
    return
  }
  const entries = registry.collection.snapshot()
  const results = await Promise.all(entries.map((entry) => (entry.measure ? entry.measure() : Promise.resolve([] as RowCellMeasure[]))))
  if (generation !== measureGeneration || !mounted || props.virtual || data.value.length !== expected) return
  const cells = results.reduce<RowCellMeasure[]>((all, list) => all.concat(list), [])
  const nextHeights = cells.length ? resolveRowHeights(cells, expected, rowHeightPx.value) : new Array(expected).fill(rowHeightPx.value)
  const currentHeights = rowHeights.value
  // 相同测量结果不重复提交，避免首屏及内容更新后无效重建单元格布局。
  if (nextHeights.length !== currentHeights.length || nextHeights.some((height, index) => height !== currentHeights[index])) {
    measuredHeights.value = nextHeights
  }
}

// #ifndef APP
// #ifndef MP-WEIXIN || MP-ALIPAY
/**
 * Web 的 keyed 重排只移动 DOM、不一定触发组件 updated。观察表体 childList，
 * 在移动发生后标记元素顺序变化；下一次查询才使用元素树兜底，其余仍走 VNode。
 */
function startOrderObserver() {
  if (!mounted || typeof MutationObserver === 'undefined' || !bodyRef.value) return
  const target = bodyRef.value as unknown as Node
  if (typeof target.nodeType !== 'number') return
  orderObserver?.disconnect()
  orderObserver = new MutationObserver(() => {
    webOrderDirty = true
    scheduleOrder()
  })
  orderObserver.observe(target, { childList: true })
}

function startViewportObserver() {
  if (!mounted || typeof ResizeObserver === 'undefined') return
  const raw = viewportRef.value as any
  const target = raw && typeof raw === 'object' && '$el' in raw ? raw.$el : raw
  if (!target) return
  viewportObserver?.disconnect()
  viewportObserver = new ResizeObserver((entries) => {
    if (!mounted) return
    const rectWidth = entries?.[0]?.contentRect?.width
    if (typeof rectWidth === 'number' && Number.isFinite(rectWidth) && rectWidth > 0) {
      viewportRequest++
      clearViewportTimer()
      if (Math.abs(rectWidth - viewportWidth.value) > 0.5) viewportWidth.value = rectWidth
      return
    }
    measureViewport()
  })
  viewportObserver.observe(target)
}
// #endif
// #endif

function measureViewport() {
  if (!mounted) return
  // #ifdef APP
  clearViewportScrollTimer()
  // #endif
  // #ifdef APP
  // 原生挂载后直接读容器宽度，首轮列布局不先按窗口宽度生成再纠正。
  // 隐藏、尚未布局或 API 不可用时仍走异步查询与原有回退。
  try {
    const element = viewportRef.value as { getBoundingClientRect?: () => { width: number } } | null
    const width = element?.getBoundingClientRect?.().width
    if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
      viewportRequest++
      clearViewportTimer()
      if (Math.abs(width - viewportWidth.value) > 0.5) viewportWidth.value = width
      return
    }
  } catch {
    // 查询失败不阻塞初次渲染。
  }
  // #endif
  if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') return
  const request = ++viewportRequest
  clearViewportTimer()
  viewportTimer = setTimeout(() => {
    viewportTimer = undefined
    if (mounted && request === viewportRequest) viewportWidth.value = readWindowWidth()
  }, 500)
  try {
    uni
      .createSelectorQuery()
      .in(scope)
      .select('.wd-table__hscroll')
      .boundingClientRect((rect: any) => {
        if (request === viewportRequest) clearViewportTimer()
        if (!mounted || request !== viewportRequest) return
        const info = Array.isArray(rect) ? rect[0] : rect
        const width = info && typeof info.width === 'number' && Number.isFinite(info.width) && info.width > 0 ? info.width : readWindowWidth()
        if (width > 0 && Math.abs(width - viewportWidth.value) > 0.5) viewportWidth.value = width
      })
      .exec()
  } catch {
    if (request === viewportRequest) clearViewportTimer()
    if (mounted && request === viewportRequest) viewportWidth.value = readWindowWidth()
  }
}

watch(
  maxScrollLeft,
  () => {
    updateRightHorizontalOffset()
    // #ifdef APP
    if (fixedScroll.getOffset() > 0) fixedScroll.update(fixedScroll.getOffset())
    // #endif
  },
  { immediate: true }
)
watch(
  () => data.value.length,
  () => {
    scheduleMeasure()
    clampScrollTop()
  }
)
watch(
  () => props.virtual,
  () => scheduleMeasure()
)
watch(rowHeightPx, () => {
  scheduleMeasure()
  clampScrollTop()
})
watch(
  () => layout.value.columns.map((column) => column.pixelWidth).join('|'),
  () => scheduleMeasure()
)
watch(tokens, () => scheduleMeasure(), { deep: true })
watch(orderState, (value) => {
  if (value === 'ready') scheduleMeasure()
})
watch(
  () => (props.virtual ? null : props.data),
  () => scheduleMeasure(),
  { deep: true }
)
watch(
  () => [props.customStyle, props.customClass, props.border],
  () => {
    if (!mounted) return
    nextTick(measureViewport)
  }
)
watch(
  () => layout.value.invalid,
  (invalid) => {
    const signature = invalid.map((item) => item.index + ':' + String(item.value)).join('|')
    if (!signature || signature === lastInvalidWidths) return
    lastInvalidWidths = signature
    console.warn(
      '[wot-ui-x] Table 无法解析列宽 ' +
        invalid.map((item) => '#' + item.index + '=' + String(item.value)).join(',') +
        '，已回退 100px；支持 number、px、rpx、% 与 calc(百分比 ± px/rpx)。'
    )
  },
  { deep: true }
)

onUpdated(() => {
  scheduleUpdateOrder()
  // #ifdef APP
  if (mounted) {
    if (Date.now() - lastScrollAt > 120) {
      clearViewportScrollTimer()
      try {
        const element = viewportRef.value as { getBoundingClientRect?: () => { width: number } } | null
        const width = element?.getBoundingClientRect?.().width
        if (typeof width === 'number' && Number.isFinite(width) && width > 0) {
          viewportRequest++
          clearViewportTimer()
          if (Math.abs(width - viewportWidth.value) > 0.5) {
            viewportWidth.value = width
          }
        }
      } catch {
        // 查询失败不阻塞渲染更新。
      }
    } else {
      scheduleViewportAfterScroll()
    }
  }
  // #endif
})

onMounted(() => {
  mounted = true
  windowWidth.value = readWindowWidth()
  viewportWidth.value = windowWidth.value
  measureViewport()
  // #ifndef APP
  // #ifndef MP-WEIXIN || MP-ALIPAY
  startOrderObserver()
  startViewportObserver()
  // #endif
  // #endif
  // 父级 mounted 时原生列锚点已挂载，首屏直接校验完整顺序；后续重排仍等渲染稳定。
  // #ifdef APP
  void queryOrder(false)
  // #endif
  // #ifndef APP
  void queryOrder()
  // #endif
})
onShow(() => {
  if (!mounted) return
  windowWidth.value = readWindowWidth()
  measureViewport()
  scheduleOrder()
})
onResize(() => {
  if (!mounted) return
  windowWidth.value = readWindowWidth()
  measureViewport()
})
onBeforeUnmount(() => {
  fixedScroll.dispose()
  mounted = false
  orderRequest++
  viewportRequest++
  measureGeneration++
  clearViewportTimer()
  // #ifdef APP
  clearViewportScrollTimer()
  // #endif
  if (updateTimer !== undefined) {
    clearTimeout(updateTimer)
    updateTimer = undefined
  }
  if (orderTimer !== undefined) {
    clearTimeout(orderTimer)
    orderTimer = undefined
  }
  orderObserver?.disconnect()
  orderObserver = undefined
  viewportObserver?.disconnect()
  viewportObserver = undefined
  stopMembership()
  registry.dispose()
})
</script>

<style lang="scss">
@use './index.scss';
</style>
