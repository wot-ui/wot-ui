<template>
  <view :id="id" ref="columnRef" :class="['wd-table-column', props.customClass]" :style="rootStyle">
    <view
      v-for="config in cellSlots"
      :key="config.rowIndex"
      :class="config.class"
      :style="config.style"
      :data-row="config.rowIndex >= 0 ? config.rowIndex : undefined"
      :data-rowspan="config.rowIndex >= 0 ? config.rowspan : undefined"
      @click="handleRowClick(config.rowIndex)"
    >
      <view
        v-if="config.rowIndex >= 0"
        class="wd-table__cell-content"
        :style="contentStyle"
        :data-row="config.rowIndex"
        :data-rowspan="config.rowspan"
      >
        <slot v-if="hasValueSlot" name="value" :row="config.row" :index="config.rowIndex" />
        <text v-else class="wd-table__value" :style="textStyle" :max-lines="ellipsis ? 2 : -1">{{ config.value }}</text>
      </view>
    </view>
    <template v-if="showShadow">
      <view v-for="shadow in cellShadows" :key="shadow.rowIndex" class="wd-table__cell-shadow" :style="shadow.style" />
    </template>
    <template v-if="showRightShadow">
      <view
        v-for="shadow in cellRightShadows"
        :key="'r-' + shadow.rowIndex"
        class="wd-table__cell-shadow wd-table__cell-shadow--right"
        :style="shadow.style"
      />
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, onUpdated, ref, useSlots, watch } from 'vue'
import type { FixedScrollElement } from '../wd-table/fixed-scroll'
import { tableColumnProps } from './types'
import { resolveAlign, resolveFixedTransform, clampSpan, spanHeight, spanWidth, type RowCellMeasure } from '../wd-table/layout'
import { createTableColumnId, tableKey, type TableColumnEntry } from '../wd-table/registry'
import { resolveBorderWidth, resolveTableRightShadowGradient, resolveTableShadowGradient } from '../wd-table/style-values'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTableTheme } from '../../styles/generated/theme-web-table.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif

defineOptions({ name: 'wd-table-column', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(tableColumnProps)
const slots = useSlots()
const instance = getCurrentInstance()
const scope = instance?.proxy
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTableTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTableTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const borderWidth = computed(() => resolveBorderWidth(tokens.value['table-border-width']))

const id = createTableColumnId()
const parent = inject(tableKey, null)
const table = parent?.value ?? null
const hasValueSlot = computed(() => !!slots.value)
let unregister: (() => void) | undefined
const columnRef = ref<unknown>(null)
let stopFixedScroll: (() => void) | undefined
let nativeFixedScroll = false
// #ifdef APP
nativeFixedScroll = true
// #endif

let lastNativeOffset = 0
function syncFixedScroll(left: number) {
  // 模板已提供初始零偏移，不向尚未就绪的原生节点重复写同一 transform。
  // 从非零滚回零仍须写入；非零时 updated 后继续恢复模板更新覆盖的偏移。
  if (left === 0 && lastNativeOffset === 0) return
  const element = columnRef.value as FixedScrollElement | null
  if (!element) return
  const tx = resolveFixedTransform(layout.value?.fixedPosition ?? false, left, table?.maxScrollLeft.value ?? 0)
  element.style.setProperty('transform', `translateX(${tx}px)`)
  lastNativeOffset = left
}

const layout = computed(() => (table ? table.columnById.value.get(id) ?? null : null))
const gridWidths = computed(() => (table ? table.columns.value.map((column) => column.pixelWidth) : []))
const sortDirection = computed({
  get: () => (table ? table.getSortDirection(id) : 0),
  set: (value) => table?.setSortDirection(id, value)
})
const ellipsis = computed(() => (table ? table.ellipsis.value : false))
// 自然内容层不受最终行高约束，测量换行文本/插槽时不读旧的单元格高度。
const contentStyle = computed(() =>
  styleToString({
    width: '100%',
    padding: tokens.value['table-cell-padding'],
    'justify-content': props.align === 'center' ? 'center' : props.align === 'right' ? 'flex-end' : 'flex-start'
  })
)

const textStyle = computed(() => {
  const style: Record<string, string> = {
    color: tokens.value['table-color'],
    'font-size': tokens.value['table-cell-font-size'],
    'line-height': tokens.value['table-cell-line-height']
  }
  if (ellipsis.value) style['text-overflow'] = 'ellipsis'
  return styleToString(style)
})

const shadowStyle = computed(() =>
  styleToString({
    position: 'absolute',
    top: '0px',
    width: '10px',
    'background-image': resolveTableShadowGradient(tokens.value['table-shadow-gradient'])
  })
)

const rightShadowStyle = computed(() =>
  styleToString({
    position: 'absolute',
    top: '0px',
    left: '-10px',
    width: '10px',
    'box-sizing': 'border-box',
    'background-image': resolveTableRightShadowGradient(tokens.value['table-shadow-gradient']),
    ...(table?.border.value && (layout.value?.index ?? 0) > 0
      ? { 'border-right': `${borderWidth.value} solid ${tokens.value['table-border-color']}` }
      : {})
  })
)

// 横向滚动只平移列容器，不重算各行的跨度、插槽和样式。
const showShadow = computed(() => !!layout.value?.isLastFixed && (table?.hasHorizontalOffset.value ?? false))
const showRightShadow = computed(() => !!layout.value?.isFirstFixedRight && (table?.hasRightHorizontalOffset.value ?? false))
const columnWidth = computed(() => cellConfigs.value.reduce((width, cell) => Math.max(width, cell.width), layout.value?.pixelWidth ?? 0))
const rootStyle = computed(() => {
  if (!table || !layout.value) {
    return styleToString({ position: 'absolute', top: '0px', left: '0px', width: '0px', height: '0px', 'pointer-events': 'none' }) + props.customStyle
  }
  let pointerEvents = 'none'
  // #ifdef APP
  // App 的 none 会禁用整棵子树，子节点 auto 无法恢复事件。
  pointerEvents = 'auto'
  // #endif
  const tx = resolveFixedTransform(layout.value.fixedPosition, nativeFixedScroll ? 0 : table.scrollLeft.value, table.maxScrollLeft.value)
  return (
    styleToString({
      position: 'absolute',
      top: '0px',
      left: layout.value.left + 'px',
      width: columnWidth.value + 'px',
      transform: `translateX(${tx}px)`,
      height: table.bodyHeight.value + 'px',
      'z-index': layout.value.fixedPosition ? '2' : '0',
      'pointer-events': pointerEvents
    }) + props.customStyle
  )
})

/** 内容层独立测量自然高度；单元格外壳始终保留当前行高，避免测量时闪烁。 */
const cellConfigs = computed(() => {
  if (!table || !layout.value) return []
  if (table.orderState.value !== 'ready') return []
  const data = table.data.value
  const columns = table.columns.value
  const totalRows = data.length
  const totalColumns = columns.length
  if (totalRows === 0 || totalColumns === 0) return []
  const range = table.visibleRange.value
  const start = Math.max(0, Math.min(totalRows - 1, range.start))
  const end = Math.max(start, Math.min(totalRows - 1, range.end))
  const virtual = table.virtual.value
  const rowHeight = table.rowHeight.value
  const rowTops = table.rowTops.value
  const rowHeights = table.rowHeights.value
  const colIndex = layout.value.index
  const fixedPosition = layout.value.fixedPosition
  const lastFixed = layout.value.isLastFixed
  const firstFixedRight = layout.value.isFirstFixedRight
  const stripe = table.stripe.value
  const border = table.border.value
  const cellEllipsis = table.ellipsis.value
  const align = resolveAlign(props.align)
  const configs: Array<{
    rowIndex: number
    rowspan: number
    colspan: number
    value: any
    row: Record<string, any>
    class: string[]
    style: string
    width: number
    top: number
    height: number
    bottom: number
  }> = []

  for (let rowIndex = start; rowIndex <= end; rowIndex++) {
    const span = clampSpan(table.getSpan(rowIndex, colIndex), rowIndex, colIndex, totalRows, totalColumns)
    if (span.rowspan === 0 || span.colspan === 0) continue
    const row = data[rowIndex]
    if (!row) continue
    const width = spanWidth(gridWidths.value, colIndex, span.colspan)
    const top = virtual ? rowIndex * rowHeight : rowTops[rowIndex]
    const height = virtual ? span.rowspan * rowHeight : spanHeight(rowHeights, rowIndex, span.rowspan)
    const lastColumn = colIndex + span.colspan - 1 === totalColumns - 1
    const classes = ['wd-table__cell', 'is-' + align]
    if (border) classes.push('is-border')
    if (stripe && rowIndex % 2 === 1) classes.push('is-stripe')
    if (fixedPosition) classes.push('is-fixed')
    if (fixedPosition === 'left') classes.push('is-fixed-left')
    if (fixedPosition === 'right') classes.push('is-fixed-right')
    if (lastFixed) classes.push('is-last-fixed')
    if (firstFixedRight) classes.push('is-first-fixed-right')
    if (lastColumn) classes.push('is-last')
    const style =
      styleToString({
        position: 'absolute',
        top: top + 'px',
        left: '0px',
        width: width + 'px',
        height: height + 'px',
        'box-sizing': 'border-box',
        'pointer-events': 'auto',
        'background-color': stripe && rowIndex % 2 === 1 ? tokens.value['table-stripe-bg'] : tokens.value['table-bg'],
        'border-color': tokens.value['table-border-color'],
        'border-style': 'solid',
        'border-width': border ? `0 ${borderWidth.value} ${borderWidth.value} 0` : '0',
        'border-right-width': border && lastColumn ? '0' : border ? borderWidth.value : '0'
      }) +
      (align === 'center' ? 'justify-content:center;' : align === 'right' ? 'justify-content:flex-end;' : 'justify-content:flex-start;') +
      (cellEllipsis ? 'overflow:hidden;' : '')
    configs.push({
      rowIndex,
      rowspan: span.rowspan,
      colspan: span.colspan,
      value: row[props.prop],
      row,
      class: classes,
      style,
      width,
      top,
      height,
      bottom: rowIndex + span.rowspan - 1
    })
  }
  // 只有真正触达最后一个可见行的单元格去掉底边框；被合并隐藏的末行不能误标。
  if (configs.length > 0) {
    const lastBottom = Math.max(...configs.map((config) => config.bottom))
    for (const config of configs) {
      if (config.bottom !== lastBottom) continue
      config.class.push('is-last-row')
      config.style += 'border-bottom-width:0;'
    }
  }
  return configs
})

// 阴影与单元格并列，避免被单元格的 overflow/ellipsis 裁掉。
const cellShadows = computed(() =>
  cellConfigs.value.map((config) => ({
    rowIndex: config.rowIndex,
    style: shadowStyle.value + `left:${config.width}px;top:${config.top}px;height:${config.height}px;`
  }))
)

const cellRightShadows = computed(() =>
  cellConfigs.value.map((config) => ({
    rowIndex: config.rowIndex,
    style: rightShadowStyle.value + `top:${config.top}px;height:${config.height}px;`
  }))
)

/**
 * 微信作用域插槽名称包含 v-for 位置；虚拟滚动使用固定大小循环缓冲区，
 * 单元格 key 仍是绝对行号，窗口平移时重叠行不重建。
 */
const cellSlots = computed(() => {
  const configs = cellConfigs.value
  // #ifdef MP-WEIXIN
  if (table?.virtual.value && configs.length > 0) {
    const slotCount = table.virtualSlotCount.value
    if (slotCount > 0) {
      const placeholders = Array.from({ length: slotCount }, (_, index) => ({
        rowIndex: -index - 1,
        rowspan: 0,
        colspan: 0,
        value: undefined,
        row: {} as Record<string, any>,
        class: ['wd-table-column__slot-placeholder'],
        style: 'display:none;',
        width: 0,
        top: 0,
        height: 0,
        bottom: -1
      }))
      configs.forEach((config) => {
        placeholders[config.rowIndex % slotCount] = config
      })
      return placeholders
    }
  }
  // #endif
  return configs
})

/** 在列自己的作用域内测量内容高度，跨组件查询失败时返回空数组由表格回退。 */
function measureCells(): Promise<RowCellMeasure[]> {
  if (!scope || !table || table.virtual.value) return Promise.resolve([])
  if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') return Promise.resolve([])
  return new Promise((resolve) => {
    let finished = false
    const finish = (value: RowCellMeasure[]) => {
      if (finished) return
      finished = true
      clearTimeout(timer)
      resolve(value)
    }
    // 微信首屏存在多表并发查询，渲染桥回调可能超过 500ms；保留有界等待以避免过早丢弃有效高度。
    const timer = setTimeout(() => finish([]), 2000)
    try {
      uni
        .createSelectorQuery()
        .in(scope)
        .selectAll('.wd-table__cell-content')
        .fields({ dataset: true, size: true }, (result: unknown) => {
          const list = Array.isArray(result) ? result : [result]
          const cells: RowCellMeasure[] = []
          for (const item of list) {
            if (!item || typeof item !== 'object') continue
            const info = item as { height?: number; dataset?: Record<string, unknown> }
            const row = Number(info.dataset?.row ?? info.dataset?.['data-row'])
            const rowspan = Number(info.dataset?.rowspan ?? info.dataset?.['data-rowspan'] ?? 1)
            const height = Number(info.height)
            if (!Number.isFinite(row) || row < 0 || !Number.isFinite(height) || height <= 0) continue
            cells.push({ row, rowspan: Number.isFinite(rowspan) && rowspan > 0 ? rowspan : 1, height })
          }
          finish(cells)
        })
        .exec()
    } catch {
      finish([])
    }
  })
}

const entry: TableColumnEntry = {
  id,
  read: () => ({
    id,
    prop: props.prop,
    label: props.label,
    width: props.width,
    sortable: props.sortable,
    fixed: props.fixed,
    align: resolveAlign(props.align)
  }),
  measure: measureCells
}

onMounted(() => {
  unregister = parent?.register(entry)
  if (nativeFixedScroll) stopFixedScroll = table?.fixedScroll.register(syncFixedScroll)
})
onUpdated(() => {
  if (nativeFixedScroll) syncFixedScroll(table?.fixedScroll.getOffset() ?? 0)
  // #ifdef APP
  // App 元素树实时；更新后请求父级重查即可，滚动查询由表格去抖。
  parent?.notify()
  // #endif
  // #ifdef MP-WEIXIN
  // 微信保持注册顺序基线，纯 key 重排不移动。
  // #endif
  // #ifndef APP
  // #ifndef MP-WEIXIN
  // Web 由表格的 childList 观察器处理纯 key 重排，列自身 updated 不触发顺序查询。
  // #endif
  // #endif
})
onBeforeUnmount(() => {
  stopFixedScroll?.()
  unregister?.()
  unregister = undefined
})

/** 属性变化与成员集合分开通知；滚动/内容更新不触发顺序查询。 */
watch(
  () => [props.prop, props.label, props.width, props.sortable, props.fixed, props.align],
  () => parent?.notify(),
  { flush: 'post' }
)

function handleRowClick(index: number) {
  if (index >= 0) table?.rowClick(index)
}

defineExpose({ sortDirection })
</script>

<style lang="scss">
@use './index.scss';
</style>
