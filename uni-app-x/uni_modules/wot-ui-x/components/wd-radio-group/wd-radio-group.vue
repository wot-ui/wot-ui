<template>
  <view :class="['wd-radio-group', props.customClass]" :style="props.customStyle">
    <slot />
  </view>
</template>

<script setup lang="ts">
import { provide, watch } from 'vue'
import { radioGroupKey, radioGroupProps, type RadioGroupProps, type RadioGroupProvide } from './types'
import type { RadioType, RadioValue } from '../wd-radio/types'

defineOptions({
  name: 'wd-radio-group',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(radioGroupProps)
const emit = defineEmits<{
  'update:modelValue': [value: RadioValue | null]
  change: [payload: { value: RadioValue | null }]
}>()

const radioTypes: RadioType[] = ['circle', 'square', 'dot', 'button']

/** 组 type 有默认值，首次渲染即校验；合法 circle 不能误报。 */
watch(
  () => props.type,
  (value) => {
    if (radioTypes.indexOf(value) === -1) console.error(`type must be one of ${radioTypes.toString()}`)
  },
  { immediate: true }
)

/**
 * 子项提交：先发 update:modelValue，再发 change。
 * 不做同值去重；null 是 allowUncheck 取消后的真实输出。
 */
function updateValue(value: RadioValue | null) {
  emit('update:modelValue', value)
  emit('change', { value })
}

const context: RadioGroupProvide = {
  props: props as Readonly<RadioGroupProps>,
  updateValue
}
provide(radioGroupKey, context)
</script>

<style lang="scss">
@use './index.scss';
</style>
