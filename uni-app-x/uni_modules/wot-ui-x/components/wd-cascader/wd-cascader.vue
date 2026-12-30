<template>
  <view :class="['wd-cascader', props.customClass]" :style="props.customStyle">
    <wd-action-sheet
      :model-value="pickerShow"
      :title="props.title || translate('title')"
      :close-on-click-modal="props.closeOnClickModal"
      :z-index="props.zIndex"
      :safe-area-inset-bottom="props.safeAreaInsetBottom"
      :root-portal="props.rootPortal"
      :custom-style="'background-color:' + tokens['cascader-bg'] + ';'"
      custom-class="wd-cascader__popup"
      @update:model-value="handleSheetValue"
      @close="emit('close')"
      @enter="updateLine"
      @after-enter="handleAfterEnter"
      @leave="updateLine"
      @after-leave="handleAfterLeave"
    >
      <template #close="{ close: closeSheet }">
        <view v-if="props.checkStrictly" class="wd-cascader__action" :style="actionStyle" @click="handleStrictConfirm">
          <text :class="confirmClass" :style="confirmStyle">{{ props.confirmText || translate('confirm') }}</text>
        </view>
        <wd-icon v-else name="close" :size="tokens['action-sheet-close-font-size']" :color="tokens['action-sheet-close-color']" @click="closeSheet" />
      </template>
      <view style="position: relative; width: 100%; display: flex; flex-direction: column">
        <wd-tabs
          ref="tabsRef"
          :model-value="activeTab"
          slidable="always"
          :animated="inited"
          :line-width="props.lineWidth"
          :line-height="props.lineHeight"
          :line-theme="props.lineTheme"
          @click="handleTabClick"
        >
          <wd-tab v-for="(tab, tabIndex) in tabs" :key="tabRenderKey(tabIndex)" :title="tabTitle(tab)" :name="tabIndex" :lazy="false">
            <view :class="panelClass" :style="panelStyle">
              <scroll-view
                :direction="loadingTabs.includes(tabIndex) ? 'none' : 'vertical'"
                :class="listClass(tabIndex)"
                :style="listStyle(tabIndex)"
                :key="listEpochs[tabIndex] || 0"
                @scroll="handleListScroll(tabIndex, $event)"
              >
                <!-- 虚拟列保持内容总高度恒定；普通列保留原有渲染结构。 -->
                <view
                  v-if="windows[tabIndex].virtual"
                  class="wd-cascader__virtual-content"
                  :style="'position:relative;flex-shrink:0;height:' + tab.options.length * props.virtualItemHeight + 'px;'"
                >
                  <view
                    v-for="(item, index) in visibleOptions[tabIndex]"
                    :key="windows[tabIndex].start + index"
                    :class="itemClass(tab, item)"
                    :style="
                      itemStyle(item, tabIndex) +
                      'position:absolute;left:0;width:100%;top:' +
                      (windows[tabIndex].start + index) * props.virtualItemHeight +
                      'px;'
                    "
                    @click="chooseItem(tabIndex, windows[tabIndex].start + index)"
                  >
                    <view class="wd-cascader__list-item-content">
                      <text :class="labelClass(tab, item)" :style="labelStyle(tab, item)">{{ item[props.textKey] }}</text>
                      <text v-if="item[props.tipKey]" :class="tipClass" :style="tipStyle">{{ item[props.tipKey] }}</text>
                    </view>
                    <wd-icon
                      v-if="isSelected(tab, item)"
                      name="check"
                      :size="tokens['cascader-list-checked-icon-size']"
                      :color="tokens['cascader-list-item-color-checked']"
                      :custom-style="'margin-left:' + tokens['cascader-list-checked-icon-spacing'] + ';'"
                    />
                  </view>
                </view>
                <template v-else>
                  <view
                    v-for="(item, index) in visibleOptions[tabIndex]"
                    :key="windows[tabIndex].start + index"
                    :class="itemClass(tab, item)"
                    :style="itemStyle(item, tabIndex)"
                    @click="chooseItem(tabIndex, windows[tabIndex].start + index)"
                  >
                    <view class="wd-cascader__list-item-content">
                      <text :class="labelClass(tab, item)" :style="labelStyle(tab, item)">{{ item[props.textKey] }}</text>
                      <text v-if="item[props.tipKey]" :class="tipClass" :style="tipStyle">{{ item[props.tipKey] }}</text>
                    </view>
                    <wd-icon
                      v-if="isSelected(tab, item)"
                      name="check"
                      :size="tokens['cascader-list-checked-icon-size']"
                      :color="tokens['cascader-list-item-color-checked']"
                      :custom-style="'margin-left:' + tokens['cascader-list-checked-icon-spacing'] + ';'"
                    />
                  </view>
                </template>
              </scroll-view>
            </view>
          </wd-tab>
        </wd-tabs>
        <!-- #ifdef MP-WEIXIN -->
        <view v-if="loadingTabs.includes(activeTab)" :class="loadingClass" :style="loadingStyle" @touchmove.stop.prevent="() => {}">
          <wd-loading :size="tokens['cascader-loading-icon-size']" />
        </view>
        <!-- #endif -->
        <!-- #ifndef MP-WEIXIN -->
        <view v-if="loadingTabs.includes(activeTab)" :class="loadingClass" :style="loadingStyle" @touchmove="handleLoadingTouchMove">
          <wd-loading :size="tokens['cascader-loading-icon-size']" />
        </view>
        <!-- #endif -->
      </view>
    </wd-action-sheet>
  </view>
</template>
<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import { usePageLifecycleRelay } from '../../composables/use-page-lifecycle-relay'
import WdActionSheet from '../wd-action-sheet/wd-action-sheet.vue'
import WdTabs from '../wd-tabs/wd-tabs.vue'
import WdTab from '../wd-tab/wd-tab.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import type { TabsExpose, TabsChange } from '../wd-tabs/types'
import { cascaderProps, type CascaderExpose, type CascaderConfirmPayload, type CascaderOption, type CascaderTab } from './types'
import { createCascaderSelection } from './selection'
import { readPixelHeight, resolveFixedWindow } from '../../common/fixed-window'
import { resolveListHeight } from './list-height'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCascaderTheme } from '../../styles/generated/theme-web-cascader.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { themeStyleClass, themeStyleFallback } from '../../styles/theme-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { cascaderTheme } from './theme.generated'
import { styleToString } from '../../common/props'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('cascader')

defineOptions({ name: 'wd-cascader', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(cascaderProps)
const emit = defineEmits<{
  close: []
  'update:modelValue': [value: CascaderConfirmPayload['value']]
  confirm: [payload: CascaderConfirmPayload]
  'update:visible': [value: boolean]
}>()
let disposed = false
const pickerShow = ref(false)
const inited = ref(false)
const tabsRef = ref<TabsExpose | null>(null)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCascaderTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCascaderTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(cascaderTheme, tokens)
const listHeight = computed(() => resolveListHeight(tokens.value['cascader-list-height']))
const selection = createCascaderSelection(props, (payload) => {
  setVisible(false)
  emit('update:modelValue', payload.value)
  emit('confirm', payload)
  updateLine()
})
const { tabs, activeTab, loadingTabs, canConfirm } = selection
const scrollPositions = shallowRef<number[]>([])
const listEpochs = shallowRef<number[]>([])
function tabRenderKey(index: number): string | number {
  let key: string | number = index
  // #ifdef MP-WEIXIN
  // 微信原生节点的 key 属性不重建列表，通过列组件的循环 key 同步重置滚动位置。
  key = `${index}-${listEpochs.value[index] || 0}`
  // #endif
  return key
}
const windows = computed(() =>
  tabs.value.map((tab, index) => {
    const range = resolveFixedWindow(
      tab.options.length,
      scrollPositions.value[index] || 0,
      readPixelHeight(listHeight.value),
      props.virtualItemHeight,
      props.virtual
    )
    // #ifdef MP-WEIXIN
    // 微信快速滚动会越过尚未挂载的窗口，优先完整呈现固定高度行。
    if (range.virtual) return { start: 0, end: tab.options.length, before: 0, after: 0, virtual: true }
    // #endif
    return range
  })
)
const visibleOptions = computed(() =>
  tabs.value.map((tab, index) =>
    windows.value[index].virtual ? tab.options.slice(windows.value[index].start, windows.value[index].end) : tab.options
  )
)
function handleLoadingTouchMove(event: { stopPropagation: () => void; preventDefault: () => void }) {
  event.stopPropagation()
  event.preventDefault()
}
function handleListScroll(index: number, event: { detail?: { scrollTop?: number } }) {
  // #ifndef MP-WEIXIN
  if (!windows.value[index]?.virtual) return
  const next = [...scrollPositions.value]
  next[index] = Math.max(0, Number(event.detail?.scrollTop) || 0)
  scrollPositions.value = next
  // #endif
}
watch(
  () => tabs.value.map((tab) => tab.options),
  (next, previous) => {
    if (!props.virtual) return
    scrollPositions.value = next.map((options, index) => (options === previous?.[index] ? scrollPositions.value[index] || 0 : 0))
    listEpochs.value = next.map((options, index) => (listEpochs.value[index] || 0) + (options === previous?.[index] ? 0 : 1))
  }
)
watch(
  // 保留有效主题更新时重置滚动位置与列键的行为。
  () => [props.virtual, props.virtualItemHeight, tokens.value],
  () => {
    scrollPositions.value = tabs.value.map(() => 0)
    listEpochs.value = tabs.value.map((_, index) => (listEpochs.value[index] || 0) + 1)
  }
)
function setVisible(value: boolean) {
  if (pickerShow.value === value) return
  pickerShow.value = value
  emit('update:visible', value)
}
function open() {
  if (disposed || pickerShow.value) return
  setVisible(true)
  selection.reset(false, true)
}
function close() {
  if (disposed || !pickerShow.value) return
  handleSheetValue(false)
  emit('close')
}
function handleSheetValue(value: boolean) {
  if (value) open()
  else {
    setVisible(false)
    selection.reset(false, false)
  }
}
function handleStrictConfirm() {
  if (pickerShow.value && props.checkStrictly) selection.finish()
}
function chooseItem(tabIndex: number, index: number) {
  if (pickerShow.value) selection.choose(tabIndex, index)
}
function handleTabClick({ name }: TabsChange) {
  if (typeof name === 'number') selection.setActive(name)
}
function updateLine() {
  void tabsRef.value?.updateLineStyle()
}
function handleAfterEnter() {
  if (pickerShow.value) inited.value = true
  updateLine()
}
function handleAfterLeave() {
  // 快速重开时旧动画回调不能清空新请求。
  if (!pickerShow.value) selection.reset(false, false)
}
watch(
  () => [props.options, props.valueKey, props.childrenKey, props.isLeafKey, props.lazyLoad],
  () => selection.reset(true, pickerShow.value),
  { deep: true, immediate: true }
)
watch(
  () => props.modelValue,
  () => selection.reset(false, pickerShow.value),
  { deep: true }
)
watch(
  () => [props.beforeConfirm, props.checkStrictly, props.rootPortal],
  () => selection.reset(false, pickerShow.value)
)
watch(
  () => props.visible,
  (visible) => (visible ? open() : handleSheetValue(false)),
  { immediate: true }
)
usePageLifecycleRelay(
  () => {
    selection.resume()
    if (pickerShow.value) selection.reset(false, true)
  },
  () => selection.suspend()
)
onBeforeUnmount(() => {
  disposed = true
  tabsRef.value = null
  // 读取清空后的公开值，提交 Vapor ref 的延迟更新并释放旧引用。
  void tabsRef.value
  selection.dispose()
  scrollPositions.value = []
  listEpochs.value = []
  void scrollPositions.value
  void listEpochs.value
  void windows.value
  void visibleOptions.value
})
function tabTitle(tab: CascaderTab) {
  return tab.selectedOption ? String(tab.selectedOption[props.textKey] ?? '') : translate('select')
}
function isSelected(tab: CascaderTab, item: CascaderOption) {
  return tab.selectedOption != null && tab.selectedOption[props.valueKey] === item[props.valueKey]
}
function itemClass(tab: CascaderTab, item: CascaderOption) {
  return [
    'wd-cascader__list-item',
    isSelected(tab, item) ? 'wd-cascader__list-item--selected' : '',
    item.disabled ? 'wd-cascader__list-item--disabled' : '',
    theme.class('list-item-padding').value,
    item.disabled ? theme.class('list-item-opacity-disabled').value : ''
  ]
}

const panelClass = computed(() => ['wd-cascader__panel', theme.class('list-height-panel').value, theme.class('bg').value])

/** 背景令牌的 CSS 落点启用后不再内联；未启用时沿用旧的 componentBackground 取值。 */
const panelStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(tokens.value, 'cascader-bg')
  const background = roleBackground['background-color']
    ? legacyBackground.startsWith('var(')
      ? { 'background-color': legacyBackground }
      : roleBackground
    : {}
  return styleToString({
    ...theme.style('list-height-panel', { fallback: listHeight.value }).value,
    ...background
  })
})

function listClass(index: number) {
  return [
    'wd-cascader__list',
    theme.class('list-height-list').value,
    loadingTabs.value.includes(index)
      ? themeStyleClass(tokens.value, 'cascader-loading-opacity', 'cascader.list', 'opacity', '.wd-cascader__list--opacity')
      : ''
  ]
}

function listStyle(index: number) {
  return styleToString({
    ...theme.style('list-height-list', { fallback: listHeight.value }).value,
    ...(loadingTabs.value.includes(index)
      ? themeStyleFallback(
          tokens.value,
          'cascader-loading-opacity',
          'cascader.list',
          'opacity',
          '.wd-cascader__list--opacity',
          tokens.value['cascader-loading-opacity']
        )
      : { opacity: '1' })
  })
}

function itemStyle(item: CascaderOption, index: number) {
  return (
    styleToString({
      ...theme.style('list-item-padding').value,
      ...(item.disabled ? theme.style('list-item-opacity-disabled').value : { opacity: '1' })
    }) + (windows.value[index]?.virtual ? `height:${props.virtualItemHeight}px;box-sizing:border-box;overflow:hidden;flex-shrink:0;` : '')
  )
}

function labelClass(tab: CascaderTab, item: CascaderOption) {
  const selected = isSelected(tab, item)
  return [
    'wd-cascader__list-item-label',
    selected ? theme.class('list-item-color-checked').value : theme.class('list-item-color').value,
    theme.class('list-item-font-size').value,
    theme.class('list-item-line-height').value,
    selected ? theme.class('list-item-font-weight-checked').value : ''
  ]
}

function labelStyle(tab: CascaderTab, item: CascaderOption) {
  const selected = isSelected(tab, item)
  return styleToString({
    ...(selected ? theme.style('list-item-color-checked').value : theme.style('list-item-color').value),
    ...theme.style('list-item-font-size').value,
    ...theme.style('list-item-line-height').value,
    ...(selected ? theme.style('list-item-font-weight-checked').value : { 'font-weight': tokens.value['font-weight-regular'] })
  })
}

const tipClass = computed(() => [
  'wd-cascader__list-item-tip',
  theme.class('list-tip-color').value,
  theme.class('list-tip-font-size').value,
  theme.class('list-tip-line-height').value,
  theme.class('list-tip-margin-top').value
])

const tipStyle = computed(() =>
  styleToString({
    ...theme.style('list-tip-color').value,
    ...theme.style('list-tip-font-size').value,
    ...theme.style('list-tip-line-height').value,
    ...theme.style('list-tip-margin-top').value
  })
)

const loadingClass = computed(() => [
  'wd-cascader__loading',
  themeStyleClass(tokens.value, 'cascader-list-height', 'cascader.loading', 'height', '.wd-cascader__loading--height')
])

const loadingStyle = computed(
  () =>
    'top:auto;' +
    styleToString(
      themeStyleFallback(tokens.value, 'cascader-list-height', 'cascader.loading', 'height', '.wd-cascader__loading--height', listHeight.value)
    )
)

// close 插槽已包含右边距，仅补齐两套令牌的差值，避免负 margin 压缩文字宽度。
const actionStyle = computed(() => {
  const own = /^(-?[\d.]+)([a-z%]+)$/i.exec(tokens.value['cascader-action-right'])
  const sheet = /^(-?[\d.]+)([a-z%]+)$/i.exec(tokens.value['action-sheet-close-right'])
  const offset =
    own && sheet && own[2] === sheet[2]
      ? `${Number(own[1]) - Number(sheet[1])}${own[2]}`
      : `calc(${tokens.value['cascader-action-right']} - ${tokens.value['action-sheet-close-right']})`
  return `right:${offset};`
})

const confirmClass = computed(() => [
  'wd-cascader__action-confirm',
  theme.class('confirm-color').value,
  theme.class('confirm-font-size').value,
  theme.class('confirm-line-height').value,
  theme.class('confirm-font-weight').value,
  canConfirm.value
    ? ''
    : themeStyleClass(
        tokens.value,
        'cascader-confirm-opacity-disabled',
        'cascader.confirm-text-disabled',
        'opacity',
        '.wd-cascader__action-confirm--opacity-disabled'
      )
])

const confirmStyle = computed(() =>
  styleToString({
    ...theme.style('confirm-color').value,
    ...(canConfirm.value
      ? { opacity: '1' }
      : themeStyleFallback(
          tokens.value,
          'cascader-confirm-opacity-disabled',
          'cascader.confirm-text-disabled',
          'opacity',
          '.wd-cascader__action-confirm--opacity-disabled',
          tokens.value['cascader-confirm-opacity-disabled']
        )),
    ...theme.style('confirm-font-size').value,
    ...theme.style('confirm-line-height').value,
    ...theme.style('confirm-font-weight').value
  })
)
defineExpose<CascaderExpose>({ open, close })
</script>
<style lang="scss">
@use './index.scss';
</style>
