<template>
  <view :class="['wd-radio-group', props.customClass]" :style="props.customStyle">
    <slot />
  </view>
</template>

<script setup lang="ts">
import { provide, reactive, readonly, toRef, toRefs, watch } from 'vue'
import { radioGroupKey, radioGroupInputProps, type RadioGroupProps, type RadioGroupProvide } from './types'
import type { RadioType, RadioValue } from '../wd-radio/types'

defineOptions({
  name: 'wd-radio-group',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class']
})

const props = defineProps(radioGroupInputProps)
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

// 保持注入对象引用稳定，子项单独判断组方向是否由调用方指定。
const resolvedProps: Readonly<RadioGroupProps> = readonly(
  reactive({
    customClass: toRef(props, 'customClass'),
    customStyle: toRef(props, 'customStyle'),
    modelValue: toRef(props, 'modelValue'),
    type: toRef(props, 'type'),
    checkedColor: toRef(props, 'checkedColor'),
    uncheckedColor: toRef(props, 'uncheckedColor'),
    disabled: toRef(props, 'disabled'),
    readonly: toRef(props, 'readonly'),
    placement: toRef(props, 'placement'),
    allowUncheck: toRef(props, 'allowUncheck'),
    direction: toRef(props, 'direction', 'vertical')
  })
)
const context: RadioGroupProvide = {
  props: resolvedProps,
  hasDirection: () => !!props.direction,
  updateValue
}
provide(radioGroupKey, context)

// 模板引用直接读取的字段与 $props 共用已解析配置，输入仍可省略。
const publicFields = toRefs(resolvedProps)
defineExpose<typeof publicFields & { $props: Partial<typeof props> }>({ ...publicFields, $props: resolvedProps })
</script>

<style lang="scss">
@use './index.scss';
</style>
