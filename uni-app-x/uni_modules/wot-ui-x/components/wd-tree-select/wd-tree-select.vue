<template>
  <view :class="['wd-tree-select', props.disabled ? 'wd-tree-select--disabled' : '', props.customClass]" :style="rootStyle">
    <view v-if="isRootEmpty" class="wd-tree-select__empty">
      <slot name="empty" :type="'root'" :category="null">
        <text class="wd-tree-select__empty-text" :style="emptyTextStyle">{{ resolvedEmptyText }}</text>
      </slot>
    </view>
    <template v-else>
      <scroll-view direction="vertical" class="wd-tree-select__nav" :style="navStyle">
        <view class="wd-tree-select__nav-list">
          <view
            v-for="cat in categoryViewList"
            :key="cat.renderKey"
            :class="[
              'wd-tree-select__nav-item',
              cat.active ? 'wd-tree-select__nav-item--active' : '',
              cat.disabled ? 'wd-tree-select__nav-item--disabled' : ''
            ]"
            :style="getCategoryItemStyle(cat)"
            @click="handleCategoryClick(cat)"
          >
            <view v-if="cat.active" class="wd-tree-select__nav-indicator" :style="indicatorStyle" />
            <slot
              name="category"
              :category="cat.raw"
              :index="cat.index"
              :active="cat.active"
              :disabled="cat.disabled"
              :selected-count="cat.selectedCount"
            >
              <view class="wd-tree-select__nav-main">
                <text class="wd-tree-select__nav-label" :style="getCategoryLabelStyle(cat)">{{ cat.label }}</text>
                <view v-if="cat.dot" class="wd-tree-select__nav-dot" :style="dotStyle" />
                <view v-else-if="cat.badgeText !== ''" class="wd-tree-select__nav-badge" :style="badgeStyle">
                  <text class="wd-tree-select__nav-badge-text" :style="badgeTextStyle">{{ cat.badgeText }}</text>
                </view>
              </view>
            </slot>
          </view>
        </view>
      </scroll-view>

      <scroll-view
        direction="vertical"
        class="wd-tree-select__content"
        :style="contentStyle"
        :scroll-top="contentScrollTop"
        @scroll="handleContentScroll"
      >
        <view v-if="isOptionsEmpty" class="wd-tree-select__empty">
          <slot name="empty" :type="'options'" :category="activeCategoryNode ? activeCategoryNode.raw : null">
            <text class="wd-tree-select__empty-text" :style="emptyTextStyle">{{ resolvedEmptyText }}</text>
          </slot>
        </view>
        <view v-else class="wd-tree-select__list">
          <view
            v-for="item in optionViewList"
            :key="item.renderKey"
            :class="[
              'wd-tree-select__item',
              item.selected ? 'wd-tree-select__item--selected' : '',
              item.disabled ? 'wd-tree-select__item--disabled' : ''
            ]"
            :style="optionRowStyle"
            @click="handleOptionClick(item)"
          >
            <slot
              name="option"
              :option="item.raw"
              :index="item.index"
              :selected="item.selected"
              :disabled="item.disabled"
              :category="activeCategoryNode ? activeCategoryNode.raw : null"
            >
              <text class="wd-tree-select__item-label" :style="getOptionLabelStyle(item)">{{ item.label }}</text>
              <view v-if="item.selected && props.selectedIcon" class="wd-tree-select__item-icon">
                <WdIcon :name="props.selectedIcon" :size="iconSize" :color="getOptionIconColor(item)" />
              </view>
            </slot>
          </view>
        </view>
      </scroll-view>
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebBaseTheme } from '../../composables/use-web-theme-scope'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useTranslate } from '../../composables/use-translate'
import {
  countSelectedInCategory,
  isValidTreeSelectKey,
  normalizeSelectedKeys,
  normalizeTreeOptions,
  resolveActiveCategory,
  resolveSelectedOptions,
  selectOption,
  type NormalizedTreeCategory,
  type NormalizedTreeOption
} from './engine'
import {
  treeSelectProps,
  type TreeSelectCategoryPayload,
  type TreeSelectChangePayload,
  type TreeSelectExpose,
  type TreeSelectKey,
  type TreeSelectLimitPayload,
  type TreeSelectOption,
  type TreeSelectOptionClickPayload
} from './types'

defineOptions({
  name: 'wd-tree-select',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(treeSelectProps)

const emit = defineEmits<{
  'update:modelValue': [value: TreeSelectKey | TreeSelectKey[]]
  'update:activeCategory': [value: TreeSelectKey]
  change: [payload: TreeSelectChangePayload]
  'change-category': [payload: TreeSelectCategoryPayload]
  'click-category': [payload: TreeSelectCategoryPayload]
  'click-option': [payload: TreeSelectOptionClickPayload]
  limit: [payload: TreeSelectLimitPayload]
}>()

let themeConfigContext: ReturnType<typeof useWebBaseTheme> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebBaseTheme()
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const { translate } = useTranslate('tree-select')

const internalActiveCategory = ref<TreeSelectKey | undefined>(undefined)
const contentScrollTop = ref<number>(0)
let lastContentScrollTop = 0

const tree = computed(() =>
  normalizeTreeOptions(
    props.options,
    {
      nodeKey: props.nodeKey,
      labelKey: props.labelKey,
      childrenKey: props.childrenKey,
      disabledKey: props.disabledKey
    },
    props.disabled
  )
)

const selectedKeys = computed(() => normalizeSelectedKeys(props.modelValue, props.multiple))
const selectedKeySet = computed(() => new Set<TreeSelectKey>(selectedKeys.value))

const activeCategoryNode = computed(() => resolveActiveCategory(tree.value, props.activeCategory, internalActiveCategory.value, selectedKeys.value))

const activeCategoryKey = computed<TreeSelectKey | null>(() => (activeCategoryNode.value ? activeCategoryNode.value.key : null))

const isRootEmpty = computed(() => tree.value.categories.length === 0)
const isOptionsEmpty = computed(() => !activeCategoryNode.value || activeCategoryNode.value.children.length === 0)
const resolvedEmptyText = computed(() => props.emptyText || translate('empty'))

type CategoryViewItem = NormalizedTreeCategory & {
  active: boolean
  selectedCount: number
  badgeText: string
}

type OptionViewItem = NormalizedTreeOption & {
  selected: boolean
}

function resolveCategoryBadgeText(cat: NormalizedTreeCategory, selectedCount: number): string {
  if (cat.dot) return ''
  if (cat.badge !== undefined && cat.badge !== null) {
    return cat.badge !== '' && cat.badge !== 0 ? String(cat.badge) : ''
  }
  if (props.multiple && props.showSelectedCount && selectedCount > 0) {
    return selectedCount > 99 ? '99+' : String(selectedCount)
  }
  return ''
}

const categoryViewList = computed<CategoryViewItem[]>(() => {
  const active = activeCategoryNode.value
  const set = selectedKeySet.value
  return tree.value.categories.map((cat) => {
    const selectedCount = countSelectedInCategory(cat, set)
    return {
      ...cat,
      active: active !== null && active.index === cat.index,
      selectedCount,
      badgeText: resolveCategoryBadgeText(cat, selectedCount)
    }
  })
})

const optionViewList = computed<OptionViewItem[]>(() => {
  const active = activeCategoryNode.value
  if (!active) return []
  const set = selectedKeySet.value
  return active.children.map((opt) => ({
    ...opt,
    selected: opt.key !== null && set.has(opt.key)
  }))
})

const rootStyle = computed(() => {
  const style: Record<string, string> = {
    height: addUnit(props.height),
    'background-color': tokens.value['filled-oppo'] || '#FFFFFFFF'
  }
  if (props.disabled) {
    style.opacity = tokens.value['opacity-disabled'] || '0.4'
  }
  return styleToString(style) + props.customStyle
})

const navStyle = computed(() =>
  styleToString({
    width: addUnit(props.navWidth),
    'background-color': tokens.value['filled-bottom'] || '#F7F8FAFF'
  })
)

const contentStyle = computed(() =>
  styleToString({
    'background-color': tokens.value['filled-oppo'] || '#FFFFFFFF'
  })
)

const indicatorStyle = computed(() =>
  styleToString({
    'background-color': tokens.value['primary-6'] || '#1C64FDFF'
  })
)

const dotStyle = computed(() =>
  styleToString({
    'background-color': tokens.value['danger-main'] || '#F14646FF'
  })
)

const badgeStyle = computed(() =>
  styleToString({
    'background-color': tokens.value['danger-main'] || '#F14646FF'
  })
)

const badgeTextStyle = computed(() =>
  styleToString({
    color: tokens.value['text-white'] || '#FFFFFFFF',
    'font-size': tokens.value['typography-label-size-small'] || '11px',
    'line-height': tokens.value['n-16'] || '16px'
  })
)

const optionRowStyle = computed(() =>
  styleToString({
    'border-bottom-color': tokens.value['border-light'] || '#F2F3F5FF'
  })
)

const emptyTextStyle = computed(() =>
  styleToString({
    color: tokens.value['text-auxiliary'] || '#868A9CFF',
    'font-size': tokens.value['typography-body-size-main'] || '14px',
    'line-height': tokens.value['typography-body-line-height-size-main'] || '20px'
  })
)

const iconSize = computed(() => tokens.value['n-18'] || '18px')

function getCategoryItemStyle(cat: CategoryViewItem): string {
  const bg = cat.active ? tokens.value['filled-oppo'] || '#FFFFFFFF' : 'transparent'
  return styleToString({ 'background-color': bg })
}

function getCategoryLabelStyle(cat: CategoryViewItem): string {
  const color = cat.disabled
    ? tokens.value['text-disabled'] || '#C9CBD4FF'
    : cat.active
    ? tokens.value['primary-6'] || '#1C64FDFF'
    : tokens.value['text-main'] || '#1D1F29FF'
  const fontWeight = cat.active ? tokens.value['font-weight-semibold'] || '700' : tokens.value['font-weight-regular'] || '400'
  return styleToString({
    color,
    'font-size': tokens.value['typography-body-size-main'] || '14px',
    'line-height': tokens.value['typography-body-line-height-size-main'] || '20px',
    'font-weight': fontWeight
  })
}

function getOptionLabelStyle(item: OptionViewItem): string {
  const color = item.disabled
    ? tokens.value['text-disabled'] || '#C9CBD4FF'
    : item.selected
    ? tokens.value['primary-6'] || '#1C64FDFF'
    : tokens.value['text-main'] || '#1D1F29FF'
  const fontWeight = item.selected ? tokens.value['font-weight-medium'] || '600' : tokens.value['font-weight-regular'] || '400'
  return styleToString({
    color,
    'font-size': tokens.value['typography-body-size-main'] || '14px',
    'line-height': tokens.value['typography-body-line-height-size-main'] || '20px',
    'font-weight': fontWeight
  })
}

function getOptionIconColor(item: OptionViewItem): string {
  if (item.disabled) return tokens.value['icon-disabled'] || '#C9CBD4FF'
  return tokens.value['primary-6'] || '#1C64FDFF'
}

function handleContentScroll(event: any) {
  const top = Number(event?.detail?.scrollTop)
  if (Number.isFinite(top)) {
    lastContentScrollTop = top
  }
}

function resetScroll() {
  contentScrollTop.value = lastContentScrollTop > 0 ? lastContentScrollTop : 0.01
  nextTick(() => {
    contentScrollTop.value = 0
    lastContentScrollTop = 0
  })
}

watch(tree, (nextTree) => {
  if (props.activeCategory === undefined && internalActiveCategory.value !== undefined && !nextTree.categoryByKey.has(internalActiveCategory.value)) {
    internalActiveCategory.value = undefined
  }
})

watch(activeCategoryKey, (next, prev) => {
  if (next !== prev) {
    resetScroll()
  }
})

function handleCategoryClick(cat: CategoryViewItem) {
  if (props.disabled || cat.disabled || !cat.hasValidKey || cat.key === null) return

  const payload: TreeSelectCategoryPayload = {
    value: cat.key,
    category: cat.raw,
    index: cat.index
  }
  emit('click-category', payload)

  const currentKey = activeCategoryKey.value
  const changed = currentKey !== cat.key
  if (props.activeCategory === undefined) {
    internalActiveCategory.value = cat.key
  }
  if (changed) {
    emit('update:activeCategory', cat.key)
    emit('change-category', payload)
  }
}

function handleOptionClick(item: OptionViewItem) {
  const active = activeCategoryNode.value
  if (!active || props.disabled || item.disabled || !item.hasValidKey || item.key === null) return

  const outcome = selectOption(tree.value, props.modelValue, props.multiple, props.max, item, active)
  if (!outcome.clicked) return

  emit('click-option', {
    value: item.key,
    option: item.raw,
    category: active.raw,
    index: item.index,
    selected: outcome.selected
  })

  if (outcome.limitExceeded) {
    emit('limit', {
      max: props.max,
      value: Array.isArray(outcome.nextValue) ? outcome.nextValue : selectedKeys.value,
      option: item.raw
    })
    return
  }

  if (outcome.changed && outcome.nextValue !== undefined) {
    emit('update:modelValue', outcome.nextValue)
    emit('change', {
      value: outcome.nextValue,
      option: item.raw,
      category: active.raw,
      selectedOptions: outcome.selectedOptions
    })
  }
}

function setActiveCategory(key: TreeSelectKey) {
  if (!isValidTreeSelectKey(key)) return
  const target = tree.value.categoryByKey.get(key)
  if (!target) return
  if (props.activeCategory === undefined) {
    internalActiveCategory.value = key
  }
  emit('update:activeCategory', key)
}

function getSelectedOptions(): TreeSelectOption[] {
  return resolveSelectedOptions(tree.value, selectedKeys.value)
}

defineExpose<TreeSelectExpose>({
  setActiveCategory,
  resetScroll,
  getSelectedOptions
})
</script>

<style lang="scss">
@use './index.scss';
</style>
