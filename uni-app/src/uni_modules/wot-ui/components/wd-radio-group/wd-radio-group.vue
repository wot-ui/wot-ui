<template>
  <view :class="`wd-radio-group  ${customClass}`" :style="customStyle">
    <slot />
  </view>
</template>
<script lang="ts">
export default {
  name: 'wd-radio-group',
  options: {
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    addGlobalClass: true,
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import { reactive, readonly, toRef, watch } from 'vue'
import { useChildren } from '../../composables/useChildren'
import { RADIO_GROUP_KEY, radioGroupInputProps } from './types'

const props = defineProps(radioGroupInputProps)
const emit = defineEmits(['change', 'update:modelValue'])

const { linkChildren } = useChildren(RADIO_GROUP_KEY)

// 保持注入对象引用稳定，子项单独判断组方向是否由调用方指定。
const resolvedProps = readonly(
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
linkChildren({
  props: resolvedProps,
  hasDirection: () => !!props.direction,
  updateValue
})

watch(
  () => props.type,
  (newValue) => {
    // type: 'dot', 'button', 'circle', 'square'
    const type = ['circle', 'dot', 'button', 'square']
    if (type.indexOf(newValue) === -1) console.error(`type must be one of ${type.toString()}`)
  },
  { deep: true, immediate: true }
)

/**
 * @description 处理radio子节点通知
 */
function updateValue(value: string | number | boolean | null) {
  emit('update:modelValue', value)
  emit('change', {
    value
  })
}

// 模板引用仍读取已解析的组配置，调用方可以省略任一输入属性。
defineExpose<{ $props: Partial<typeof props> }>({ $props: resolvedProps })
</script>
<style lang="scss">
@use './index.scss';
</style>
