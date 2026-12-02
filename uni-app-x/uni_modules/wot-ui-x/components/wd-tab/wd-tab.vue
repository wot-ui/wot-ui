<template>
  <view :id="id" :class="['wd-tab', props.customClass, { 'wd-tab--offstage': animated && !active }]" :style="panelStyle">
    <view v-if="!props.lazy || painted || active" ref="panelBody" class="wd-tab__body" :style="active || leaving ? '' : 'display:none;'">
      <slot />
    </view>
  </view>
</template>
<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onMounted, ref, watch } from 'vue'
// #ifdef WEB
import { shallowRef, watchPostEffect } from 'vue'
// #endif
import { useParent } from '../../composables/use-parent'
import { tabProps } from './types'
import { tabsKey, createTabId } from '../wd-tabs/registry'
import { readPanelTop } from '../wd-tabs/panels'
defineOptions({ name: 'wd-tab', styleIsolation: 'isolated', externalClasses: ['custom-class'], options: { virtualHost: true } })
const props = defineProps(tabProps)
const id = createTabId()
const tabs = useParent(tabsKey, {
  id,
  read: () => ({ name: props.name, title: props.title, disabled: props.disabled, badgeProps: props.badgeProps })
})
const scope = getCurrentInstance()?.proxy
const active = computed(() => tabs?.activeId.value === id)
const animated = computed(() => tabs?.panels.animated.value ?? false)
const transition = computed(() => tabs?.panels.transition.value)
const leaving = computed(() => transition.value?.from === id)
// #ifdef WEB
const panelBody = shallowRef<HTMLElement | { $el: HTMLElement } | null>(null)
watchPostEffect(() => {
  const node = panelBody.value
  const element = node && '$el' in node ? node.$el : node
  if (!element) return
  // 只屏蔽仍可见的退场内容，根节点继续透传调用方的属性。
  element.toggleAttribute('inert', leaving.value)
  if (leaving.value) element.setAttribute('aria-hidden', 'true')
  else element.removeAttribute('aria-hidden')
})
// #endif
const leaveTop = ref(0)
watch(transition, async (motion, _, onCleanup) => {
  leaveTop.value = 0
  if (!tabs || motion?.from !== id) return
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  await nextTick()
  if (cancelled) return
  const [viewport, anchor] = await Promise.all([tabs.panels.readTop(), readPanelTop(scope, '#' + id)])
  if (!cancelled && viewport != null && anchor != null) leaveTop.value = viewport - anchor
})
const panelStyle = computed(() => {
  if (!animated.value || !tabs) return props.customStyle
  const motion = transition.value
  const duration = motion && (motion.from === id || motion.to === id) ? motion.duration : 0
  const transform = 'transform:translateX(' + tabs.panels.side(id) * 100 + '%);'
  const offset = leaving.value ? 'top:' + leaveTop.value + 'px;' : ''
  const hidden = !active.value && !leaving.value ? 'opacity:0;' : ''
  return props.customStyle + ';transition-property:transform;transition-duration:' + duration + 'ms;' + transform + offset + hidden
})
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
