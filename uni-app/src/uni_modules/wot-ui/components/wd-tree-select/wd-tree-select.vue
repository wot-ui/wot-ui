<template>
  <view :class="['wd-tree-select', { 'is-disabled': disabled }, customClass]" :style="rootStyle">
    <view v-if="isRootEmpty" class="wd-tree-select__empty">
      <slot name="empty" :type="'root'" :category="null">
        <text class="wd-tree-select__empty-text">{{ resolvedEmptyText }}</text>
      </slot>
    </view>
    <template v-else>
      <scroll-view scroll-y class="wd-tree-select__nav" :style="navStyle">
        <view class="wd-tree-select__nav-list">
          <view
            v-for="cat in categoryViewList"
            :key="cat.renderKey"
            :class="['wd-tree-select__nav-item', { 'is-active': cat.active, 'is-disabled': cat.disabled }]"
            @click="handleCategoryClick(cat)"
          >
            <view v-if="cat.active" class="wd-tree-select__nav-indicator" />
            <slot
              name="category"
              :category="cat.raw"
              :index="cat.index"
              :active="cat.active"
              :disabled="cat.disabled"
              :selected-count="cat.selectedCount"
            >
              <view class="wd-tree-select__nav-main">
                <text class="wd-tree-select__nav-label">{{ cat.label }}</text>
                <view v-if="cat.dot" class="wd-tree-select__nav-dot" />
                <text v-else-if="cat.badgeText !== ''" class="wd-tree-select__nav-badge">{{ cat.badgeText }}</text>
              </view>
            </slot>
          </view>
        </view>
      </scroll-view>

      <scroll-view scroll-y class="wd-tree-select__content" :scroll-top="contentScrollTop" @scroll="handleContentScroll">
        <view v-if="isOptionsEmpty" class="wd-tree-select__empty">
          <slot name="empty" :type="'options'" :category="activeCategoryNode ? activeCategoryNode.raw : null">
            <text class="wd-tree-select__empty-text">{{ resolvedEmptyText }}</text>
          </slot>
        </view>
        <view v-else class="wd-tree-select__list">
          <view
            v-for="item in optionViewList"
            :key="item.renderKey"
            :class="['wd-tree-select__item', { 'is-selected': item.selected, 'is-disabled': item.disabled }]"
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
              <text class="wd-tree-select__item-label">{{ item.label }}</text>
              <view v-if="item.selected && selectedIcon" class="wd-tree-select__item-icon">
                <wd-icon :name="selectedIcon" custom-class="wd-tree-select__check-icon" />
              </view>
            </slot>
          </view>
        </view>
      </scroll-view>
    </template>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-tree-select',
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
import { computed, nextTick, ref, watch } from 'vue'
import wdIcon from '../wd-icon/wd-icon.vue'
import { addUnit } from '../../common/util'
import { useTranslate } from '../../composables/useTranslate'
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

const rootStyle = computed(() => {
  const heightStyle = `height: ${addUnit(props.height)};`
  return props.customStyle ? `${heightStyle} ${props.customStyle}` : heightStyle
})

const navStyle = computed(() => `width: ${addUnit(props.navWidth)};`)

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
