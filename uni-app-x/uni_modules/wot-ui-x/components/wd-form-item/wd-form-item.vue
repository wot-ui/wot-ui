<template>
  <view :id="itemId" :class="rootClass" :style="props.customStyle">
    <wd-cell
      :use-title-slot="hasTitleSlot || !!(isDisabled && props.title)"
      :title="props.title"
      :use-label-slot="hasLabelSlot"
      :label="props.label"
      :title-width="formItemTitleWidth"
      :prefix-icon="props.prefixIcon"
      :icon-size="props.iconSize"
      :required="isRequired"
      :size="formItemSize"
      :value-align="formItemValueAlign"
      :center="formItemCenter"
      :ellipsis="formItemEllipsis"
      :clickable="resolvedClickable"
      :is-link="resolvedLink"
      :asterisk-position="formItemAsteriskPosition"
      :border="formItemBorder"
      :hide-asterisk="formItemHideAsterisk"
      :layout="formItemLayout"
      :custom-prefix-class="props.customPrefixClass"
      :custom-label-class="props.customLabelClass"
      :custom-title-class="titleClass"
      :custom-value-class="props.customValueClass"
      @click="handleClick"
    >
      <template #title>
        <slot v-if="hasTitleSlot" name="title" />
        <text
          v-else-if="isDisabled && props.title"
          :class="[props.customTitleClass, 'wd-form-item__title', ...titleClasses]"
          :style="disabledTitleStyle"
        >
          {{ props.title }}
        </text>
      </template>
      <template #label>
        <slot name="label" />
      </template>

      <slot>
        <text v-if="showPlaceholder" :class="['wd-form-item__placeholder', ...placeholderClasses]" :style="placeholderStyle">
          {{ props.placeholder }}
        </text>
        <text v-else-if="isDefined(props.value)" :class="['wd-form-item__value', ...valueClasses]" :style="valueStyle">{{ props.value }}</text>
      </slot>
      <view v-if="errorMessage" :class="['wd-form-item__error-message', ...errorMessageClasses]" :style="errorBoxStyle">
        <text :class="['wd-form-item__error-text', ...errorTextClasses]" :style="errorTextStyle">{{ errorMessage }}</text>
      </view>
    </wd-cell>
  </view>
</template>

<script setup lang="ts">
import { computed, provide, useSlots, watch } from 'vue'
import WdCell from '../wd-cell/wd-cell.vue'
import { useParent } from '../../composables/use-parent'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebFormItemTheme } from '../../styles/generated/theme-web-form-item.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { getPropByPath, FORM_VALIDATE_EVENTS, formKey, isDefined, type FormContext, type FormEntry, type FormValidateEvent } from '../wd-form/types'
import { formItemDisabledKey, formItemProps, formItemValidateKey } from './types'
import { createFormItemId } from './id'
import { useThemeRoles } from '../../styles/theme-role-core'
import { formItemTheme } from './theme.generated'

defineOptions({
  name: 'wd-form-item',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-prefix-class', 'custom-label-class', 'custom-title-class', 'custom-value-class']
})
const props = defineProps(formItemProps)
const emit = defineEmits(['click'])
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebFormItemTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebFormItemTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(formItemTheme, tokens)

const itemId = createFormItemId()
let validationVersion = 0
/** 最近父级 Form；嵌套 Form 时内层只连内层。 */
const form = useParent<FormContext, FormEntry>(formKey, { id: itemId, getProp: () => props.prop, getValidationVersion: () => validationVersion })

const hasTitleSlot = computed(() => !!slots.title)
const hasLabelSlot = computed(() => !!slots.label)

/** 显式设置优先；未设置时继承 Form，没有 Form 时为 undefined（交给 Cell 默认 false）。 */
const isDisabled = computed<boolean | undefined>(() => (isDefined(props.disabled) ? props.disabled : form?.props.disabled))

provide(formItemDisabledKey, { disabled: isDisabled })

const itemProp = computed(() => props.prop)
watch(
  itemProp,
  (_, previous) => {
    validationVersion++
    if (form && previous) delete form.errorMessages[previous]
  },
  { flush: 'sync' }
)

function normalizeValidateTrigger(trigger?: FormValidateEvent | FormValidateEvent[]): FormValidateEvent[] {
  const triggerList = Array.isArray(trigger) ? trigger : trigger ? [trigger] : []
  return triggerList.filter((item): item is FormValidateEvent => FORM_VALIDATE_EVENTS.includes(item as FormValidateEvent))
}

/** FormItem 显式设置优先于 Form；空数组表示关闭自动触发。 */
const validateTriggerSet = computed(() => {
  const formTrigger = form?.props.validateTrigger
  const currentTrigger = isDefined(props.validateTrigger) ? props.validateTrigger : formTrigger
  return new Set(normalizeValidateTrigger(currentTrigger))
})

function shouldTrigger(event: FormValidateEvent): boolean {
  return validateTriggerSet.value.has(event)
}

/**
 * 自动触发入口：显式 validate() 不受 trigger 拦截；无 prop、未命中时机、无 Form 时安全返回。
 * schema 失败只在 Form 内诊断，这里不再抛出，避免 watch 产生未处理的 Promise。
 */
async function validateByTrigger(event: FormValidateEvent): Promise<void> {
  const prop = props.prop
  if (!prop || !shouldTrigger(event) || !form) return
  try {
    await form.validate(prop)
  } catch (error) {
    form.reportSchemaError(error)
  }
}

provide(formItemValidateKey, { prop: itemProp, shouldTrigger, validateByTrigger })

/** 按 props.prop 深监听对应模型字段；prop 变化后重新绑定新路径。 */
const propValue = computed(() => (props.prop ? getPropByPath(form?.props.model, props.prop) : undefined))

watch(
  propValue,
  async () => {
    await validateByTrigger('change')
  },
  { deep: true }
)

const errorMessage = computed(() => ((form && props.prop && form.errorMessages[props.prop]) as string) || '')

/** 表单项在 Form 顺序表中的位置；顺序未就绪时为 -1。 */
const position = computed(() => (form ? form.positionOf(itemId) : -1))

/** 显式 border 优先；否则首项外且 Form.border 为真时画线。 */
const formItemBorder = computed(() => {
  if (isDefined(props.border)) return props.border
  if (position.value > 0 && form && form.props.border) return true
  return false
})

const formItemCenter = computed(() => (isDefined(props.center) ? props.center : form?.props.center))
const formItemSize = computed(() => (isDefined(props.size) ? props.size : form?.props.size))
/** 显式自身值优先；父值使用 `|| '98px'`，父级传 0 会回落到 98px（旧版真实语义）。 */
const formItemTitleWidth = computed(() => (isDefined(props.titleWidth) ? props.titleWidth : form?.props.titleWidth || '98px'))
const formItemLayout = computed(() => (isDefined(props.layout) ? props.layout : form?.props.layout || 'horizontal'))
const formItemValueAlign = computed(() => (isDefined(props.valueAlign) ? props.valueAlign : form?.props.valueAlign || 'left'))
const formItemEllipsis = computed(() => (isDefined(props.ellipsis) ? props.ellipsis : form?.props.ellipsis))
const formItemAsteriskPosition = computed(() =>
  isDefined(props.asteriskPosition) ? props.asteriskPosition : form?.props.asteriskPosition || 'start'
)
const formItemHideAsterisk = computed(() => (isDefined(props.hideAsterisk) ? props.hideAsterisk : form?.props.hideAsterisk))

const isLarge = computed(() => formItemSize.value === 'large')

/** ''/null/undefined 显示占位文字；数字 0 照常显示取值。 */
const showPlaceholder = computed(() => Boolean(props.placeholder) && (props.value === '' || props.value === undefined || props.value === null))

/** required 为 true 直接生效；false 不阻止 schema.isRequired（旧版真实语义）。 */
const isRequired = computed(() => {
  if (props.required === true) return true
  if (!props.prop || !form?.props.schema?.isRequired) return false
  return !!form.props.schema.isRequired(props.prop)
})

/** 禁用时不触发点击与链接反馈。 */
const resolvedClickable = computed(() => (isDisabled.value ? false : props.clickable))
const resolvedLink = computed(() => (isDisabled.value ? false : props.isLink))

function handleClick() {
  if (isDisabled.value) return
  emit('click')
}

const rootClass = computed(() => ['wd-form-item', isDisabled.value ? 'is-disabled' : '', props.customClass].filter(Boolean).join(' '))

/** 禁用标题色依赖 Cell 的 custom-title-class 外部类，不改 Cell。 */
const titleClass = computed(() => [props.customTitleClass, isDisabled.value ? 'wd-form-item__title--disabled' : ''].filter(Boolean).join(' '))

/** 禁用标题色经上述外部类下传；标题槽内真实 text 同时落同一令牌类，不依赖继承。 */
const titleClasses = [theme.class('disabled-label').value]

const textFontSize = computed(() => (isLarge.value ? tokens.value['cell-value-font-size-large'] : tokens.value['cell-value-font-size']))
const textLineHeight = computed(() => (isLarge.value ? tokens.value['cell-value-line-height-large'] : tokens.value['cell-value-line-height']))

const disabledTitleStyle = computed(() =>
  styleToString({
    ...theme.style('disabled-label').value,
    'font-size': tokens.value[isLarge.value ? 'cell-title-font-size-large' : 'cell-title-font-size'],
    'line-height': tokens.value[isLarge.value ? 'cell-title-line-height-large' : 'cell-title-line-height']
  })
)

const valueClasses = computed(() => (isDisabled.value ? [theme.class('disabled-value').value] : []))
const valueStyle = computed(() =>
  styleToString({
    // 常态取值色来自 Cell 令牌，不在本次声明清单内，继续内联。
    ...(isDisabled.value ? theme.style('disabled-value').value : { color: tokens.value['cell-value-color'] }),
    'font-size': textFontSize.value,
    'line-height': textLineHeight.value
  })
)

const placeholderClasses = computed(() => (isDisabled.value ? [theme.class('disabled-placeholder').value] : [theme.class('placeholder-color').value]))
const placeholderStyle = computed(() =>
  styleToString({
    ...(isDisabled.value ? theme.style('disabled-placeholder').value : theme.style('placeholder-color').value),
    'font-size': textFontSize.value,
    'line-height': textLineHeight.value
  })
)

const errorMessageClasses = [theme.class('error-message-margin-top').value]
const errorBoxStyle = computed(() =>
  styleToString({
    'flex-direction': 'column',
    ...theme.style('error-message-margin-top').value
  })
)
const errorTextClasses = [
  theme.class('error-message-color').value,
  theme.class('error-message-font-size').value,
  theme.class('error-message-line-height').value
]
const errorTextStyle = computed(() =>
  styleToString({
    ...theme.style('error-message-color').value,
    ...theme.style('error-message-font-size').value,
    ...theme.style('error-message-line-height').value
  })
)
</script>

<style lang="scss">
@use './index.scss';
</style>
