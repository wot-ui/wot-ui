<template>
  <wd-popup
    :model-value="show"
    transition="zoom-in"
    :duration="200"
    :close-on-click-modal="false"
    :lazy-render="state.lazyRender"
    :z-index="state.zIndex"
    :root-portal="props.rootPortal"
    custom-class="wd-dialog"
    :custom-style="popupStyle"
    @click-modal="handleModal"
  >
    <view :class="containerClass" :style="containerStyle">
      <view v-if="state.showClose" class="wd-dialog__close" :class="closeClass" :style="closeStyle" @click="handleClose">
        <wd-icon name="close" :size="themeTokens['dialog-close-icon-size']" :color="themeTokens['dialog-close-icon-color']" />
      </view>
      <slot name="header" />
      <view :class="bodyClass" :style="bodyStyle">
        <slot name="image">
          <image v-if="state.headerImage" mode="widthFix" class="wd-dialog__img" :class="imageClass" :src="state.headerImage" :style="imageStyle" />
        </slot>
        <slot name="title" :icon="state.icon" :title="state.title" :iconProps="state.iconProps">
          <view v-if="iconInfo || state.title" class="wd-dialog__title" :class="titleClass" :style="titleStyle">
            <WotStyleResolver
              v-if="iconInfo && iconMarginCssEnabled"
              :key="iconMarginRevision"
              class="wd-dialog__icon-margin-probe"
              :revision="iconMarginRevision"
              :properties="['margin-bottom']"
              @resolved="onIconMarginResolved"
            />
            <wd-icon
              v-if="iconInfo"
              :class="['wd-dialog__icon', iconInfo.builtin ? `is-${iconInfo.builtin}` : '']"
              :style="iconStyle"
              :name="iconInfo.name"
              :color="iconColor"
              :size="iconInfo.size === undefined ? themeTokens['dialog-icon-size'] : iconInfo.size"
            />
            <text v-if="state.title" class="wd-dialog__title-text" :class="titleTextClass" :style="titleTextStyle">{{ state.title }}</text>
          </view>
        </slot>
        <view v-if="showContent" class="wd-dialog__content" :class="contentClass" :style="contentStyle">
          <slot :msg="state.msg" :type="state.type" :inputValue="inputValue" :showErr="showErr" :inputError="state.inputError">
            <view v-if="state.type === 'prompt'" class="wd-dialog__prompt">
              <wd-textarea
                v-if="state.textareaProps"
                v-bind="textareaBindings"
                :model-value="inputValue"
                @update:model-value="handleInput"
                @keyboardheightchange="handleKeyboardHeight"
              />
              <wd-input
                v-else
                v-bind="inputBindings"
                :model-value="inputValue"
                @update:model-value="handleInput"
                @keyboardheightchange="handleKeyboardHeight"
              />
              <view v-if="showErr" class="wd-dialog__input-error">
                <text class="wd-dialog__input-error-text" :class="inputErrorTextClass" :style="inputErrorStyle">{{ inputErrorText }}</text>
              </view>
            </view>
            <scroll-view v-else direction="vertical" class="wd-dialog__scroll" :class="scrollClass" :style="scrollStyle">
              <text class="wd-dialog__content-text" :class="contentTextClass" :style="contentTextStyle">{{ state.msg }}</text>
            </scroll-view>
          </slot>
        </view>
      </view>
      <slot name="actions" :confirm="handleConfirm" :cancel="handleCancel" :close="handleClose">
        <view class="wd-dialog__actions" :class="actionsClass" :style="actionsStyle">
          <template v-if="customActions.length">
            <dialog-action-button
              v-for="(action, index) in customActions"
              :key="index"
              :config="action"
              :text="action.text || ''"
              :button-style="buttonStyle(index, customActions.length, false)"
              :theme-text="state.theme === 'text'"
              @click="handleAction(index)"
              @open-type="handleActionOpenType(index, $event)"
            />
          </template>
          <template v-else>
            <dialog-action-button
              v-for="(button, index) in defaultButtons"
              :key="button.kind"
              :config="button.config"
              :text="button.text"
              :defaults="button.defaults"
              :button-style="buttonStyle(index, defaultButtons.length, button.kind === 'confirm')"
              :role-class="button.roleClass"
              :theme-text="state.theme === 'text'"
              @click="handleDefaultClick(button.kind)"
              @open-type="handleDefaultOpenType(button.kind, $event)"
            />
          </template>
        </view>
      </slot>
    </view>
  </wd-popup>
</template>

<script setup lang="ts">
import { computed, reactive, ref, useSlots, watch } from 'vue'
import WdPopup from '../wd-popup/wd-popup.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdInput from '../wd-input/wd-input.vue'
import WdTextarea from '../wd-textarea/wd-textarea.vue'
import DialogActionButton from './dialog-action-button.vue'
import { dialogProps, type DialogAction, type DialogOptionsWithCallBack } from './types'
import { useDialogChannel } from './dialog-channel'
import { DIALOG_DEFAULT_OPTIONS, cloneDialogValue, getButtonText, getOpenTypeHandler, isButtonShown, resolveDialogIcon } from './dialog-options'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebDialogTheme } from '../../styles/generated/theme-web-dialog.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { dialogTheme } from './theme.generated'
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'
import { styleToString } from '../../common/props'
import { isThemeStyleEnabled } from '../../styles/theme-style'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import WotStyleResolver from '../../styles/style-resolver.vue'
import type { ButtonProps } from '../wd-button/types'
import type { DialogButtonOpenTypeEvents, DialogTheme } from './types'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('dialog')

defineOptions({ name: 'wd-dialog', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(dialogProps)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebDialogTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebDialogTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(dialogTheme, themeTokens)
const channel = useDialogChannel(props.selector)
const inputValue = channel.input
const showErr = channel.showErr
const keyboardHeight = ref(0)
const { active } = usePageScrollLock(() => false)
watch(active, (value) => {
  if (!value) keyboardHeight.value = 0
})
const popupStyle = computed(() => `background-color:transparent;margin-bottom:${keyboardHeight.value}px;`)

const state = reactive<DialogOptionsWithCallBack>({
  ...cloneDialogValue(DIALOG_DEFAULT_OPTIONS),
  headerImage: '',
  showClose: false
})

/** 弹层显隐由通道是否有未完成请求决定；内容在关闭动画期间保留。 */
const show = computed(() => channel.current.value !== null)

watch(
  () => channel.current.value,
  (request) => {
    if (!request || request.options.type !== 'prompt') keyboardHeight.value = 0
    if (!request) return
    applyOptions(request.options)
  },
  { immediate: true }
)

function applyOptions(options: DialogOptionsWithCallBack) {
  const next = cloneDialogValue(options)
  state.title = next.title === undefined || next.title === null ? '' : next.title
  state.closeOnClickModal = next.closeOnClickModal
  state.msg = next.msg
  state.type = next.type
  state.inputProps = next.inputProps
  state.textareaProps = next.textareaProps
  state.inputError = next.inputError
  state.zIndex = next.zIndex
  state.lazyRender = next.lazyRender
  state.confirmButtonProps = next.confirmButtonProps
  state.cancelButtonProps = next.cancelButtonProps
  state.headerImage = next.headerImage
  state.icon = next.icon
  state.iconProps = next.iconProps
  state.showClose = !!next.showClose
  state.actionLayout = next.actionLayout || 'horizontal'
  state.theme = (next.theme || 'button') as DialogTheme
  state.actions = next.actions
}

const iconInfo = computed(() => resolveDialogIcon(state))
/** 内置图标颜色；自定义图标仍回退 primary。 */
function resolveDialogIconColor(builtin: string): string {
  if (builtin === 'success') return themeTokens.value['dialog-success-color']
  if (builtin === 'warning') return themeTokens.value['dialog-warning-color']
  if (builtin === 'danger') return themeTokens.value['dialog-error-color']
  return themeTokens.value['dialog-primary-color']
}
const iconColor = computed(() => iconInfo.value?.color || resolveDialogIconColor(iconInfo.value?.builtin || ''))
const hasTitle = computed(() => !!iconInfo.value || !!state.title)
const customActions = computed<DialogAction[]>(() => (state.actions || []) as DialogAction[])
const cancelVisible = computed(() => isButtonShown(state.cancelButtonProps))
const confirmVisible = computed(() => isButtonShown(state.confirmButtonProps))
const inputErrorText = computed(() => state.inputError || translate('inputNoValidate'))

interface DefaultButton {
  kind: 'confirm' | 'cancel'
  config: DialogOptionsWithCallBack['confirmButtonProps']
  text: string
  defaults: Partial<ButtonProps>
  roleClass: string
}

const defaultButtons = computed<DefaultButton[]>(() => {
  const buttons: DefaultButton[] = []
  if (cancelVisible.value) {
    buttons.push({
      kind: 'cancel',
      config: state.cancelButtonProps,
      text: getButtonText(state.cancelButtonProps, translate('cancel')),
      defaults: { block: true, type: 'info', variant: 'plain' },
      roleClass: 'wd-dialog__actions-btn--cancel'
    })
  }
  if (confirmVisible.value) {
    buttons.push({
      kind: 'confirm',
      config: state.confirmButtonProps,
      text: getButtonText(state.confirmButtonProps, translate('confirm')),
      defaults: { block: true },
      roleClass: 'wd-dialog__actions-btn--confirm'
    })
  }
  return buttons
})

const showContent = computed(() => state.type === 'prompt' || !!state.msg || !!slots.default)
const actionsFlex = computed(() => state.actionLayout === 'vertical' || cancelVisible.value || customActions.value.length > 1)

const ICON_MARGIN_SELECTOR = '.wd-dialog__icon-margin-probe'
const iconMarginCssEnabled = computed(() => isThemeStyleEnabled('dialog-icon-margin-bottom', 'dialog.icon', 'margin-bottom', ICON_MARGIN_SELECTOR))
const iconMarginRevision = computed(() =>
  JSON.stringify(['dialog-icon-margin-bottom', themeTokens.value['dialog-icon-margin-bottom'], iconMarginCssEnabled.value])
)
const iconMarginBridge = useResolvedStyleProperty(
  'margin-bottom',
  iconMarginRevision,
  computed(() => themeTokens.value['dialog-icon-margin-bottom']),
  iconMarginCssEnabled
)
function onIconMarginResolved(values: Record<string, string>, revision?: string) {
  iconMarginBridge.onResolved(values, revision)
}

const containerClass = computed(() => [
  'wd-dialog__container',
  props.customClass,
  theme.class('bg').value,
  theme.class('radius-top-left').value,
  theme.class('width').value
])
const containerStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(themeTokens.value, 'dialog-bg')
  const background = roleBackground['background-color']
    ? legacyBackground.startsWith('var(')
      ? { 'background-color': legacyBackground }
      : roleBackground
    : {}
  return styleToString({
    ...background,
    ...theme.style('radius-top-left').value,
    ...theme.style('radius-top-right').value,
    ...theme.style('radius-bottom-left').value,
    ...theme.style('radius-bottom-right').value,
    ...theme.style('width').value,
    'box-sizing': 'border-box'
  })
})
const bodyClass = computed(() => ['wd-dialog__body', state.type === 'prompt' ? 'wd-dialog__body--prompt' : '', theme.class('body-padding').value])
const bodyStyle = computed(() =>
  styleToString({
    ...theme.style('body-padding').value,
    'box-sizing': 'border-box'
  })
)
const imageClass = computed(() => ['wd-dialog__img', theme.class('img-border-radius').value])
const imageStyle = computed(() => styleToString(theme.style('img-border-radius').value))
const titleClass = computed(() => ['wd-dialog__title', state.headerImage ? theme.class('title-spacing-large').value : ''])
const titleStyle = computed(() => styleToString(state.headerImage ? theme.style('title-spacing-large').value : { 'margin-top': '0px' }))
const titleTextClass = computed(() => [
  'wd-dialog__title-text',
  theme.class('title-color').value,
  theme.class('title-font-size').value,
  theme.class('title-line-height').value,
  theme.class('title-font-weight').value
])
const titleTextStyle = computed(() =>
  styleToString({
    ...theme.style('title-color').value,
    ...theme.style('title-font-size').value,
    ...theme.style('title-line-height').value,
    ...theme.style('title-font-weight').value,
    'text-align': 'center'
  })
)
const contentClass = computed(() => [
  'wd-dialog__content',
  hasTitle.value || (!!state.headerImage && state.type === 'prompt') ? theme.class('body-element-spacing').value : '',
  !hasTitle.value && !!state.headerImage && state.type !== 'prompt' ? theme.class('content-spacing-large').value : '',
  state.type === 'prompt' ? theme.class('content-input-padding-top').value : ''
])
const contentStyle = computed(() => {
  const style: Record<string, string> = {}
  if (hasTitle.value || (!!state.headerImage && state.type === 'prompt')) {
    Object.assign(style, theme.style('body-element-spacing').value)
  } else if (!hasTitle.value && state.headerImage && state.type !== 'prompt') {
    Object.assign(style, theme.style('content-spacing-large').value)
  } else {
    style['margin-top'] = '0px'
  }
  if (state.type === 'prompt') {
    Object.assign(style, theme.style('content-input-padding-top').value)
  }
  return styleToString(style)
})
const scrollClass = computed(() => ['wd-dialog__scroll', theme.class('content-max-height').value])
const scrollStyle = computed(() =>
  styleToString({
    width: '100%',
    ...theme.style('content-max-height').value
  })
)
const contentTextClass = computed(() => [
  'wd-dialog__content-text',
  theme.class('content-color').value,
  theme.class('content-font-size').value,
  theme.class('content-line-height').value
])
const contentTextStyle = computed(() =>
  styleToString({
    ...theme.style('content-color').value,
    ...theme.style('content-font-size').value,
    ...theme.style('content-line-height').value,
    'text-align': 'center'
  })
)
const inputErrorTextClass = computed(() => [
  'wd-dialog__input-error-text',
  theme.class('content-input-error-color').value,
  theme.class('content-input-font-size').value,
  theme.class('content-input-line-height').value
])
const inputErrorStyle = computed(() =>
  styleToString({
    ...theme.style('content-input-error-color').value,
    ...theme.style('content-input-font-size').value,
    ...theme.style('content-input-line-height').value,
    'text-align': 'left'
  })
)
const closeClass = computed(() => ['wd-dialog__close', theme.class('close-icon-top').value, theme.class('close-icon-right').value])
const closeStyle = computed(() =>
  styleToString({
    position: 'absolute',
    'z-index': '1',
    ...theme.style('close-icon-top').value,
    ...theme.style('close-icon-right').value
  })
)
const iconMargin = iconMarginBridge.value
const iconStyle = computed(() => styleToString({ 'margin-bottom': iconMargin.value }))
const inputStyle = computed(() => `background-color:${themeTokens.value['dialog-content-input-bg']};`)

const inputBindings = computed(() => {
  const { modelValue, ...rest } = (state.inputProps || {}) as Record<string, unknown>
  const userStyle = typeof rest.customStyle === 'string' ? rest.customStyle : ''
  const defaults: Record<string, unknown> = {}
  // #ifdef APP
  defaults.adjustPosition = false
  // #endif
  return { ...defaults, ...rest, customStyle: `${inputStyle.value}${userStyle}` }
})
const textareaBindings = computed(() => {
  const { modelValue, ...rest } = (state.textareaProps || {}) as Record<string, unknown>
  const userStyle = typeof rest.customStyle === 'string' ? rest.customStyle : ''
  const defaults: Record<string, unknown> = {}
  // #ifdef APP
  defaults.adjustPosition = false
  // #endif
  return { ...defaults, ...rest, customStyle: `${inputStyle.value}${userStyle}` }
})

/** App 默认上推只保证输入框可见；弹窗自行避让，保留确认和取消按钮的触摸区域。 */
function handleKeyboardHeight(detail: { height?: number }) {
  // #ifdef APP
  const bindings: Record<string, unknown> = state.textareaProps ? textareaBindings.value : inputBindings.value
  if (!active.value || !show.value || state.type !== 'prompt' || bindings.adjustPosition === true) return
  const height = detail?.height
  keyboardHeight.value = typeof height === 'number' && Number.isFinite(height) ? Math.max(0, height) : 0
  // #endif
}

const actionsClass = computed(() => {
  const vertical = state.actionLayout === 'vertical'
  const textTheme = state.theme === 'text'
  return [
    vertical ? 'wd-dialog__actions--vertical' : '',
    actionsFlex.value ? 'wd-dialog__actions--flex' : 'wd-dialog__actions--block',
    textTheme ? 'is-text' : '',
    // text 主题的 `padding:<令牌> 0 0` 是简写组合，仍按具体值内联；修饰类只接管整值 padding。
    !textTheme && !vertical ? theme.class('actions-padding').value : ''
  ]
})
const actionsStyle = computed(() => {
  const vertical = state.actionLayout === 'vertical'
  const textTheme = state.theme === 'text'
  let padding: Record<string, string>
  if (textTheme) {
    padding = { padding: `${themeTokens.value['dialog-actions-padding']} 0 0` }
  } else if (vertical) {
    padding = theme.style('actions-padding-vertical').value
  } else {
    padding = theme.style('actions-padding').value
  }
  return styleToString({
    ...padding,
    display: 'flex',
    'flex-direction': vertical || !actionsFlex.value ? 'column' : 'row',
    'box-sizing': 'border-box'
  })
})

/** 旧版用关系选择器处理按钮间距；原生样式改用显式 style。 */
function buttonStyle(index: number, count: number, isConfirm: boolean): string {
  const vertical = state.actionLayout === 'vertical'
  const textTheme = state.theme === 'text'
  let style = ''
  if (textTheme) {
    style += `border-radius:0;height:auto;min-height:40px;padding:${themeTokens.value['dialog-action-text-button-padding']};`
    if (!vertical) style += 'flex-grow:1;flex-shrink:1;flex-basis:0px;min-width:0;'
    style += `border-top:${themeTokens.value['dialog-action-text-border']} solid ${themeTokens.value['dialog-action-text-border-color']};`
    if (!vertical && index < count - 1) {
      style += `border-right:${themeTokens.value['dialog-action-text-border']} solid ${themeTokens.value['dialog-action-text-border-color']};`
    }
  } else if (vertical) {
    if (index < count - 1) style += `margin-bottom:${themeTokens.value['dialog-actions-spacing-vertical']};`
  } else {
    style += 'flex-shrink:1;'
    if (index < count - 1) style += `margin-right:${themeTokens.value['dialog-actions-spacing']};`
  }
  if (isConfirm) style += `font-weight:${themeTokens.value['dialog-actions-confirm-font-weight']};`
  return style
}

/** 输入清空时只清错误，与旧 watch 一致；显式 0 不触发清错。 */
function handleInput(value: string | number) {
  channel.input.value = value
  if (value === '') channel.showErr.value = false
}

function handleConfirm() {
  channel.confirm()
}
function handleCancel() {
  channel.cancel('cancel')
}
function handleClose() {
  channel.cancel('close')
}
function handleModal() {
  if (!state.closeOnClickModal) return
  channel.cancel('modal')
}
function handleAction(index: number) {
  const action = customActions.value[index]
  if (action) channel.runAction(action)
}
function handleDefaultClick(kind: 'confirm' | 'cancel') {
  if (kind === 'confirm') handleConfirm()
  else handleCancel()
}
function handleDefaultOpenType(kind: 'confirm' | 'cancel', payload: { name: keyof DialogButtonOpenTypeEvents; detail: unknown }) {
  const config = kind === 'confirm' ? state.confirmButtonProps : state.cancelButtonProps
  const handler = getOpenTypeHandler(config, payload.name)
  if (handler) handler(payload.detail)
}
function handleActionOpenType(index: number, payload: { name: keyof DialogButtonOpenTypeEvents; detail: unknown }) {
  const action = customActions.value[index]
  const handler = getOpenTypeHandler(action, payload.name)
  if (handler) handler(payload.detail)
}
</script>

<style lang="scss">
@use './index.scss';
</style>
