<template>
  <wd-root-portal
    v-if="active && (props.modelValue || retained || !props.lazyRender)"
    :root-portal="props.rootPortal"
    :z-index="props.zIndex"
    :custom-style="portalStyle"
    @ready="retained = true"
    @error="emit('error', $event)"
  >
    <popup-content
      v-bind="props"
      @update:model-value="emit('update:modelValue', $event)"
      @close="emit('close')"
      @click-modal="emit('click-modal')"
      @before-enter="emit('before-enter')"
      @enter="emit('enter')"
      @after-enter="emit('after-enter')"
      @before-leave="emit('before-leave')"
      @leave="emit('leave')"
      @after-leave="emit('after-leave')"
    >
      <slot />
    </popup-content>
  </wd-root-portal>
</template>
<script setup lang="ts">
import { ref } from 'vue'
import { popupProps } from './types'
import WdRootPortal from '../wd-root-portal/wd-root-portal.vue'
import PopupContent from './popup-content.vue'
import { usePageScrollLock } from '../../composables/use-page-scroll-lock'
import type { PortalError } from '../../composables/use-page-portal'
defineOptions({ name: 'wd-popup', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(popupProps)
// App 的 none 会禁用全部后代，后代 auto 无法恢复点击；空根自身不占满页面。
let portalStyle = 'pointer-events:none;'
// #ifdef APP
portalStyle = ''
// #endif
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  close: []
  'click-modal': []
  'before-enter': []
  enter: []
  'after-enter': []
  'before-leave': []
  leave: []
  'after-leave': []
  error: [error: PortalError]
}>()
// 仅订阅页面活跃状态；真正的锁由进入实际宿主后的内容持有。
const { active } = usePageScrollLock(() => false)
const retained = ref(false)
</script>
