<template>
  <view :class="['wd-picker-view', ...rootTokenClasses, props.customClass]" :style="rootStyle">
    <WotStyleResolver
      v-if="maskBgCssEnabled"
      :key="maskBgRevision"
      class="wd-picker-view__mask-bg-probe"
      :revision="maskBgRevision"
      :properties="['background-image']"
      @resolved="onMaskBgResolved"
    />
    <WotStyleResolver
      v-if="maskStartColorCssEnabled"
      :key="maskStartColorRevision"
      class="wd-picker-view__mask-start-probe"
      :revision="maskStartColorRevision"
      :properties="['color']"
      @resolved="onMaskStartColorResolved"
    />
    <WotStyleResolver
      v-if="maskEndColorCssEnabled"
      :key="maskEndColorRevision"
      class="wd-picker-view__mask-end-probe"
      :revision="maskEndColorRevision"
      :properties="['color']"
      @resolved="onMaskEndColorResolved"
    />
    <view class="wd-picker-view__stage">
      <view :class="['wd-picker-view__roller', ...rollerTokenClasses]" :style="rollerStyle" />
      <!-- 原生 picker-view 直接包裹 picker-view-column，行内显式 view/text。 -->
      <picker-view
        class="wd-picker-view__main"
        :style="pickerViewStyle"
        :value="selectedIndex"
        :indicator-style="indicatorStyle"
        :mask-style="maskStyle"
        :mask-top-style="maskTopStyle"
        :mask-bottom-style="maskBottomStyle"
        :immediate-change="props.immediateChange"
        @change="onChange"
        @pickstart="onPickStart"
        @pickend="onPickEnd"
      >
        <picker-view-column v-for="(column, columnIndex) in formatColumns" :key="columnIndex" class="wd-picker-view__column">
          <view
            v-for="(row, rowIndex) in column"
            :key="rowIndex"
            :class="['wd-picker-view__column-item', itemClass(row, columnIndex, rowIndex)]"
            :style="itemStyle"
          >
            <text
              :class="['wd-picker-view__column-item-text', itemTextClass(row, columnIndex, rowIndex)]"
              :style="itemTextStyle(row, columnIndex, rowIndex)"
            >
              {{ row[props.labelKey] }}
            </text>
          </view>
        </picker-view-column>
      </picker-view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, watch } from 'vue'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebPickerViewTheme } from '../../styles/generated/theme-web-picker-view.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import WotStyleResolver from '../../styles/style-resolver.vue'
import type { ComponentCssToken } from '../../styles/theme'
import { componentBackground } from '../../styles/theme-value'
import { isThemeStyleEnabled, themeStyleClass } from '../../styles/theme-style'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { pickerViewTheme } from './theme.generated'
import { isSamePickerValues, usePickerSelection } from './selection'
import {
  pickerViewProps,
  type PickerColumns,
  type PickerOption,
  type PickerValue,
  type PickerViewChangePayload,
  type PickerViewExpose
} from './types'

defineOptions({ name: 'wd-picker-view', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(pickerViewProps)
const emit = defineEmits<{
  change: [payload: PickerViewChangePayload]
  pickstart: []
  pickend: []
  'update:modelValue': [value: PickerValue[]]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebPickerViewTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebPickerViewTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(pickerViewTheme, themeTokens)

const maskBgCssEnabled = theme.enabled('mask-bg')
const maskStartColorCssEnabled = theme.enabled('mask-start-color')
const maskEndColorCssEnabled = theme.enabled('mask-end-color')
const maskBgFallback = theme.use('mask-bg')
const maskStartColorFallback = theme.use('mask-start-color')
const maskEndColorFallback = theme.use('mask-end-color')
const maskBgRevision = computed(() => JSON.stringify(['picker-view-mask-bg', maskBgFallback.value, maskBgCssEnabled.value]))
const maskStartColorRevision = computed(() =>
  JSON.stringify(['picker-view-mask-start-color', maskStartColorFallback.value, maskStartColorCssEnabled.value])
)
const maskEndColorRevision = computed(() => JSON.stringify(['picker-view-mask-end-color', maskEndColorFallback.value, maskEndColorCssEnabled.value]))
const maskBgBridge = useResolvedStyleProperty('background-image', maskBgRevision, maskBgFallback, maskBgCssEnabled)
const maskStartColorBridge = useResolvedStyleProperty('color', maskStartColorRevision, maskStartColorFallback, maskStartColorCssEnabled)
const maskEndColorBridge = useResolvedStyleProperty('color', maskEndColorRevision, maskEndColorFallback, maskEndColorCssEnabled)
function onMaskBgResolved(values: Record<string, string>, revision?: string) {
  maskBgBridge.onResolved(values, revision)
}
function onMaskStartColorResolved(values: Record<string, string>, revision?: string) {
  maskStartColorBridge.onResolved(values, revision)
}
function onMaskEndColorResolved(values: Record<string, string>, revision?: string) {
  maskEndColorBridge.onResolved(values, revision)
}

/** 主题类与内联回退的公共入口；tokens 用延迟 getter，避免无关的响应式依赖。 */
function tokenClass(name: ComponentCssToken, consumer: string, property: string, selector: string, explicitStyle = '') {
  return themeStyleClass(() => themeTokens.value, name, consumer, property, selector, explicitStyle)
}
const selection = usePickerSelection({
  getValueKey: () => props.valueKey,
  getLabelKey: () => props.labelKey,
  getChildrenKey: () => props.childrenKey,
  getCascade: () => props.cascade
})
const { formatColumns, selectedIndex, selectedOptions, selectedValues, selectedLabels } = selection

/** itemHeight/visibleItemCount 非法时回退旧默认值，避免 NaN/0 高度。 */
const resolvedItemHeight = computed(() => (Number.isFinite(props.itemHeight) && props.itemHeight > 0 ? props.itemHeight : 44))
const resolvedVisibleItemCount = computed(() =>
  Number.isFinite(props.visibleItemCount) && props.visibleItemCount > 0 ? Math.trunc(props.visibleItemCount) : 6
)
const itemHeightStyle = computed(() => addUnit(resolvedItemHeight.value))

/**
 * 列数据、key、cascade 的变更都会重建列，并让旧 change 的 nextTick 纠偏失效。
 * deep 监听覆盖同引用深改；因为不依赖 oldValue 比较，所以不会像旧版那样漏掉深改。
 */
let revision = 0
let disposed = false

watch(
  () => [props.columns, props.valueKey, props.labelKey, props.childrenKey, props.cascade] as const,
  () => {
    revision++
    selection.syncColumns(props.columns, props.modelValue)
  },
  { deep: true, immediate: true }
)

watch(
  () => props.modelValue,
  () => {
    selection.selectWithValue(props.modelValue)
  },
  // 上面的列 watcher 已完成初始选择，避免同一初值遍历两次。
  { deep: true }
)

const rootTokenClasses = computed(() => [
  theme.class('padding', { explicit: props.customStyle }).value,
  tokenClass('picker-view-bg', 'picker-view.root', 'background-color', '.wd-picker-view--bg', props.customStyle)
])
const rootStyle = computed(
  () =>
    styleToString({
      position: 'relative',
      width: '100%',
      'box-sizing': 'border-box',
      ...theme.style('padding').value,
      ...(isThemeStyleEnabled('picker-view-bg', 'picker-view.root', 'background-color', '.wd-picker-view--bg')
        ? {}
        : { 'background-color': componentBackground(themeTokens.value, 'picker-view-bg') })
    }) + props.customStyle
)

const pickerViewStyle = computed(() => `width:100%;height:${addUnit(resolvedItemHeight.value * resolvedVisibleItemCount.value)};`)

const rollerTokenClasses = computed(() => [theme.class('roller-bg').value, theme.class('roller-border-radius').value])
const rollerStyle = computed(() =>
  styleToString({
    position: 'absolute',
    left: '0px',
    right: '0px',
    // 选中行位置与行高都由 props.itemHeight 派生，保持具体值。
    top: addUnit((resolvedItemHeight.value * resolvedVisibleItemCount.value - resolvedItemHeight.value) / 2),
    height: itemHeightStyle.value,
    ...theme.style('roller-bg').value,
    ...theme.style('roller-border-radius').value,
    'pointer-events': 'none'
  })
)

/** 指示器行高必须与 itemHeight 一致；行内容行高同样由 itemHeight 推导。 */
const indicatorStyle = computed(() =>
  styleToString({
    height: itemHeightStyle.value,
    'background-color': 'transparent',
    'border-top-width': '0px',
    'border-bottom-width': '0px',
    'border-left-width': '0px',
    'border-right-width': '0px',
    'border-radius': '0px'
  })
)

/**
 * 遮罩背景。Web/微信使用单个遮罩节点的多层渐变（与旧样式一致）；
 * 原生 App 只公开 mask-top-style / mask-bottom-style，分别输出单层渐变，
 * 不把多层渐变字符串当作 App 已支持。
 */
const maskStyle = computed(() => {
  let style = ''
  // #ifndef APP
  style = `background-image:${maskBgBridge.value.value};background-position:top,bottom;background-repeat:no-repeat;`
  // #endif
  return style
})

const maskTopStyle = computed(
  () => `background-image:linear-gradient(to bottom,${maskStartColorBridge.value.value},${maskEndColorBridge.value.value});`
)
const maskBottomStyle = computed(
  () => `background-image:linear-gradient(to top,${maskStartColorBridge.value.value},${maskEndColorBridge.value.value});`
)

const itemTokenClasses = computed(() => theme.class('column-item-padding').value)
const itemStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    // 行高由 props.itemHeight 派生，保持具体值。
    height: itemHeightStyle.value,
    'box-sizing': 'border-box',
    ...theme.style('column-item-padding').value
  })
)

function isActive(columnIndex: number, rowIndex: number): boolean {
  return selectedIndex.value[columnIndex] === rowIndex
}

/** 行级状态类保持在模板里；主题消费的落点在同节点 base 类 + 行 padding 修饰。 */
function itemClass(row: PickerOption, columnIndex: number, rowIndex: number): string {
  const classes = ['wd-picker-view__column-item', itemTokenClasses.value]
  if (row.disabled) classes.push('wd-picker-view__column-item--disabled')
  if (isActive(columnIndex, rowIndex)) classes.push('wd-picker-view__column-item--active')
  return classes.filter((item) => Boolean(item)).join(' ')
}

const itemTextTokenClasses = computed(() => [
  theme.class('column-item-font-size').value,
  theme.class('column-item-color').value,
  theme.class('column-item-disabled-color').value,
  theme.class('column-item-font-weight-active').value,
  theme.class('disabled-opacity').value
])

/** 文字节点自身带 base 类；状态修饰只按行状态追加，禁用与选中互不覆盖。 */
function itemTextClass(row: PickerOption, columnIndex: number, rowIndex: number): string {
  const [fontSize, color, disabledColor, fontWeightActive, disabledOpacity] = itemTextTokenClasses.value
  const classes = ['wd-picker-view__column-item-text', fontSize]
  if (row.disabled) classes.push(disabledColor, disabledOpacity)
  else classes.push(color)
  if (isActive(columnIndex, rowIndex)) classes.push(fontWeightActive)
  return classes.filter((item) => Boolean(item)).join(' ')
}

function itemTextStyle(row: PickerOption, columnIndex: number, rowIndex: number): string {
  const style: Record<string, string> = {
    width: '100%',
    'text-align': 'center',
    ...theme.style('column-item-font-size').value,
    // 行内容行高与指示器一致，由 props.itemHeight 派生，保持具体值。
    'line-height': itemHeightStyle.value
  }
  Object.assign(style, row.disabled ? theme.style('column-item-disabled-color').value : theme.style('column-item-color').value)
  Object.assign(style, row.disabled ? theme.style('disabled-opacity').value : { opacity: '1' })
  Object.assign(style, isActive(columnIndex, rowIndex) ? theme.style('column-item-font-weight-active').value : { 'font-weight': '400' })
  style.overflow = 'hidden'
  style['white-space'] = 'nowrap'
  style['text-overflow'] = 'ellipsis'
  return styleToString(style)
}

interface PickerViewChangeEvent {
  detail?: {
    value?: unknown
  }
}

function toIndex(value: unknown): number {
  const number = Number(value || 0)
  return Number.isFinite(number) ? Math.trunc(number) : 0
}

/** 与旧版一致：change 先接受原生下标，nextTick 再写纠偏结果，连续选择同一禁用项仍会回弹。 */
function onChange(event: PickerViewChangeEvent) {
  const raw = event && event.detail ? event.detail.value : undefined
  if (!Array.isArray(raw)) return
  const normalized = raw.map(toIndex)
  const origin = selectedIndex.value.slice()
  const changeRevision = revision
  selectedIndex.value = normalized.slice()
  nextTick(() => {
    if (disposed || changeRevision !== revision) return
    selectedIndex.value = selection.correctSelected(normalized)
    const columnIndex = selection.getChangeColumnIndex(selectedIndex.value, origin)
    if (props.cascade && columnIndex !== -1) {
      selection.updateCascadeColumns(columnIndex, selectedIndex.value)
    }
    handleChange(columnIndex)
  })
}

/** 不同选中值才发 update:modelValue，再在下一 tick 发稳定快照的 change。 */
function handleChange(columnIndex: number) {
  const values = selectedValues.value.slice()
  if (isSamePickerValues(values, props.modelValue)) return
  const payload: PickerViewChangePayload = {
    selectedValues: values,
    selectedOptions: selectedOptions.value.slice(),
    selectedLabels: selectedLabels.value.slice(),
    selectedIndexes: selectedIndex.value.slice(),
    columnIndex
  }
  const changeRevision = revision
  emit('update:modelValue', values)
  nextTick(() => {
    if (disposed || changeRevision !== revision) return
    emit('change', payload)
  })
}

function onPickStart() {
  emit('pickstart')
}

function onPickEnd() {
  emit('pickend')
}

function getSelectedOptions(): PickerOption[] {
  return selectedOptions.value
}

function getSelectedValues(): PickerValue[] {
  return selectedValues.value
}

function getSelectedLabels(): string[] {
  return selectedLabels.value
}

function getSelectedIndex(): number[] {
  return selectedIndex.value
}

function getColumnsData(): PickerOption[][] {
  return selection.getColumnsData()
}

function getColumnData(columnIndex: number): PickerOption[] {
  return selection.getColumnData(columnIndex)
}

function getColumnIndex(columnIndex: number): number {
  return selection.getColumnIndex(columnIndex)
}

function resetColumns(columns: PickerColumns) {
  revision++
  selection.resetColumns(columns)
}

onBeforeUnmount(() => {
  disposed = true
  revision++
})

defineExpose<PickerViewExpose>({
  getSelectedOptions,
  getSelectedValues,
  getColumnsData,
  getColumnData,
  getColumnIndex,
  getSelectedLabels,
  getSelectedIndex,
  resetColumns
})
</script>

<style lang="scss">
@use './index.scss';
</style>
