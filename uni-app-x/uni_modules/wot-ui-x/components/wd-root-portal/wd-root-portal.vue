<template>
  <view v-if="!props.rootPortal" :class="rootClass" :style="rootStyle"><slot /></view>
  <teleport v-else-if="canTeleport" :to="target">
    <view :id="portalId" :class="rootClass" :style="rootStyle">
      <slot v-if="confirmed" />
    </view>
  </teleport>
</template>
<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { rootPortalProps } from './types'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebConfigCore } from '../../composables/use-web-config-core'
import { useWebCssBoundary } from '../../composables/use-web-css-boundary'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { createPortalId, reportPortalError, usePagePortal, usesNativePagePortal, type PortalError } from '../../composables/use-page-portal'
import { retryPortalProbe } from '../../adapters/overlay'
import { provideScrollLockScope } from '../../composables/use-page-scroll-lock'
// #ifdef MP-WEIXIN || MP-ALIPAY
import { getCurrentInstance } from 'vue'
import { measureNativePortalRoot } from '../../adapters/overlay'
const nativeScope = getCurrentInstance()?.proxy
// #endif
defineOptions({ name: 'wd-root-portal', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(rootPortalProps)
const emit = defineEmits<{ ready: [mode: 'portal' | 'inline']; error: [error: PortalError] }>()
const page = usePagePortal()
const native = usesNativePagePortal()
// 逻辑主题在实际物理根重新发布；普通逻辑祖先的 CSS 不随外移转移。
function usePortalTheme() {
  let result:
    | ReturnType<typeof useGlobalConfig>
    | { config: ReturnType<typeof useWebConfigCore>['config']; themeStyle: ReturnType<typeof useWebCssBoundary> }
  // #ifdef WEB || MP-WEIXIN || MP-ALIPAY
  const context = useWebConfigCore()
  result = { config: context.config, themeStyle: useWebCssBoundary(context) }
  // #endif
  // #ifndef WEB || MP-WEIXIN || MP-ALIPAY
  result = useGlobalConfig()
  // #endif
  return result
}
const { config, themeStyle } = usePortalTheme()
const portalId = createPortalId('content')
const target = computed(() => `#${page?.targetId || ''}`)
const confirmed = ref(false)
const failed = ref(false)
const pageActive = computed(() => page != null && page.status.value !== 'hidden' && page.status.value !== 'disposed')
const canTeleport = computed(() => props.rootPortal && (native ? pageActive.value : page?.status.value === 'ready') && !failed.value)
provideScrollLockScope(() => !props.rootPortal || (canTeleport.value && confirmed.value))
const directPageRoot = computed(() => props.rootPortal && !native && page?.usePageRoot === true)
const rootClass = computed(() => [
  'wd-root-portal',
  directPageRoot.value ? 'wd-root-portal--page-root' : '',
  `wot-theme-${config.value.theme}`,
  props.customClass
])
const rootStyle = computed(() => `${themeStyle.value}z-index:${props.zIndex + (directPageRoot.value ? 1000 : 0)};${props.customStyle}`)
let version = 0
let mounted = false
let cancel: (() => void) | undefined
function reset() {
  version++
  cancel?.()
  cancel = undefined
  confirmed.value = false
  failed.value = false
}
function fail(code: PortalError['code'], message: string) {
  failed.value = true
  emit('error', reportPortalError(code, message))
}
async function updateTarget() {
  reset()
  const current = version
  await nextTick()
  if (!mounted || current !== version) return
  if (!props.rootPortal) {
    emit('ready', 'inline')
    return
  }
  if (!page) {
    fail('missing-provider', 'RootPortal 请求外移，但页面未调用 providePagePortal。')
    return
  }
  if (!pageActive.value) return
  if (!native) {
    if (page.status.value === 'failed') {
      failed.value = true
      if (page.error.value) emit('error', page.error.value)
      return
    }
    if (page.status.value === 'pending') return
    if (page.status.value === 'missing') {
      cancel = retryPortalProbe(
        (done) => done(false),
        () => fail('missing-host', 'RootPortal 请求外移，但页面没有配置外移目标。')
      )
      return
    }
  }
  let probe = (done: (ready: boolean) => void) => page.verify(portalId, done)
  // #ifdef MP-WEIXIN || MP-ALIPAY
  probe = (done) => measureNativePortalRoot(nativeScope, done)
  // #endif
  cancel = retryPortalProbe(probe, (ready) => {
    if (!ready) {
      fail('mount-failed', '外移内容无法测量，已取消内容挂载。')
      return
    }
    confirmed.value = true
    nextTick(() => {
      if (mounted && current === version) emit('ready', 'portal')
    })
  })
}
watch(
  [
    () => props.rootPortal,
    () => (native ? pageActive.value : page?.status.value),
    () => (native ? page?.nativeRevision.value : page?.revision.value)
  ],
  () => {
    if (mounted) updateTarget()
  },
  { flush: 'post' }
)
onMounted(() => {
  mounted = true
  updateTarget()
})
onBeforeUnmount(() => {
  mounted = false
  reset()
})
</script>
<style lang="scss">
@use './index.scss';
</style>
