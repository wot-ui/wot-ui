<template>
  <view :class="`wd-select-picker ${customClass}`" :style="customStyle">
    <wd-action-sheet
      v-model="pickerShow"
      :title="title || translate('title')"
      :close-on-click-modal="closeOnClickModal"
      :z-index="zIndex"
      :safe-area-inset-bottom="safeAreaInsetBottom"
      :root-portal="rootPortal"
      @close="close"
      @after-enter="scrollIntoView ? setScrollIntoView() : ''"
      custom-class="wd-select-picker__popup"
    >
      <wd-search
        v-if="filterable"
        v-model="filterVal"
        :placeholder="filterPlaceholder || translate('filterPlaceholder')"
        hide-cancel
        placeholder-left
        @change="handleFilterChange"
      />
      <scroll-view
        :class="`wd-select-picker__wrapper ${loading ? 'is-loading' : ''} ${customContentClass}`"
        :scroll-y="!loading"
        :scroll-top="scrollTop"
        :scroll-with-animation="true"
        @scroll="handleScroll"
      >
        <!-- 多选 -->
        <view v-if="type === 'checkbox' && isArray(selectList)" class="wd-select-picker__checkbox" id="wd-checkbox-group">
          <wd-checkbox-group
            v-model="selectList"
            :size="selectSize"
            :checked-color="checkedColor"
            :min="min"
            :max="max"
            type="square"
            placement="right"
            @change="handleChange"
          >
            <view v-for="(item, index) in filterColumns" :key="item[valueKey]" :id="'check' + index" class="wd-select-picker__checkbox-item">
              <wd-checkbox
                :name="item[valueKey]"
                :disabled="item.disabled"
                custom-class="wd-select-picker__option"
                :custom-label-class="$slots['option-content'] ? 'wd-select-picker__option-content' : 'wd-select-picker__checkbox-label'"
              >
                <slot
                  v-if="$slots['option-content']"
                  name="option-content"
                  :option="filteredRawColumns[index] || item"
                  :index="index"
                  :selected="isOptionSelected(item[valueKey])"
                  :disabled="isOptionDisabled(filteredRawColumns[index] || item, isOptionSelected(item[valueKey]))"
                />
                <block v-else-if="showHighlightText">
                  <block v-for="text in item[labelKey]" :key="text.label">
                    <text v-if="text.type === 'active'" class="wd-select-picker__text-active">{{ text.label }}</text>
                    <block v-else>{{ text.label }}</block>
                  </block>
                </block>
                <block v-else>
                  {{ item[labelKey] }}
                </block>
              </wd-checkbox>
            </view>
          </wd-checkbox-group>
        </view>
        <!-- 单选 -->
        <view v-if="type === 'radio' && !isArray(selectList)" class="wd-select-picker__radio" id="wd-radio-group">
          <wd-radio-group
            v-model="selectList"
            cell
            :size="selectSize"
            :checked-color="checkedColor"
            placement="right"
            type="dot"
            @change="handleChange"
          >
            <view v-for="(item, index) in filterColumns" :key="index" :id="'radio' + index" class="wd-select-picker__radio-item">
              <wd-radio
                :value="item[valueKey]"
                :disabled="item.disabled"
                custom-class="wd-select-picker__option"
                :custom-label-class="$slots['option-content'] ? 'wd-select-picker__option-content' : 'wd-select-picker__radio-label'"
              >
                <slot
                  v-if="$slots['option-content']"
                  name="option-content"
                  :option="filteredRawColumns[index] || item"
                  :index="index"
                  :selected="isOptionSelected(item[valueKey])"
                  :disabled="isOptionDisabled(filteredRawColumns[index] || item, isOptionSelected(item[valueKey]))"
                />
                <block v-else-if="showHighlightText">
                  <block v-for="text in item[labelKey]" :key="text.label">
                    <text :class="`${text.type === 'active' ? 'wd-select-picker__text-active' : ''}`">{{ text.label }}</text>
                  </block>
                </block>
                <block v-else>
                  {{ item[labelKey] }}
                </block>
              </wd-radio>
            </view>
          </wd-radio-group>
        </view>
        <view v-if="loading" class="wd-select-picker__loading" @touchmove="noop">
          <wd-loading :color="loadingColor" custom-class="wd-select-picker__loading-icon" />
        </view>
      </scroll-view>
      <!-- 确认按钮 -->
      <view v-if="showConfirm" class="wd-select-picker__footer">
        <wd-button block size="large" @click="onConfirm" :disabled="loading">{{ confirmButtonText || translate('confirm') }}</wd-button>
      </view>
    </wd-action-sheet>
  </view>
</template>
<script lang="ts">
export default {
  name: 'wd-select-picker',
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
import wdActionSheet from '../wd-action-sheet/wd-action-sheet.vue'
import wdCheckbox from '../wd-checkbox/wd-checkbox.vue'
import wdCheckboxGroup from '../wd-checkbox-group/wd-checkbox-group.vue'
import wdRadio from '../wd-radio/wd-radio.vue'
import wdRadioGroup from '../wd-radio-group/wd-radio-group.vue'
import wdButton from '../wd-button/wd-button.vue'
import wdLoading from '../wd-loading/wd-loading.vue'
import wdSearch from '../wd-search/wd-search.vue'

import { getCurrentInstance, onBeforeMount, onBeforeUnmount, ref, watch, nextTick, computed } from 'vue'
import { getRect, isArray, isDef, isFunction, pause } from '../../common/util'
import { callInterceptor } from '../../common/interceptor'
import { useTranslate } from '../../composables/useTranslate'
import { useFormDisabled } from '../../composables/useFormDisabled'
import { selectPickerProps, type SelectPickerExpose, type SelectPickerOptionContentSlotProps } from './types'

const { translate } = useTranslate('select-picker')

const props = defineProps(selectPickerProps)
const formDisabled = useFormDisabled({})
defineSlots<{
  'option-content'?: (props: SelectPickerOptionContentSlotProps) => any
}>()
const emit = defineEmits(['change', 'cancel', 'confirm', 'update:modelValue', 'open', 'close', 'update:visible'])

const pickerShow = ref<boolean>(false)
const selectList = ref<Array<number | boolean | string> | number | boolean | string | undefined>([])
const isConfirm = ref<boolean>(false)
const lastSelectList = ref<Array<number | boolean | string> | number | boolean | string | undefined>([])
const filterVal = ref<string>('')
const filterColumns = ref<Array<Record<string, any>>>([])
const scrollTop = ref<number>(0) // 滚动位置
let confirmationVersion = 0
let scrollVersion = 0
let isResettingScrollTop = false

function invalidateScroll() {
  scrollVersion++
}

const valueItemMap = computed(() => {
  const map = new Map<string | number | boolean | undefined, Record<string, any>>()
  const { columns, valueKey } = props
  columns.forEach((item) => {
    map.set(item[valueKey], item)
  })
  return map
})

const showHighlightText = computed(() => {
  return props.filterable && !!filterVal.value
})

const filteredRawColumns = computed(() => {
  if (props.filterable && filterVal.value) {
    return props.columns.filter((item) => String(item[props.labelKey] ?? '').indexOf(filterVal.value) > -1)
  }
  return props.columns
})

function isOptionSelected(value: string | number | boolean | undefined) {
  if (props.type === 'checkbox') {
    return isArray(selectList.value) && selectList.value.indexOf(value as string | number | boolean) > -1
  }
  return !isArray(selectList.value) && selectList.value === value
}

function isOptionDisabled(option: Record<string, any>, selected: boolean) {
  if (formDisabled.value) {
    return true
  }
  if (isDef(option.disabled)) {
    return Boolean(option.disabled)
  }
  if (props.type === 'checkbox') {
    const selectedCount = isArray(selectList.value) ? selectList.value.length : 0
    if ((props.max && selectedCount >= props.max && !selected) || (props.min && selectedCount <= props.min && selected)) {
      return true
    }
  }
  return false
}

function getModelValueWatchKey(value: string | number | boolean | (string | number | boolean)[] | undefined) {
  if (!isDef(value)) return 'undefined'
  if (isArray(value)) return `array:${JSON.stringify(value.map((item) => [typeof item, String(item)]))}`
  return `${typeof value}:${String(value)}`
}

function getColumnsWatchKey(columns: Record<string, any>[]) {
  const { valueKey, labelKey } = props
  return JSON.stringify(
    columns.map((item) => [
      getModelValueWatchKey(item[valueKey]),
      String(item[labelKey] ?? ''),
      item.disabled === undefined ? 'undefined' : item.disabled === null ? 'null' : Boolean(item.disabled)
    ])
  )
}

watch(
  [() => props.type, () => getModelValueWatchKey(props.modelValue)],
  ([type], [previousType]) => {
    invalidateScroll()
    const nextValue = valueFormat(props.modelValue)
    // change 后父级可能回写正在校验的选项。仅模式或草稿实际改变时废弃本次确认。
    if (type !== previousType || getModelValueWatchKey(nextValue) !== getModelValueWatchKey(selectList.value)) {
      confirmationVersion++
    }
    lastSelectList.value = nextValue
    selectList.value = nextValue
  },
  {
    immediate: true
  }
)

watch(
  [() => getColumnsWatchKey(props.columns), () => props.filterable],
  () => {
    invalidateScroll()
    const newValue = props.columns
    if (props.filterable && filterVal.value) {
      formatFilterColumns(newValue, filterVal.value)
    } else {
      filterColumns.value = newValue
    }
  },
  {
    immediate: true
  }
)

watch(
  () => props.visible,
  (val) => {
    invalidateScroll()
    restoreExternalValue()
    if (val) isConfirm.value = false
    pickerShow.value = val
  },
  {
    immediate: true
  }
)

watch(
  () => props.loading,
  (val) => {
    if (val) invalidateScroll()
  }
)

watch(
  () => props.scrollIntoView,
  (val) => {
    if (!val) invalidateScroll()
  }
)

onBeforeMount(() => {
  selectList.value = valueFormat(props.modelValue)
  filterColumns.value = props.columns
})

onBeforeUnmount(() => {
  confirmationVersion++
  invalidateScroll()
})

const { proxy } = getCurrentInstance() as any

function handleScroll() {
  if (!isResettingScrollTop) {
    invalidateScroll()
  }
}

function getScrollTarget() {
  let wraperSelector: string = ''
  let targetSelectorPrefix: string = ''
  let selectedValue: string | number | boolean | undefined
  if (isDef(selectList.value) && selectList.value !== '' && !isArray(selectList.value)) {
    wraperSelector = '#wd-radio-group'
    targetSelectorPrefix = '#radio'
    selectedValue = selectList.value
  } else if (isArray(selectList.value) && selectList.value.length > 0) {
    wraperSelector = '#wd-checkbox-group'
    targetSelectorPrefix = '#check'
    selectedValue = selectList.value[0]
  }
  const targetIndex = filterColumns.value.findIndex((item) => item[props.valueKey] === selectedValue)
  if (!wraperSelector || !targetSelectorPrefix || targetIndex < 0) {
    return null
  }
  return {
    wraperSelector,
    targetSelector: `${targetSelectorPrefix}${targetIndex}`,
    selectedValue
  }
}

async function setScrollIntoView() {
  const version = ++scrollVersion
  const initialTarget = getScrollTarget()
  if (!initialTarget || !pickerShow.value || props.loading) {
    return
  }

  const isScrollTaskValid = () => {
    if (version !== scrollVersion || !pickerShow.value || props.loading) {
      return false
    }
    const currentTarget = getScrollTarget()
    return (
      currentTarget !== null &&
      currentTarget.wraperSelector === initialTarget.wraperSelector &&
      currentTarget.targetSelector === initialTarget.targetSelector &&
      currentTarget.selectedValue === initialTarget.selectedValue
    )
  }

  await pause(2000 / 30)
  if (!isScrollTaskValid()) {
    return
  }

  let rects: [UniApp.NodeInfo, UniApp.NodeInfo, UniApp.NodeInfo]
  try {
    rects = await Promise.all([
      getRect('.wd-select-picker__wrapper', false, proxy),
      getRect(initialTarget.wraperSelector, false, proxy),
      getRect(initialTarget.targetSelector, false, proxy)
    ])
  } catch {
    return
  }

  if (!isScrollTaskValid()) {
    return
  }

  const [scrollView, wraper, target] = rects
  if (isDef(wraper) && isDef(scrollView) && isDef(target)) {
    const isVisible = target.bottom! > scrollView.top! && target.top! < scrollView.bottom!
    if (!isVisible) {
      const nextScrollTop = Math.max(0, target.top! - wraper.top! - scrollView.height! / 2)
      if (scrollTop.value === nextScrollTop) {
        isResettingScrollTop = true
        try {
          scrollTop.value = -1
          await nextTick()
        } finally {
          isResettingScrollTop = false
        }
        if (!isScrollTaskValid()) {
          return
        }
      }
      scrollTop.value = nextScrollTop
    }
  }
}

function noop() {}

function getSelectedItem(value: string | number | boolean | undefined) {
  const { valueKey, labelKey } = props
  const selected = valueItemMap.value.get(value)

  if (selected) {
    return selected
  }

  return {
    [valueKey]: value,
    [labelKey]: ''
  }
}

function valueFormat(value: string | number | boolean | (string | number | boolean)[] | undefined) {
  return props.type === 'checkbox' ? (isArray(value) ? [...value] : []) : value
}

function handleChange({ value }: { value: string | number | boolean | (string | number | boolean)[] }) {
  confirmationVersion++
  invalidateScroll()
  selectList.value = value
  emit('change', { value })
  if (props.type === 'radio' && !props.showConfirm) {
    onConfirm()
  }
}

function close() {
  confirmationVersion++
  invalidateScroll()
  pickerShow.value = false
  emit('update:visible', false)
  if (!isConfirm.value) restoreExternalValue()
  emit('cancel')
  emit('close')
}

function open() {
  invalidateScroll()
  restoreExternalValue()
  pickerShow.value = true
  emit('update:visible', true)
  isConfirm.value = false
  emit('open')
}

function restoreExternalValue() {
  confirmationVersion++
  invalidateScroll()
  selectList.value = valueFormat(props.modelValue)
}

function onConfirm() {
  const version = ++confirmationVersion
  if (pickerShow.value !== true) {
    return
  }
  if (props.loading) {
    invalidateScroll()
    pickerShow.value = false
    emit('update:visible', false)
    emit('confirm')
    emit('close')
    return
  }
  callInterceptor(props.beforeConfirm, {
    args: [selectList.value],
    done: () => {
      if (version === confirmationVersion) handleConfirm()
    }
  })
}

function handleConfirm() {
  invalidateScroll()
  isConfirm.value = true
  pickerShow.value = false
  emit('update:visible', false)
  lastSelectList.value = valueFormat(selectList.value)
  let selectedItems: Record<string, any> = {}
  if (props.type === 'checkbox') {
    selectedItems = (isArray(lastSelectList.value) ? lastSelectList.value : []).map((item) => {
      return getSelectedItem(item)
    })
  } else {
    selectedItems = getSelectedItem(lastSelectList.value as string | number | boolean | undefined)
  }
  emit('update:modelValue', lastSelectList.value)
  emit('confirm', {
    value: lastSelectList.value,
    selectedItems
  })
  emit('close')
}

function escapeRegExp(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function getFilterText(label: string, filterVal: string): Array<{ type: 'active' | 'normal'; label: string }> {
  const reg = new RegExp(`(${escapeRegExp(filterVal)})`, 'g')

  return label.split(reg).map((text) => {
    return {
      type: text === filterVal ? 'active' : 'normal',
      label: text
    }
  })
}

function handleFilterChange({ value }: { value: string }) {
  invalidateScroll()
  filterVal.value = value
  if (value === '') {
    filterColumns.value = props.columns
  } else {
    formatFilterColumns(props.columns, value)
  }
}

function formatFilterColumns(columns: Record<string, any>[], filterVal: string) {
  const filterColumnsTemp = columns.filter((item) => {
    return String(item[props.labelKey] ?? '').indexOf(filterVal) > -1
  })

  const formatFilterColumns = filterColumnsTemp.map((item) => {
    return {
      ...item,
      [props.labelKey]: getFilterText(String(item[props.labelKey] ?? ''), filterVal)
    }
  })
  filterColumns.value = formatFilterColumns
}

const showConfirm = computed(() => {
  return (props.type === 'radio' && props.showConfirm) || props.type === 'checkbox'
})

defineExpose<SelectPickerExpose>({
  close,
  open
})
</script>
<style lang="scss">
@use './index.scss';
</style>
