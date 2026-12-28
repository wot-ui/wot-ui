<template>
  <view :class="['wd-select-picker', props.customClass]" :style="props.customStyle">
    <wd-action-sheet
      :model-value="pickerShow"
      :title="props.title || translate('title')"
      :close-on-click-modal="props.closeOnClickModal"
      :z-index="props.zIndex"
      :safe-area-inset-bottom="props.safeAreaInsetBottom"
      :root-portal="props.rootPortal"
      :custom-style="panelStyle"
      @close="close"
      @after-enter="handleAfterEnter"
    >
      <wd-search
        v-if="props.filterable"
        v-model="filterValue"
        :placeholder="props.filterPlaceholder || translate('filterPlaceholder')"
        hide-cancel
        placeholder-left
      />
      <view :class="viewportClass" :style="viewportStyle">
        <scroll-view
          :id="pickerId + '-scroll'"
          :class="wrapperClass"
          :direction="props.loading ? 'none' : 'vertical'"
          :scroll-top="scrollTop"
          :scroll-with-animation="scrollWithAnimation"
          :style="wrapperStyle"
          @scroll="handleListScroll"
        >
          <view :id="pickerId + '-content'" :class="contentClass" :style="contentStyle">
            <view v-if="windowRange.before" :style="'height:' + windowRange.before + 'px;flex-shrink:0;'" />
            <wd-checkbox-group
              v-if="props.type === 'checkbox'"
              :model-value="checkboxValue"
              :checked-color="props.checkedColor"
              :min="props.min"
              :max="props.max"
              :readonly="props.loading"
              type="square"
              placement="right"
              @change="handleChange"
            >
              <template v-if="hasOptionContentSlot">
                <view
                  v-for="row in rows"
                  :id="rowId(row.index)"
                  :key="rowKey(row.value)"
                  :class="[itemClass, 'wd-select-picker__item--custom']"
                  :style="itemStyle"
                  @click="handleOptionRowClick(row)"
                >
                  <view class="wd-select-picker__option-content" :style="optionContentStyle(row)">
                    <slot name="option-content" :option="row.option" :index="row.index" :selected="row.selected" :disabled="row.disabled" />
                  </view>
                  <view class="wd-select-picker__option-control" @click.stop="noop">
                    <wd-checkbox :name="row.value" :disabled="row.option.disabled" custom-style="width:auto;flex-shrink:0;" />
                  </view>
                </view>
              </template>
              <template v-else>
                <view v-for="row in rows" :id="rowId(row.index)" :key="rowKey(row.value)" :class="itemClass" :style="itemStyle">
                  <wd-checkbox :name="row.value" :disabled="row.option.disabled" custom-label-class="wd-select-picker__label">
                    <template #default="{ labelStyle }">
                      <text class="wd-select-picker__label" :style="labelStyle">
                        <text
                          v-for="(part, partIndex) in row.parts"
                          :key="partIndex"
                          :class="part.active ? activeLabelClass : ''"
                          :style="partStyle(labelStyle, part)"
                        >
                          {{ part.label }}
                        </text>
                      </text>
                    </template>
                  </wd-checkbox>
                </view>
              </template>
            </wd-checkbox-group>
            <wd-radio-group
              v-else
              :model-value="radioValue"
              :checked-color="props.checkedColor"
              :readonly="props.loading"
              placement="right"
              type="dot"
              @change="handleChange"
            >
              <template v-if="hasOptionContentSlot">
                <view
                  v-for="row in rows"
                  :id="rowId(row.index)"
                  :key="rowKey(row.value)"
                  :class="[itemClass, 'wd-select-picker__item--custom']"
                  :style="itemStyle"
                  @click="handleOptionRowClick(row)"
                >
                  <view class="wd-select-picker__option-content" :style="optionContentStyle(row)">
                    <slot name="option-content" :option="row.option" :index="row.index" :selected="row.selected" :disabled="row.disabled" />
                  </view>
                  <view class="wd-select-picker__option-control" @click.stop="noop">
                    <wd-radio :value="row.value" :disabled="row.option.disabled" custom-style="width:auto;flex-shrink:0;" />
                  </view>
                </view>
              </template>
              <template v-else>
                <view v-for="row in rows" :id="rowId(row.index)" :key="rowKey(row.value)" :class="itemClass" :style="itemStyle">
                  <wd-radio :value="row.value" :disabled="row.option.disabled" custom-label-class="wd-select-picker__label">
                    <template #default="{ labelStyle }">
                      <text class="wd-select-picker__label" :style="labelStyle">
                        <text
                          v-for="(part, partIndex) in row.parts"
                          :key="partIndex"
                          :class="part.active ? activeLabelClass : ''"
                          :style="partStyle(labelStyle, part)"
                        >
                          {{ part.label }}
                        </text>
                      </text>
                    </template>
                  </wd-radio>
                </view>
              </template>
            </wd-radio-group>
            <view v-if="windowRange.after" :style="'height:' + windowRange.after + 'px;flex-shrink:0;'" />
          </view>
        </scroll-view>
        <!-- 原生 z-index 只比较直接兄弟；遮罩与整个 scroll-view 同层。 -->
        <view v-if="props.loading" class="wd-select-picker__loading" @touchmove.stop.prevent="noop" @click.stop="noop">
          <wd-loading :color="props.loadingColor" :size="tokens['select-picker-loading-icon-size']" />
        </view>
      </view>
      <view v-if="showFooter" :class="footerClass" :style="footerStyle">
        <wd-button
          block
          size="large"
          :text="props.confirmButtonText || translate('confirm')"
          :disabled="props.loading || confirming"
          @click="confirm"
        />
      </view>
    </wd-action-sheet>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, useSlots, watch } from 'vue'
import WdActionSheet from '../wd-action-sheet/wd-action-sheet.vue'
import WdCheckbox from '../wd-checkbox/wd-checkbox.vue'
import WdCheckboxGroup from '../wd-checkbox-group/wd-checkbox-group.vue'
import WdRadio from '../wd-radio/wd-radio.vue'
import WdRadioGroup from '../wd-radio-group/wd-radio-group.vue'
import WdButton from '../wd-button/wd-button.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import WdSearch from '../wd-search/wd-search.vue'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { componentBackground } from '../../styles/theme'
import { themeStyleClass, themeStyleFallback } from '../../styles/theme-style'
import { useComponentTheme } from '../../styles/theme-role'
import { selectPickerTheme } from './theme.generated'
import { usePagePortal } from '../../composables/use-page-portal'
import { useFormDisabled } from '../wd-form/use-form-disabled'
import {
  selectPickerProps,
  type SelectPickerConfirmPayload,
  type SelectPickerExpose,
  type SelectPickerOption,
  type SelectPickerOptionContentSlotProps,
  type SelectPickerOptionValue,
  type SelectPickerValue
} from './types'
import { copySelectValue, createSelectPickerId, getSelectItems, splitSelectLabel } from './selection'
import { readPixelHeight, resolveFixedWindow } from '../../common/fixed-window'
import { createSelectPickerMeasure, type SelectPickerRects } from './measure'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('select-picker')

defineOptions({ name: 'wd-select-picker', styleIsolation: 'isolated', externalClasses: ['custom-class', 'custom-content-class'] })
const props = defineProps(selectPickerProps)
const formDisabled = useFormDisabled({})
defineSlots<{
  'option-content'?: (props: SelectPickerOptionContentSlotProps) => any
}>()
const slots = useSlots()
const hasOptionContentSlot = computed(() => !!slots['option-content'])
const emit = defineEmits<{
  'update:modelValue': [value: SelectPickerValue]
  'update:visible': [value: boolean]
  change: [payload: { value: SelectPickerValue }]
  confirm: [payload: SelectPickerConfirmPayload]
  cancel: []
  open: []
  close: []
}>()

const { tokens } = useGlobalConfig()
const theme = useComponentTheme(selectPickerTheme)
const pagePortal = usePagePortal()
const active = computed(() => !pagePortal || !['hidden', 'disposed'].includes(pagePortal.status.value))
const pickerId = createSelectPickerId()
const rowId = (index: number) => `${pickerId}-item-${index}`
const rowKey = (value: string | number | boolean) => `${typeof value}:${String(value)}`
const pickerShow = ref(false)
const draft = ref<SelectPickerValue>(copySelectValue(props.modelValue, props.type))
const filterValue = ref('')
const scrollTop = ref(0)
let scrollWithAnimation = true
// #ifdef MP-WEIXIN
// 千项列表远跳采用即时定位，避免平台滚动动画途中的空白画面。
scrollWithAnimation = false
// #endif
const confirming = ref(false)
const checkboxValue = computed(() => (Array.isArray(draft.value) ? draft.value : []))
const radioValue = computed(() => (Array.isArray(draft.value) ? '' : draft.value))
const observedScrollTop = ref(0)
const query = computed(() => (props.filterable ? filterValue.value : ''))
const filteredColumns = computed(() => props.columns.filter((option) => String(option[props.labelKey] ?? '').includes(query.value)))
const windowRange = computed(() => {
  const range = resolveFixedWindow(
    filteredColumns.value.length,
    observedScrollTop.value,
    readPixelHeight(tokens.value['select-picker-wrapper-max-height']),
    props.virtualItemHeight,
    props.virtual
  )
  // #ifdef APP-ANDROID || APP-IOS || MP-WEIXIN
  // 平台滚动经过窗口外区域时会显示空白，保留固定行高并完整渲染。
  if (range.virtual) return { start: 0, end: filteredColumns.value.length, before: 0, after: 0, virtual: true }
  // #endif
  return range
})
const windowStart = computed(() => windowRange.value.start)
const windowEnd = computed(() => windowRange.value.end)
interface SelectPickerDisplayRow {
  option: SelectPickerOption
  index: number
  value: SelectPickerOptionValue
  selected: boolean
  disabled: boolean
  parts: ReturnType<typeof splitSelectLabel>
}
function isOptionSelected(value: SelectPickerOptionValue) {
  if (props.type === 'checkbox') return checkboxValue.value.indexOf(value) > -1
  return !Array.isArray(draft.value) && draft.value === value
}
function isOptionDisabled(option: SelectPickerOption, selected: boolean) {
  if (formDisabled.value) return true
  if (option.disabled !== undefined && option.disabled !== null) return Boolean(option.disabled)
  if (props.type === 'checkbox') {
    const selectedCount = checkboxValue.value.length
    if ((props.max !== 0 && selectedCount >= props.max && !selected) || (props.min !== 0 && selectedCount <= props.min && selected)) {
      return true
    }
  }
  return false
}
const rows = computed<SelectPickerDisplayRow[]>(() =>
  filteredColumns.value.slice(windowStart.value, windowEnd.value).map((option, offset) => {
    const value = option[props.valueKey]
    const selected = isOptionSelected(value)
    return {
      option,
      index: windowStart.value + offset,
      value,
      selected,
      disabled: isOptionDisabled(option, selected),
      parts: splitSelectLabel(String(option[props.labelKey] ?? ''), query.value)
    }
  })
)
function optionContentStyle(row: SelectPickerDisplayRow) {
  const style: Record<string, string> = {
    'margin-right': tokens.value[props.type === 'checkbox' ? 'checkbox-label-margin' : 'radio-label-margin']
  }
  if (row.disabled) {
    style.opacity = tokens.value[props.type === 'checkbox' ? 'checkbox-opacity-disabled' : 'radio-disabled']
  }
  return styleToString(style)
}
function handleOptionRowClick(row: SelectPickerDisplayRow) {
  if (props.loading || !pickerShow.value || !active.value || row.disabled) return
  if (props.type === 'checkbox') {
    const next = checkboxValue.value.slice()
    const index = next.indexOf(row.value)
    if (index > -1) {
      next.splice(index, 1)
    } else {
      if (props.max !== 0 && next.length >= props.max) return
      next.push(row.value)
    }
    handleChange({ value: next })
    return
  }
  if (row.value === undefined || row.value === null) return
  handleChange({ value: row.value })
}
function handleListScroll(event: { detail?: { scrollTop?: number } }) {
  if (!windowRange.value.virtual) return
  observedScrollTop.value = Math.max(0, Number(event.detail?.scrollTop) || 0)
}
const showFooter = computed(() => props.type === 'checkbox' || props.showConfirm)

const panelStyle = computed(() => `background-color:${componentBackground(tokens.value, 'select-picker-bg')};`)
/** 视口高度同时被 readPixelHeight 读取用于虚拟窗口计算，这里只接管最终样式落点。 */
const viewportStyle = computed(() => styleToString(theme.style('viewport-height').value))
const wrapperStyle = computed(() =>
  styleToString({
    ...theme.style('wrapper-padding-left', { fallback: tokens.value['select-picker-wrapper-padding-horizontal'] }).value,
    ...theme.style('wrapper-padding-right', { fallback: tokens.value['select-picker-wrapper-padding-horizontal'] }).value
  })
)
const contentStyle = computed(() => (props.loading ? styleToString(theme.style('content-opacity').value) : 'opacity:1;'))
const itemStyle = computed(
  () =>
    styleToString(theme.style('item-padding').value) +
    (windowRange.value.virtual ? `height:${props.virtualItemHeight}px;box-sizing:border-box;overflow:hidden;flex-shrink:0;` : '')
)
const activeStyle = computed(() =>
  styleToString(
    themeStyleFallback(
      tokens.value,
      'select-picker-text-active-color',
      'select-picker.label-active',
      'color',
      '.wd-select-picker__label--active-color'
    )
  )
)
const footerStyle = computed(() =>
  styleToString({
    ...theme.style('footer-border-color').value,
    ...theme.style('footer-padding').value
  })
)

/** 修饰类与内联值共用同一准入判定：已验收平台交给 SCSS 变量，其余平台保留具体值。 */
const viewportClass = computed(() => ['wd-select-picker__viewport', theme.class('viewport-height').value])
const wrapperClass = computed(() => ['wd-select-picker__wrapper', props.customContentClass, theme.class('wrapper-padding-left').value])
const contentClass = computed(() => ['wd-select-picker__content', props.loading ? theme.class('content-opacity').value : ''])
const itemClass = computed(() => ['wd-select-picker__item', theme.class('item-padding').value])
const activeLabelClass = computed(() =>
  themeStyleClass(tokens.value, 'select-picker-text-active-color', 'select-picker.label-active', 'color', '.wd-select-picker__label--active-color')
)
/** 启用 CSS 时移除标签内联颜色，避免覆盖搜索高亮类的最终值。 */
function partStyle(labelStyle: string, part: { active?: boolean }) {
  if (!part.active) return labelStyle
  return (activeStyle.value ? labelStyle : labelStyle.replace(/color\s*:[^;]+;?/g, '')) + activeStyle.value
}
const footerClass = computed(() => ['wd-select-picker__footer', theme.class('footer-border-color').value, theme.class('footer-padding').value])

// #ifdef WEB || APP-ANDROID || MP-WEIXIN
let panelEntered = false
// #endif
let disposed = false
let confirmationVersion = 0
let scrollVersion = 0
const instance = getCurrentInstance()
const measure = createSelectPickerMeasure(
  (selectors, done) => {
    if (typeof uni === 'undefined' || !uni.createSelectorQuery || !instance?.proxy) {
      done(null)
      return
    }
    const query = uni.createSelectorQuery().in(instance.proxy)
    selectors.forEach((selector) => query.select(selector).boundingClientRect(() => {}))
    query.exec((result: unknown) => done(Array.isArray(result) && result.length === 3 ? (result as SelectPickerRects) : null))
  },
  (top) => {
    const ticket = scrollVersion
    // 强制产生同一目标位置的第二次滚动更新，不沿用旧页面的 scroll-top 值。
    scrollTop.value = -1
    nextTick(() => {
      if (!disposed && ticket === scrollVersion && pickerShow.value && active.value) scrollTop.value = top
    })
  },
  // #ifdef MP-WEIXIN
  // 千项 setData 后的原生查询可能超过 500ms，保留有效结果的等待窗口。
  5000
  // #endif
)

function invalidateScroll() {
  scrollVersion++
  measure.cancel()
}

function invalidateConfirmation() {
  confirmationVersion++
  confirming.value = false
}

function handleAfterEnter() {
  // #ifdef WEB || APP-ANDROID || MP-WEIXIN
  panelEntered = true
  // #endif
  scheduleScroll()
}

function scheduleScroll() {
  invalidateScroll()
  if (!props.scrollIntoView || props.loading || !pickerShow.value || !active.value) return
  // #ifdef WEB || APP-ANDROID || MP-WEIXIN
  // 入场期间先保留最新选择，避免弹层和原生 scroll-view 的位移动画重叠后停在错误位置。
  if (!panelEntered) return
  // #endif
  const ticket = scrollVersion
  nextTick(() => {
    if (disposed || ticket !== scrollVersion) return
    const selected = Array.isArray(draft.value) ? draft.value[0] : draft.value
    if (selected === undefined || selected === '') return
    const index = filteredColumns.value.findIndex((option) => option[props.valueKey] === selected)
    if (index >= 0 && windowRange.value.virtual) {
      const top = Math.min(
        index * props.virtualItemHeight,
        Math.max(0, filteredColumns.value.length * props.virtualItemHeight - readPixelHeight(tokens.value['select-picker-wrapper-max-height']))
      )
      observedScrollTop.value = top
      // 同值需强制刷新以支持手动滚走后重新定位；不同目标不额外下发起点命令。
      if (scrollTop.value === top) scrollTop.value = -1
      // 保留先提交窗口占位高度、下一轮再滚动的既有时序。
      nextTick(() => {
        if (!disposed && ticket === scrollVersion) scrollTop.value = top
      })
      return
    }
    if (index >= 0) measure.request([`#${pickerId}-scroll`, `#${pickerId}-content`, `#${rowId(index)}`])
  })
}

function startSession() {
  // #ifdef APP-ANDROID || MP-WEIXIN
  // 入场前先提交旧命令失效值，入场完成后再下发目标位置。
  if (!pickerShow.value && props.scrollIntoView) scrollTop.value = -1
  // #endif
  // #ifdef WEB || APP-ANDROID || MP-WEIXIN
  if (!pickerShow.value) panelEntered = false
  // #endif
  invalidateConfirmation()
  invalidateScroll()
  draft.value = copySelectValue(props.modelValue, props.type)
  pickerShow.value = true
}

/** visible 的外部赋值只同步状态，沿用旧版不额外派发 open/cancel/close 的约定。 */
watch(
  () => props.visible,
  (visible) => {
    if (visible) startSession()
    else {
      invalidateConfirmation()
      invalidateScroll()
      pickerShow.value = false
      draft.value = copySelectValue(props.modelValue, props.type)
    }
  },
  { immediate: true, flush: 'sync' }
)

watch(
  () => [props.modelValue, props.type],
  () => {
    invalidateConfirmation()
    draft.value = copySelectValue(props.modelValue, props.type)
    scheduleScroll()
  },
  { deep: true, flush: 'sync' }
)

watch(
  () => [props.columns, props.valueKey, props.labelKey, props.loading, props.beforeConfirm, props.rootPortal],
  () => {
    invalidateConfirmation()
    scheduleScroll()
  },
  { deep: true, flush: 'sync' }
)
watch(
  () => [
    filterValue.value,
    props.filterable,
    props.scrollIntoView,
    tokens.value['select-picker-wrapper-max-height'],
    props.virtual,
    props.virtualItemHeight
  ],
  () => {
    if (props.virtual) {
      observedScrollTop.value = 0
      scrollTop.value = -1
      nextTick(() => {
        if (!disposed && pickerShow.value && active.value && scrollTop.value === -1) scrollTop.value = 0
      })
    }
    scheduleScroll()
  },
  { flush: 'sync' }
)
watch(
  active,
  (value) => {
    invalidateConfirmation()
    if (value) scheduleScroll()
    else invalidateScroll()
  },
  { flush: 'sync' }
)

function open() {
  if (disposed || pickerShow.value) return
  startSession()
  emit('update:visible', true)
  emit('open')
}

function close() {
  if (disposed || !pickerShow.value) return
  invalidateConfirmation()
  invalidateScroll()
  pickerShow.value = false
  draft.value = copySelectValue(props.modelValue, props.type)
  emit('update:visible', false)
  emit('cancel')
  emit('close')
}

function handleChange({ value }: { value: SelectPickerValue | null }) {
  if (value === null || props.loading || !pickerShow.value || !active.value) return
  invalidateConfirmation()
  invalidateScroll()
  draft.value = copySelectValue(value, props.type)
  emit('change', { value: copySelectValue(draft.value, props.type) })
  if (props.type === 'radio' && !props.showConfirm) void confirm()
}

async function confirm() {
  if (disposed || !pickerShow.value || !active.value || props.loading || confirming.value) return
  const ticket = ++confirmationVersion
  const value = copySelectValue(draft.value, props.type)
  const selectedItems = getSelectItems(value, props.columns, props.valueKey, props.labelKey)
  confirming.value = true
  try {
    const allowed = props.beforeConfirm ? await props.beforeConfirm(copySelectValue(value, props.type)) : true
    if (disposed || ticket !== confirmationVersion || !pickerShow.value || !active.value) return
    confirming.value = false
    if (!allowed) return
    invalidateScroll()
    pickerShow.value = false
    emit('update:visible', false)
    emit('update:modelValue', value)
    emit('confirm', { value, selectedItems })
    emit('close')
  } catch (error) {
    if (disposed || ticket !== confirmationVersion) return
    confirming.value = false
    console.warn('[wot-ui-x] SelectPicker beforeConfirm 执行失败，保留当前选择。', error)
  }
}

function noop() {}
onBeforeUnmount(() => {
  disposed = true
  invalidateConfirmation()
  invalidateScroll()
  measure.dispose()
})
defineExpose<SelectPickerExpose>({ open, close })
</script>

<style lang="scss">
@use './index.scss';
</style>
