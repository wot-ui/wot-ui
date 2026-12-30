<template>
  <view ref="headerRef" class="wd-table__header" :style="rootStyle">
    <view v-for="column in props.columns" :key="column.id" class="wd-table__header-cell" :style="cellStyle(column)" :data-column="column.prop">
      <view class="wd-table__header-inner" :style="innerStyle(column)">
        <wd-sort-button
          v-if="column.sortable"
          :model-value="column.sortDirection"
          :title="column.label"
          allow-reset
          :line="false"
          :custom-style="`height:${tokens['table-sort-button-height']};`"
          @change="({ value }) => handleSort(column.id, value)"
        />
        <text v-else class="wd-table__header-text" :style="textStyle" :max-lines="props.ellipsis ? 2 : -1">{{ column.label }}</text>
      </view>
      <view v-if="showShadow(column)" class="wd-table__cell-shadow wd-table__cell-shadow--header" :style="shadowStyle" />
      <view v-if="showRightShadow(column)" class="wd-table__cell-shadow wd-table__cell-shadow--right" :style="rightShadowStyle(column)" />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, onUpdated, ref } from 'vue'
import { tableKey } from './registry'
import type { FixedScrollElement } from './fixed-scroll'
import WdSortButton from '../wd-sort-button/wd-sort-button.vue'
import { resolveAlign, resolveFixedTransform, type ResolvedColumn } from './layout'
import { resolveBorderWidth, resolveTableRightShadowGradient, resolveTableShadowGradient, TABLE_HEADER_HEIGHT } from './style-values'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTableTheme } from '../../styles/generated/theme-web-table.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentStyleToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { tableTheme } from './theme.generated'

defineOptions({ name: 'wd-table-header', styleIsolation: 'isolated' })

const props = defineProps({
  columns: { type: Array as () => ResolvedColumn[], default: () => [] },
  contentWidth: { type: Number, default: 0 },
  scrollLeft: { type: Number, default: 0 },
  maxScrollLeft: { type: Number, default: 0 },
  indexProp: { type: String, default: '' },
  hasHorizontalOffset: { type: Boolean, default: false },
  hasRightHorizontalOffset: { type: Boolean, default: false },
  height: { type: Number, default: TABLE_HEADER_HEIGHT },
  border: { type: Boolean, default: true },
  stripe: { type: Boolean, default: true },
  ellipsis: { type: Boolean, default: false }
})

const emit = defineEmits<{
  sort: [payload: { id: string; direction: 0 | 1 | -1 }]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTableTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTableTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(tableTheme, tokens)
const table = inject(tableKey, null)?.value
const headerRef = ref<unknown>(null)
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
  const elements = (headerRef.value as FixedScrollElement | null)?.children
  if (!elements) return
  for (let index = 0; index < elements.length; index++) {
    const tx = resolveFixedTransform(props.columns[index]?.fixedPosition ?? false, left, props.maxScrollLeft)
    elements[index].style.setProperty('transform', `translateX(${tx}px)`)
  }
  lastNativeOffset = left
}

onMounted(() => {
  if (nativeFixedScroll) stopFixedScroll = table?.fixedScroll.register(syncFixedScroll)
})
onUpdated(() => {
  if (nativeFixedScroll) syncFixedScroll(table?.fixedScroll.getOffset() ?? 0)
})
onBeforeUnmount(() => stopFixedScroll?.())
const borderWidth = computed(() => resolveBorderWidth(tokens.value['table-border-width']))

const rootStyle = computed(() =>
  styleToString({
    position: 'relative',
    width: props.contentWidth + 'px',
    height: props.height + 'px'
  })
)

// 表头文字颜色与字号由 `.wd-table__header-text` 的 SCSS 单层消费承担；
// 行高参与表头高度测量，保持具体值以与几何一致。
const textStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style('header-text-color').value,
    ...theme.style('header-text-font-size').value,
    'line-height': tokens.value['table-cell-line-height']
  }
  if (props.ellipsis) style['text-overflow'] = 'ellipsis'
  return styleToString(style)
})

const shadowStyle = computed(() =>
  styleToString({
    position: 'absolute',
    top: '0px',
    // 跨过右边框，阴影从固定区外缘向右侧滚动区展开。
    right: -(10 + (props.border ? parseFloat(borderWidth.value) : 0)) + 'px',
    width: '10px',
    height: '100%',
    // 原生端保留渐变方向与色标的兼容写法。
    ...theme.style('shadow-gradient', { fallback: resolveTableShadowGradient(tokens.value['table-shadow-gradient']) }).value
  })
)

function rightShadowStyle(column: ResolvedColumn) {
  return styleToString({
    position: 'absolute',
    top: '0px',
    left: '-10px',
    width: '10px',
    height: '100%',
    'box-sizing': 'border-box',
    'background-image': resolveTableRightShadowGradient(tokens.value['table-shadow-gradient']),
    ...(props.border && column.index > 0 ? { 'border-right': `${borderWidth.value} solid ${tokens.value['table-border-color']}` } : {})
  })
}

function cellStyle(column: ResolvedColumn) {
  const tx = resolveFixedTransform(column.fixedPosition, nativeFixedScroll ? 0 : props.scrollLeft, props.maxScrollLeft)
  return styleToString({
    position: 'absolute',
    top: '0px',
    left: column.left + 'px',
    // 与固定表体使用相同平移方式，横滑时不触发布局位置重算。
    transform: `translateX(${tx}px)`,
    width: column.pixelWidth + 'px',
    height: props.height + 'px',
    'z-index': column.fixedPosition ? '2' : '0',
    'box-sizing': 'border-box',
    // 表头底色：斑马纹与非斑马纹两个状态各自取键；表头文字色由独立 text 节点承担。
    'background-color': props.stripe
      ? componentStyleToken(tokens.value, 'table-stripe-bg', 'table.header')
      : componentStyleToken(tokens.value, 'table-bg', 'table.header'),
    // 内边距同时参与表头高度测量，保持具体值以与几何一致。
    padding: tokens.value['table-cell-padding'],
    // 索引列默认仅 100rpx；保留内容宽度，避免“序号”换行后被表头裁切。
    ...(column.prop === props.indexProp ? { 'padding-left': '0px', 'padding-right': '0px' } : {}),
    ...theme.style('border-color').value,
    'border-style': 'solid',
    'border-width': props.border ? `0 ${borderWidth.value} ${borderWidth.value} 0` : '0',
    'border-right-width': props.border && column.isLast ? '0' : props.border ? borderWidth.value : '0'
  })
}

function innerStyle(column: ResolvedColumn) {
  return styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': resolveAlign(column.align) === 'center' ? 'center' : resolveAlign(column.align) === 'right' ? 'flex-end' : 'flex-start',
    width: '100%',
    height: '100%'
  })
}

function showShadow(column: ResolvedColumn) {
  return props.hasHorizontalOffset && column.isLastFixed
}

function showRightShadow(column: ResolvedColumn) {
  return props.hasRightHorizontalOffset && column.isFirstFixedRight
}

function handleSort(id: string, direction: 0 | 1 | -1) {
  emit('sort', { id, direction })
}
</script>

<style lang="scss">
@use './index.scss';
</style>
