<template>
  <view :id="id" :class="['wd-tab', props.customClass]" :style="props.customStyle">
    <view v-if="!props.lazy || painted || active" class="wd-tab__body" :style="active ? '' : 'display:none;'">
      <slot />
    </view>
  </view>
</template>
<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useParent } from '../../composables/use-parent'
import { tabProps } from './types'
import { tabsKey, createTabId } from '../wd-tabs/registry'
defineOptions({ name: 'wd-tab', styleIsolation: 'isolated', externalClasses: ['custom-class'], options: { virtualHost: true } })
const props = defineProps(tabProps)
const id = createTabId()
const tabs = useParent(tabsKey, { id, read: () => ({ name: props.name, title: props.title, disabled: props.disabled }) })
const active = computed(() => tabs?.activeId.value === id)
const painted = ref(false)
watch(active, (value) => {
  if (value) painted.value = true
})
onMounted(() => {
  if (!tabs) console.warn('[wot-ui-x] Tab 必须放在 Tabs 内。')
})
</script>
<style lang="scss">
@use './index.scss';
</style>
