<template>
  <view class="tab-probe-item">
    <wd-tab :name="props.name" :title="props.name" :disabled="props.disabled">
      <view style="padding: 16px">
        <text :style="'color:' + tokens['text-main'] + ';font-size:16px;'">内容 {{ props.name }}</text>
        <slot />
      </view>
    </wd-tab>
  </view>
</template>
<script setup lang="ts">
import WdTab from '../../uni_modules/wot-ui-x/components/wd-tab/wd-tab.vue'
import { useGlobalConfig } from '../../uni_modules/wot-ui-x/composables/use-global-config'
defineOptions({ name: 'tab-probe-item', options: { virtualHost: false } })
const props = defineProps({ name: { type: String, required: true }, disabled: Boolean })
const { tokens } = useGlobalConfig()
</script>
<style>
.tab-probe-item {
  display: flex;
  flex-direction: column;
}
</style>
