<template>
  <view :class="['wd-table', { 'is-border': border }, customClass]" :style="tableStyle">
    <scroll-view
      ref="scrollRef"
      class="wd-table__scroll"
      :class="{ 'is-virtual': virtual, 'is-empty-header': isEmptyConstrained }"
      :enable-flex="true"
      :throttle="false"
      :scroll-x="true"
      :scroll-y="scrollY"
      :style="scrollViewStyle"
      @scroll="handleScrollThrottled"
    >
      <view ref="contentRef" class="wd-table__content" :style="contentWidthStyle">
        <!-- 表头 -->
        <view v-if="showHeader" :class="['wd-table__header', { 'is-sticky': fixedHeader }]" :style="gridColumnsStyle">
          <view
            v-for="(column, index) in children"
            :key="index"
            :class="[
              'wd-table__cell',
              'wd-table__cell--header',
              {
                'is-border': border,
                'is-fixed': Boolean(resolveFixedPosition(column.fixed)),
                'is-fixed-left': resolveFixedPosition(column.fixed) === 'left',
                'is-fixed-right': resolveFixedPosition(column.fixed) === 'right',
                'is-stripe': stripe,
                'is-shadow': isLastFixed(index) && state.scrollLeft > 0,
                'is-shadow-right': isFirstFixedRight(index) && canScrollRight,
                'is-last': index === children.length - 1
              },
              `is-${column.align}`
            ]"
            :style="getHeaderCellStyle(index)"
          >
            <wd-sort-button
              v-if="column.sortable"
              v-model="column.$.exposed!.sortDirection.value"
              allow-reset
              :line="false"
              :title="column.label"
              @change="({ value }) => handleSortChange(value, index)"
            />
            <text v-else :class="['wd-table__value', { 'is-ellipsis': ellipsis }]">{{ column.label }}</text>
          </view>
        </view>

        <!-- 虚拟表体高度固定，单元格按绝对行号定位，避免跨组件更新时整窗错位。 -->
        <view class="wd-table__body" :style="bodyGridStyle">
          <wd-table-column
            v-if="showIndex"
            :prop="indexColumn.prop"
            :label="indexColumn.label"
            :width="indexColumn.width"
            :sortable="indexColumn.sortable"
            :fixed="indexColumn.fixed"
            :align="indexColumn.align"
          >
            <template #value="{ index }">
              <text>{{ index + 1 }}</text>
            </template>
          </wd-table-column>
          <slot></slot>
        </view>
      </view>
    </scroll-view>
    <view v-if="isEmpty" :class="['wd-table__empty', { 'is-constrained': isEmptyConstrained }]">
      <view class="wd-table__empty-inner">
        <slot name="empty">
          <text class="wd-table__empty-text">{{ resolvedEmptyText }}</text>
        </slot>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-table',
  options: {
    addGlobalClass: true,
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import wdSortButton from '../wd-sort-button/wd-sort-button.vue'
import { type CSSProperties, computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { addUnit, isDef, isObj, objToStyle, throttle, uuid, isFunction } from '../../common/util'
import {
  resolveFixedPosition,
  type SortDirection,
  type TableColumn,
  type TableColumnFixed,
  type TableColumnInstance,
  type TableColumnProps
} from '../wd-table-column/types'
import { TABLE_KEY, tableProps, type SpanMethodResult, type TableProvide } from './types'
import WdTableColumn from '../wd-table-column/wd-table-column.vue'
import { useTranslate } from '../../composables/useTranslate'
import { useChildren } from '../../composables/useChildren'

const { translate } = useTranslate('tableCol')
const { translate: translateTable } = useTranslate('table')

const props = defineProps(tableProps)
const emit = defineEmits(['sort-method', 'row-click'])

const { proxy } = getCurrentInstance() as any

/** 滚动状态 */
const state = reactive({
  scrollLeft: 0,
  scrollTop: 0,
  scrollWidth: 0,
  viewportWidth: 0
})

const { linkChildren, children } = useChildren<TableColumnInstance, TableProvide>(TABLE_KEY)

/**
 * 统一计算虚拟窗口及插槽容量，确保循环缓冲区能够容纳整个窗口。
 * @returns 可视范围（含 buffer）及不随滚动位置变化的槽位数量
 */
const virtualWindow = computed(() => {
  const total = props.data.length
  if (!props.virtual || total === 0) {
    return { start: 0, end: Math.max(0, total - 1), slotCount: 0 }
  }
  const rowH = Number(props.rowHeight) || 44
  const buffer = Number(props.buffer)
  // 缓冲行数必须为非负整数；保留 0，避免非整数行索引及过大的槽位数组。
  const bufferSize = Number.isFinite(buffer) ? Math.min(total, Math.max(0, Math.floor(buffer))) : 5
  const viewportHeight = Number(props.height) || 400
  const start = Math.min(total - 1, Math.max(0, Math.floor(state.scrollTop / rowH) - bufferSize))
  const end = Math.min(total - 1, Math.ceil((state.scrollTop + viewportHeight) / rowH) + bufferSize)
  // end 包含在窗口中，向上取整最多额外占用两行；不能按首尾收缩后的范围改变容量。
  const slotCount = Math.min(total, Math.ceil(viewportHeight / rowH) + bufferSize * 2 + 2)
  return { start, end, slotCount }
})

/** 当前可视行范围（含 buffer）。 */
const visibleRange = computed(() => {
  const { start, end } = virtualWindow.value
  return { start, end }
})

/** 提供给列组件的循环缓冲区容量。 */
const virtualSlotCount = computed(() => virtualWindow.value.slotCount)

/** 横向可滚动最大距离 */
const maxScrollLeft = computed(() => Math.max(0, state.scrollWidth - state.viewportWidth))

/** 右侧是否还有未滚出的内容（用于右侧固定列阴影显示） */
const canScrollRight = computed(() => maxScrollLeft.value > 1 && state.scrollLeft < maxScrollLeft.value - 1)

/** 是否显示空状态 */
const isEmpty = computed(() => props.showEmpty && (!Array.isArray(props.data) || props.data.length === 0))

/** 实际渲染的空状态文案 */
const resolvedEmptyText = computed(() => props.emptyText || translateTable('emptyText'))

linkChildren({
  props,
  state,
  canScrollRight,
  visibleRange,
  virtualSlotCount,
  rowClick,
  getIsLastFixed,
  getIsLastFixedLeft,
  getIsFirstFixedRight,
  getFixedLeft,
  getFixedRight,
  getSpan
})

/** 索引列唯一标识 */
const indexUUID = uuid()

/** 索引列配置 */
const indexColumn = ref<TableColumnProps>({
  prop: indexUUID,
  label: translate('indexLabel'),
  width: '100rpx',
  sortable: false,
  fixed: false,
  align: 'left',
  ...(isObj(props.index) ? props.index : {})
})

/** 是否显示索引列 */
const showIndex = computed(() => props.index !== false)

/** 是否开启纵向滚动（设置了 height 时启用） */
const scrollY = computed(() => isDef(props.height))

/** 滚动事件处理（节流 16ms ≈ 60fps） */
const handleScrollThrottled = throttle(handleScroll, 16) as (event: any) => void

/** 空状态且设置了 height 时，需要将表头与空态纳入整体最大高度预算 */
const isEmptyConstrained = computed(() => isEmpty.value && isDef(props.height))

/** 外层容器样式 */
const tableStyle = computed(() => {
  if (isEmptyConstrained.value) {
    const budget = objToStyle({
      display: 'flex',
      'flex-direction': 'column',
      'max-height': addUnit(props.height!),
      'box-sizing': 'border-box'
    })
    return props.customStyle ? `${budget}${props.customStyle}` : budget
  }
  return `${props.customStyle}`
})

/**
 * scroll-view 容器样式
 * @returns 包含 max-height 的样式字符串（当设置了 height 时）
 */
const scrollViewStyle = computed(() => {
  const style: CSSProperties = {
    overflow: 'auto'
  }
  if (isDef(props.height)) {
    style['max-height'] = addUnit(props.height)
  }
  return objToStyle(style)
})

/**
 * 所有列宽度数组
 * @returns 列宽字符串数组，如 ['100px', '150px', '200px']
 */
const columnWidths = computed(() => {
  return children.map((child) => addUnit(child.width))
})

/**
 * 内容总宽度样式，确保水平滚动时内容不被压缩
 * @returns 所有列宽之和的 calc() 表达式
 */
const contentWidthStyle = computed(() => {
  return objToStyle({ width: `calc(${columnWidths.value.join(' + ')})` })
})

/**
 * CSS Grid 列定义样式，用于表头
 * @returns 包含 display:grid 和 grid-template-columns 的样式字符串
 */
const gridColumnsStyle = computed(() => {
  return objToStyle({
    display: 'grid',
    'grid-template-columns': columnWidths.value.join(' ')
  })
})

/**
 * 表体 Grid 样式，虚拟模式下固定总高度，滚动时不再改变网格原点。
 * @returns 列定义、基础行高度及表体总高度的样式字符串
 */
const bodyGridStyle = computed(() => {
  const style: Record<string, string> = {
    display: 'grid',
    'grid-template-columns': columnWidths.value.join(' ')
  }
  if (props.virtual && props.data.length > 0) {
    const rowH = Number(props.rowHeight) || 44
    // 所有单元格共用一个基础网格行，避免 Grid 行数上限及父子组件分批更新导致的跳动。
    style['grid-template-rows'] = `${rowH}px`
    style.height = `${props.data.length * rowH}px`
  }
  return objToStyle(style)
})

/**
 * 最后一个左侧固定列的索引
 */
const lastFixedLeftIndex = computed(() => {
  let lastIndex = -1
  children.forEach((c, i) => {
    if (resolveFixedPosition(c.fixed) === 'left') {
      lastIndex = i
    }
  })
  return lastIndex
})

/**
 * 最后一个左侧固定列的 prop 值（保留向后兼容）
 * @returns 最后一个左侧固定列的 prop，无左侧固定列时返回 null
 */
const lastFixedProp = computed(() => {
  return lastFixedLeftIndex.value >= 0 ? children[lastFixedLeftIndex.value].prop : null
})

/**
 * 第一个右侧固定列的索引
 */
const firstFixedRightIndex = computed(() => {
  return children.findIndex((c) => resolveFixedPosition(c.fixed) === 'right')
})

/** 是否存在右侧固定列 */
const hasFixedRight = computed(() => firstFixedRightIndex.value >= 0)

/**
 * 预计算每列的 left 偏移量
 * @returns Map<列索引, CSS left 值>
 */
const fixedLeftMap = computed(() => {
  const map = new Map<number, string>()
  const leftParts: string[] = []

  children.forEach((_col, i) => {
    if (leftParts.length === 0) {
      map.set(i, '0')
    } else {
      map.set(i, `calc(${leftParts.join(' + ')})`)
    }
    leftParts.push(addUnit(children[i].width))
  })
  return map
})

/**
 * 预计算每列的 right 偏移量（从右向左累加后续列宽）
 * @returns Map<列索引, CSS right 值>
 */
const fixedRightMap = computed(() => {
  const map = new Map<number, string>()
  const rightParts: string[] = []

  for (let i = children.length - 1; i >= 0; i--) {
    if (rightParts.length === 0) {
      map.set(i, '0')
    } else {
      map.set(i, `calc(${rightParts.join(' + ')})`)
    }
    rightParts.push(addUnit(children[i].width))
  }
  return map
})

/**
 * 测量横向滚动容器和内容总宽度，用于初始化与更新右侧固定列阴影边界。
 */
function measureHorizontalBounds() {
  if (isUnmounted || !hasFixedRight.value) return
  if (typeof uni === 'undefined' || !isFunction(uni.createSelectorQuery)) return
  try {
    uni
      .createSelectorQuery()
      .in(proxy)
      .select('.wd-table__scroll')
      .boundingClientRect()
      .select('.wd-table__content')
      .boundingClientRect()
      .exec((res: any[]) => {
        if (isUnmounted || !Array.isArray(res)) return
        const scrollRect = res[0]
        const contentRect = res[1]
        if (scrollRect && Number.isFinite(scrollRect.width) && scrollRect.width > 0) {
          state.viewportWidth = scrollRect.width
        }
        if (contentRect && Number.isFinite(contentRect.width) && contentRect.width > 0) {
          state.scrollWidth = contentRect.width
        }
      })
  } catch {
    // 非宿主或测试环境不支持选择器查询时静默忽略
  }
}

const scrollRef = ref<any>(null)
const contentRef = ref<any>(null)
let isUnmounted = false
let resizeObserver: ResizeObserver | undefined
let intersectionObserver: any

function resolveDomNode(target: any): Element | null {
  if (!target) return null
  if (typeof target === 'object' && '$el' in target) return target.$el as Element | null
  return target as Element
}

function startBoundsObservers() {
  if (isUnmounted) return
  if (typeof ResizeObserver !== 'undefined') {
    const scrollEl = resolveDomNode(scrollRef.value) || (proxy?.$el?.querySelector?.('.wd-table__scroll') as Element | null)
    const contentEl = resolveDomNode(contentRef.value) || (proxy?.$el?.querySelector?.('.wd-table__content') as Element | null)
    if (scrollEl) {
      resizeObserver?.disconnect()
      resizeObserver = new ResizeObserver(() => {
        measureHorizontalBounds()
      })
      resizeObserver.observe(scrollEl)
      if (contentEl && contentEl !== scrollEl) {
        resizeObserver.observe(contentEl)
      }
    }
  }
  if (typeof uni !== 'undefined' && isFunction(uni.createIntersectionObserver)) {
    try {
      intersectionObserver?.disconnect?.()
      intersectionObserver = uni.createIntersectionObserver(proxy)
      intersectionObserver.relativeToViewport().observe('.wd-table__scroll', (res: any) => {
        if (res && res.intersectionRatio > 0 && hasFixedRight.value) {
          measureHorizontalBounds()
        }
      })
    } catch {
      // 非宿主或测试环境不支持交叉观察器时静默忽略
    }
  }
}

function handleWindowResize() {
  measureHorizontalBounds()
}

watch(
  () => [hasFixedRight.value, columnWidths.value.join('|'), props.customStyle, props.customClass, props.border],
  () => {
    if (hasFixedRight.value) {
      nextTick(measureHorizontalBounds)
    }
  }
)

onMounted(() => {
  nextTick(() => {
    if (isUnmounted) return
    measureHorizontalBounds()
    startBoundsObservers()
  })
  if (typeof uni !== 'undefined' && isFunction(uni.onWindowResize)) {
    uni.onWindowResize(handleWindowResize)
  }
})

onBeforeUnmount(() => {
  isUnmounted = true
  resizeObserver?.disconnect()
  resizeObserver = undefined
  intersectionObserver?.disconnect?.()
  intersectionObserver = undefined
  if (typeof uni !== 'undefined' && isFunction(uni.offWindowResize)) {
    uni.offWindowResize(handleWindowResize)
  }
})

/**
 * 判断指定索引的列是否为最后一个左侧固定列（内部使用，用于表头渲染）
 * @param colIndex - 列索引
 * @returns 是否为最后一个左侧固定列
 */
function isLastFixed(colIndex: number): boolean {
  return colIndex === lastFixedLeftIndex.value
}

/**
 * 判断指定索引的列是否为第一个右侧固定列
 * @param colIndex - 列索引
 * @returns 是否为第一个右侧固定列
 */
function isFirstFixedRight(colIndex: number): boolean {
  return colIndex === firstFixedRightIndex.value
}

/**
 * 判断指定列是否为最后一个左侧固定列（保留向后兼容）
 * @param column - 列配置
 * @returns 是否为最后一个左侧固定列
 */
function getIsLastFixed(column: { fixed: TableColumnFixed; prop: string }): boolean {
  return resolveFixedPosition(column.fixed) === 'left' && column.prop === lastFixedProp.value
}

/**
 * 按列索引判断是否为最后一个左侧固定列
 * @param columnIndex - 列索引
 * @returns 是否为最后一个左侧固定列
 */
function getIsLastFixedLeft(columnIndex: number): boolean {
  return columnIndex === lastFixedLeftIndex.value
}

/**
 * 按列索引判断是否为第一个右侧固定列
 * @param columnIndex - 列索引
 * @returns 是否为第一个右侧固定列
 */
function getIsFirstFixedRight(columnIndex: number): boolean {
  return columnIndex === firstFixedRightIndex.value
}

/**
 * 获取指定列的固定 left 偏移量
 * @param columnIndex - 列索引
 * @returns CSS left 值字符串
 */
function getFixedLeft(columnIndex: number): string {
  return fixedLeftMap.value.get(columnIndex) || '0'
}

/**
 * 获取指定列的固定 right 偏移量
 * @param columnIndex - 列索引
 * @returns CSS right 值字符串
 */
function getFixedRight(columnIndex: number): string {
  return fixedRightMap.value.get(columnIndex) || '0'
}

/**
 * 获取指定单元格的合并信息
 * @param rowIndex - 行索引
 * @param columnIndex - 列索引
 * @returns 合并配置 { rowspan, colspan }
 */
function getSpan(rowIndex: number, columnIndex: number): SpanMethodResult {
  if (!isFunction(props.spanMethod)) {
    return { rowspan: 1, colspan: 1 }
  }
  const result = props.spanMethod({
    row: props.data[rowIndex],
    column: { prop: children[columnIndex].prop, label: children[columnIndex].label },
    rowIndex,
    columnIndex
  })
  return result || { rowspan: 1, colspan: 1 }
}

/**
 * 获取表头单元格的内联样式（固定列需要 left 或 right 偏移）
 * @param columnIndex - 列索引
 * @returns 样式字符串
 */
function getHeaderCellStyle(columnIndex: number): string {
  const style: CSSProperties = {}
  const fixedPosition = resolveFixedPosition(children[columnIndex].fixed)
  if (fixedPosition === 'left') {
    style['left'] = fixedLeftMap.value.get(columnIndex) || '0'
  } else if (fixedPosition === 'right') {
    style['right'] = fixedRightMap.value.get(columnIndex) || '0'
  }
  return objToStyle(style)
}

/**
 * 处理排序状态变更，重置其他列的排序方向并触发 sort-method 事件
 * @param value - 新的排序方向
 * @param index - 触发排序的列索引
 */
function handleSortChange(value: SortDirection, index: number) {
  children[index].$.exposed!.sortDirection.value = value
  children.forEach((col, i) => {
    if (index != i) {
      col.$.exposed!.sortDirection.value = 0
    }
  })
  const column: TableColumn = {
    prop: children[index].prop,
    label: children[index].label,
    width: children[index].width,
    sortable: children[index].sortable,
    align: children[index].align,
    sortDirection: value,
    fixed: children[index].fixed
  }
  emit('sort-method', column)
}

/**
 * 处理滚动事件，更新水平和垂直滚动偏移量及横向滚动边界
 * @param event - scroll-view 的滚动事件对象
 */
function handleScroll(event: any) {
  const detail = event?.detail || {}
  const scrollLeft = Number(detail.scrollLeft)
  if (Number.isFinite(scrollLeft) && scrollLeft >= 0) {
    state.scrollLeft = scrollLeft
  }
  const scrollWidth = Number(detail.scrollWidth)
  if (Number.isFinite(scrollWidth) && scrollWidth > 0) {
    state.scrollWidth = scrollWidth
  }
  if (state.viewportWidth <= 0) {
    const clientWidth = Number(event?.target?.clientWidth)
    if (Number.isFinite(clientWidth) && clientWidth > 0) {
      state.viewportWidth = clientWidth
    } else if (hasFixedRight.value) {
      measureHorizontalBounds()
    }
  }
  if (props.virtual) {
    const scrollTop = Number(detail.scrollTop)
    if (Number.isFinite(scrollTop) && scrollTop >= 0) {
      state.scrollTop = scrollTop
    }
  }
}

/**
 * 触发行点击事件
 * @param index - 被点击行的索引
 */
function rowClick(index: number) {
  emit('row-click', { rowIndex: index })
}
</script>

<style lang="scss">
@use './index.scss';
</style>
