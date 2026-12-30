<template>
  <wd-popup
    :model-value="props.modelValue"
    position="bottom"
    :duration="props.duration"
    :z-index="props.zIndex"
    :lazy-render="props.lazyRender"
    :root-portal="props.rootPortal"
    :close-on-click-modal="props.closeOnClickModal"
    round
    custom-class="wd-action-sheet__popup"
    custom-style="background-color:transparent;"
    @click-modal="emit('click-modal')"
    @close="handlePopupClose"
    @enter="emit('enter')"
    @after-enter="emit('after-enter')"
    @leave="emit('leave')"
    @after-leave="emit('after-leave')"
  >
    <view :class="['wd-action-sheet', rootClass]" :style="rootStyle">
      <view v-if="props.title" :class="['wd-action-sheet__title', titleClass]" :style="titleStyle">
        <text :class="['wd-action-sheet__title-text', titleTextClass]" :style="titleTextStyle">{{ props.title }}</text>
        <view :class="['wd-action-sheet__close', closeClass]" :style="closeStyle">
          <slot name="close" :close="handleClose">
            <wd-icon
              name="close"
              :size="themeTokens['action-sheet-close-font-size']"
              :color="themeTokens['action-sheet-close-color']"
              @click="handleClose"
            />
          </slot>
        </view>
      </view>

      <slot>
        <scroll-view v-if="actionItems.length" direction="vertical" class="wd-action-sheet__actions" :style="actionsStyle">
          <view
            v-for="(action, index) in actionItems"
            :key="index"
            :class="['wd-action-sheet__action', actionClass(action, index)]"
            :style="actionStyle(action, index)"
            @click="handleActionClick(index)"
            @touchstart="press('action-' + index)"
            @touchend="release"
            @touchcancel="release"
          >
            <view v-if="action.loading" class="wd-action-sheet__action-loading">
              <wd-loading :size="themeTokens['action-sheet-loading-size']" />
            </view>
            <template v-else>
              <text :class="['wd-action-sheet__name', actionNameClass(action)]" :style="actionNameStyle(action)">{{ action.name }}</text>
              <text v-if="action.description" :class="['wd-action-sheet__description', descriptionClass]" :style="descriptionStyle">
                {{ action.description }}
              </text>
            </template>
          </view>
        </scroll-view>

        <view v-if="panelRows.length" :class="['wd-action-sheet__panels-wrap', panelsWrapClass]" :style="panelsWrapStyle">
          <scroll-view
            v-for="(row, rowIndex) in panelRows"
            :key="rowIndex"
            direction="horizontal"
            :class="['wd-action-sheet__panels', panelsClass]"
            :style="panelsStyle"
          >
            <view class="wd-action-sheet__panels-content" :style="panelRowStyle(row.length)">
              <view
                v-for="(panel, colIndex) in row"
                :key="colIndex"
                :class="['wd-action-sheet__panel', panelClass]"
                :style="panelStyle"
                @click="handlePanelClick(rowIndex, colIndex)"
              >
                <wd-icon
                  class="wd-action-sheet__panel-img"
                  :name="panel.icon"
                  :size="themeTokens['action-sheet-panel-img-size']"
                  :custom-style="panelIconStyle"
                />
                <text :class="['wd-action-sheet__panel-title', panelTitleClass]" :style="panelTitleStyle">{{ panel.title }}</text>
              </view>
            </view>
          </scroll-view>
        </view>
      </slot>

      <view v-if="props.cancelText" :class="['wd-action-sheet__gap', gapClass]" :style="gapStyle" />
      <view
        v-if="props.cancelText"
        :class="['wd-action-sheet__cancel', cancelClass]"
        :style="cancelStyle"
        @click="handleCancel"
        @touchstart="press('cancel')"
        @touchend="release"
        @touchcancel="release"
      >
        <text :class="['wd-action-sheet__cancel-text', cancelTextClass]" :style="cancelTextStyle">{{ props.cancelText }}</text>
      </view>
    </view>
  </wd-popup>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WdPopup from '../wd-popup/wd-popup.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import { actionSheetProps, type Action, type ActionSheetPanelMode, type ActionSheetSelectPayload, type PanelRow, type Panels } from './types'
import { readActionSheetViewport, resolveActionSheetActionsMaxHeight, subscribeActionSheetResize, type ActionSheetViewport } from './safe-area'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebActionSheetTheme } from '../../styles/generated/theme-web-action-sheet.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { actionSheetTheme } from './theme.generated'

defineOptions({ name: 'wd-action-sheet', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(actionSheetProps)
const emit = defineEmits<{
  select: [payload: ActionSheetSelectPayload]
  'click-modal': []
  cancel: []
  close: []
  enter: []
  'after-enter': []
  leave: []
  'after-leave': []
  'update:modelValue': [value: boolean]
}>()

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebActionSheetTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebActionSheetTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(actionSheetTheme, themeTokens)

/** 旧版以首项是否为数组判定一维/二维；混合形状不新增 API，按合法形状防崩溃。 */
const actionItems = computed<Action[]>(() => (Array.isArray(props.actions) ? props.actions : []))
const panelMode = computed<ActionSheetPanelMode>(() =>
  Array.isArray(props.panels) && props.panels.length > 0 && Array.isArray(props.panels[0]) ? 'grid' : 'row'
)
const panelRows = computed<PanelRow[]>(() => {
  const panels = Array.isArray(props.panels) ? (props.panels as Panels) : []
  if (!panels.length) return []
  if (panelMode.value === 'row') {
    const row: PanelRow = []
    for (const item of panels) {
      if (item && !Array.isArray(item) && typeof item === 'object') row.push(item)
    }
    return [row]
  }
  const rows: PanelRow[] = []
  for (const row of panels) {
    if (!Array.isArray(row)) continue
    const cleaned: PanelRow = []
    for (const item of row) {
      if (item && !Array.isArray(item) && typeof item === 'object') cleaned.push(item)
    }
    rows.push(cleaned)
  }
  return rows
})

/** 当前窗口信息；底部安全区与半屏滚动高度共用一次读取结果。 */
const viewport = ref<ActionSheetViewport | null>(readActionSheetViewport())
const bottomInset = computed(() => (props.safeAreaInsetBottom && viewport.value ? viewport.value.bottomInset : 0))
let stopResize: (() => void) | undefined

function syncViewport() {
  viewport.value = readActionSheetViewport()
}

onMounted(() => {
  syncViewport()
  stopResize = subscribeActionSheetResize(syncViewport)
})

onBeforeUnmount(() => {
  stopResize?.()
  stopResize = undefined
})

watch(
  () => props.modelValue,
  (value) => {
    if (value) syncViewport()
  }
)

/** 原生无 :active 伪类，按住时用真实触摸事件切换背景。 */
const pressed = ref('')
function press(key: string) {
  pressed.value = key
}
function release() {
  pressed.value = ''
}

const rootStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(themeTokens.value, 'action-sheet-bg')
  const background = roleBackground['background-color']
    ? legacyBackground.startsWith('var(')
      ? { 'background-color': legacyBackground }
      : roleBackground
    : {}
  return (
    styleToString({
      display: 'flex',
      'flex-direction': 'column',
      width: '100%',
      'box-sizing': 'border-box',
      overflow: 'hidden',
      ...background,
      'border-radius': `${themeTokens.value['action-sheet-radius']} ${themeTokens.value['action-sheet-radius']} 0 0`,
      'padding-bottom': `${bottomInset.value}px`
    }) + props.customStyle
  )
})

const rootClass = computed(() => ['wd-action-sheet', theme.class('bg').value, props.customClass])

const titleClass = computed(() => [
  'wd-action-sheet__title',
  theme.class('title-bg').value,
  theme.class('title-height').value,
  props.customTitleClass
])

const titleStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    position: 'relative',
    width: '100%',
    'box-sizing': 'border-box',
    ...theme.style('title-height').value,
    ...theme.style('title-bg').value
  })
)

const titleTextClass = computed(() => [
  'wd-action-sheet__title-text',
  theme.class('title-color').value,
  theme.class('title-font-size').value,
  theme.class('title-line-height').value,
  theme.class('title-font-weight').value
])

const titleTextStyle = computed(() =>
  styleToString({
    width: '100%',
    'text-align': 'center',
    ...theme.style('title-color').value,
    ...theme.style('title-font-size').value,
    ...theme.style('title-line-height').value,
    ...theme.style('title-font-weight').value
  })
)

const closeClass = computed(() => ['wd-action-sheet__close', theme.class('close-right').value])

const closeStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    position: 'absolute',
    top: '0px',
    bottom: '0px',
    ...theme.style('close-right').value
  })
)

const actionsStyle = computed(
  () => `width:100%;max-height:${resolveActionSheetActionsMaxHeight(viewport.value ? viewport.value.windowHeight : 0)}px;`
)

const panelsWrapClass = computed(() => ['wd-action-sheet__panels-wrap', theme.class('panels-wrap-padding').value, theme.class('panel-bg').value])

const panelsWrapStyle = computed(() =>
  styleToString({
    width: '100%',
    'box-sizing': 'border-box',
    ...theme.style('panels-wrap-padding').value,
    ...theme.style('panel-bg').value
  })
)

const panelsClass = computed(() => ['wd-action-sheet__panels', theme.class('panels-padding').value])

const panelsStyle = computed(() =>
  styleToString({
    width: '100%',
    'box-sizing': 'border-box',
    ...theme.style('panels-padding').value
  })
)

/** scroll-view 的内容必须具有真实横向宽度，不能被默认 overflow:hidden 裁成视口宽。 */
function panelRowStyle(count: number) {
  const size = /^([0-9]+(?:\.[0-9]+)?)(px|rpx)?$/.exec(themeTokens.value['action-sheet-panel-width'].trim())
  const width = size ? `${Number(size[1]) * count}${size[2] || 'px'}` : `${88 * count}px`
  return `width:${width};flex-shrink:0;`
}

const panelClass = computed(() => ['wd-action-sheet__panel', theme.class('panel-padding').value])

const panelStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'column',
    'align-items': 'center',
    width: themeTokens.value['action-sheet-panel-width'],
    'flex-shrink': '0',
    'box-sizing': 'border-box',
    ...theme.style('panel-padding').value
  })
)

const panelIconStyle = computed(
  () =>
    `margin:${themeTokens.value['action-sheet-panel-img-spacing']};overflow:hidden;border-radius:${themeTokens.value['action-sheet-panel-img-radius']};`
)

const panelTitleClass = computed(() => [
  'wd-action-sheet__panel-title',
  theme.class('panel-title-color').value,
  theme.class('panel-title-font-size').value,
  theme.class('panel-title-line-height').value
])

const panelTitleStyle = computed(() =>
  styleToString({
    width: '100%',
    'text-align': 'center',
    overflow: 'hidden',
    'white-space': 'nowrap',
    'text-overflow': 'ellipsis',
    ...theme.style('panel-title-color').value,
    ...theme.style('panel-title-font-size').value,
    ...theme.style('panel-title-line-height').value
  })
)

const gapClass = computed(() => ['wd-action-sheet__gap', theme.class('gap-height').value, theme.class('gap-bg').value])

const gapStyle = computed(() =>
  styleToString({
    width: '100%',
    ...theme.style('gap-height').value,
    ...theme.style('gap-bg').value
  })
)

const cancelClass = computed(() => [
  'wd-action-sheet__cancel',
  theme.class('cancel-padding').value,
  pressed.value === 'cancel' ? theme.class('cancel-active-bg').value : theme.class('cancel-bg').value
])

const cancelStyle = computed(() =>
  styleToString({
    display: 'flex',
    'flex-direction': 'row',
    'align-items': 'center',
    'justify-content': 'center',
    'box-sizing': 'border-box',
    ...theme.style('cancel-padding').value,
    ...(pressed.value === 'cancel' ? theme.style('cancel-active-bg').value : theme.style('cancel-bg').value)
  })
)

const cancelTextClass = computed(() => [
  'wd-action-sheet__cancel-text',
  theme.class('cancel-color').value,
  theme.class('cancel-font-size').value,
  theme.class('cancel-line-height').value
])

const cancelTextStyle = computed(() =>
  styleToString({
    'text-align': 'center',
    ...theme.style('cancel-color').value,
    ...theme.style('cancel-font-size').value,
    ...theme.style('cancel-line-height').value
  })
)

function actionActive(action: Action, index: number) {
  return !action.disabled && !action.loading && pressed.value === `action-${index}`
}

function actionClass(action: Action, index: number) {
  const classes = ['wd-action-sheet__action']
  if (!props.title) classes.push('is-border')
  if (action.disabled) classes.push('wd-action-sheet__action--disabled')
  if (action.loading) classes.push('wd-action-sheet__action--loading')
  classes.push(theme.class('action-padding').value)
  // 未按下且非 loading 的操作项背景不在台账消费内，保持既有具体值。
  classes.push(action.loading ? theme.class('action-bg').value : actionActive(action, index) ? theme.class('action-active-bg').value : '')
  return classes.join(' ')
}

function actionStyle(action: Action, index: number) {
  const background = action.loading
    ? theme.style('action-bg').value
    : actionActive(action, index)
    ? theme.style('action-active-bg').value
    : { 'background-color': themeTokens.value['action-sheet-action-bg'] }
  const style: Record<string, string> = {
    display: 'flex',
    'flex-direction': 'column',
    'align-items': 'center',
    'justify-content': 'center',
    position: 'relative',
    'box-sizing': 'border-box',
    ...theme.style('action-padding').value,
    ...background
  }
  // 旧版 pixelBorder 依赖伪元素；原生改为真实底边，仅无标题时出现。
  if (!props.title) style['border-bottom'] = `${themeTokens.value['stroke-main']} solid ${themeTokens.value['border-main']}`
  return styleToString(style)
}

function actionNameClass(action: Action) {
  const classes = ['wd-action-sheet__name']
  // 显式 action.color 与旧版一致，直接内联，不参与令牌落点。
  if (!action.color) classes.push(action.disabled ? theme.class('disabled-color').value : theme.class('action-color').value)
  classes.push(theme.class('action-font-size').value)
  classes.push(theme.class('action-line-height').value)
  return classes.join(' ')
}

/** 旧版 disabled 用 class 着色、action.color 用内联 style；显式 color 优先于 disabled。 */
function actionNameStyle(action: Action) {
  const color = action.color ? { color: action.color } : action.disabled ? theme.style('disabled-color').value : theme.style('action-color').value
  return styleToString({
    'text-align': 'center',
    ...color,
    ...theme.style('action-font-size').value,
    ...theme.style('action-line-height').value
  })
}

const descriptionClass = computed(() => [
  'wd-action-sheet__description',
  theme.class('description-color').value,
  theme.class('description-font-size').value,
  theme.class('description-line-height').value,
  theme.class('description-margin-top').value
])

const descriptionStyle = computed(() =>
  styleToString({
    'text-align': 'center',
    ...theme.style('description-margin-top').value,
    ...theme.style('description-color').value,
    ...theme.style('description-font-size').value,
    ...theme.style('description-line-height').value
  })
)

function handleActionClick(index: number) {
  const action = actionItems.value[index]
  if (!action) return
  // 禁用与加载项不产生选择，也不请求关闭。
  if (action.disabled || action.loading) return
  emit('select', { item: action, index })
  if (props.closeOnClickAction) emit('update:modelValue', false)
}

function handlePanelClick(rowIndex: number, colIndex: number) {
  const row = panelRows.value[rowIndex]
  const panel = row && row[colIndex]
  if (!panel) return
  if (panelMode.value === 'row') emit('select', { item: panel, index: colIndex })
  else emit('select', { item: panel, rowIndex, colIndex })
  if (props.closeOnClickAction) emit('update:modelValue', false)
}

function handleCancel() {
  emit('cancel')
  emit('update:modelValue', false)
}

/** 标题关闭：先请求更新，再派发 close；不重复走遮罩关闭路径。 */
function handleClose() {
  emit('update:modelValue', false)
  emit('close')
}

/** 遮罩关闭：Popup 已先派发 click-modal；这里补一次受控更新与 close。 */
function handlePopupClose() {
  if (!props.modelValue) return
  emit('update:modelValue', false)
  emit('close')
}
</script>

<style lang="scss">
@use './index.scss';
</style>
