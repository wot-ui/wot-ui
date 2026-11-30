<template>
  <wd-button
    v-bind="buttonProps"
    :text="props.text"
    @click="handleClick"
    @getuserinfo="forwardOpenType('onGetuserinfo', $event)"
    @contact="forwardOpenType('onContact', $event)"
    @getphonenumber="forwardOpenType('onGetphonenumber', $event)"
    @getrealtimephonenumber="forwardOpenType('onGetrealtimephonenumber', $event)"
    @error="forwardOpenType('onError', $event)"
    @launchapp="forwardOpenType('onLaunchapp', $event)"
    @opensetting="forwardOpenType('onOpensetting', $event)"
    @chooseavatar="forwardOpenType('onChooseavatar', $event)"
    @agreeprivacyauthorization="forwardOpenType('onAgreeprivacyauthorization', $event)"
  />
</template>
<script setup lang="ts">
import { computed, type PropType } from 'vue'
import WdButton from '../wd-button/wd-button.vue'
import type { ButtonProps } from '../wd-button/types'
import { pickButtonProps } from './dialog-options'
import type { DialogAction, DialogBoxButtonOption, DialogButtonOpenTypeEvents } from './types'

defineOptions({ name: 'wd-dialog-action-button', styleIsolation: 'isolated' })

const props = defineProps({
  /** 按钮配置：string 仅文本，object 透传，null 不渲染。 */
  config: { type: [String, Object] as PropType<DialogBoxButtonOption | DialogAction>, default: undefined },
  /** 实际显示文本，已处理快捷文案优先级。 */
  text: { type: String, default: '' },
  /** 组件内默认按钮属性（block/type/variant）。 */
  defaults: { type: Object as () => Partial<ButtonProps>, default: () => ({}) },
  /** 由 Dialog 计算的间距、边框和字重。 */
  buttonStyle: { type: String, default: '' },
  /** 旧版按钮类名标识。 */
  roleClass: { type: String, default: '' },
  /** theme=text 时强制 variant text。 */
  themeText: { type: Boolean, default: false }
})

const emit = defineEmits<{
  click: [event: unknown]
  'open-type': [payload: { name: keyof DialogButtonOpenTypeEvents; detail: unknown }]
}>()

const buttonProps = computed<Partial<ButtonProps>>(() => {
  const config = props.config as DialogBoxButtonOption | DialogAction | undefined
  const result = pickButtonProps(config, props.defaults, true)
  if (props.themeText) result.variant = 'text'
  const objectConfig = config && typeof config === 'object' ? (config as Record<string, unknown>) : undefined
  const userStyle = typeof objectConfig?.customStyle === 'string' ? objectConfig.customStyle : ''
  const userClass = typeof objectConfig?.customClass === 'string' ? objectConfig.customClass : ''
  result.customStyle = `${props.buttonStyle}${userStyle}`
  result.customClass = ['wd-dialog__actions-btn', props.roleClass, userClass].filter(Boolean).join(' ')
  return result
})

function handleClick(event: unknown) {
  emit('click', event)
}

/** 每个原生事件只转发一次；回调本身已从透传属性中剥离，避免双发。 */
function forwardOpenType(name: keyof DialogButtonOpenTypeEvents, detail: unknown) {
  emit('open-type', { name, detail })
}
</script>
