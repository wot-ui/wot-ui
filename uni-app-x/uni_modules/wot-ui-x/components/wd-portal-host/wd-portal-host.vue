<template>
  <view v-if="accepted && page" :id="page.targetId" class="wd-portal-host" :style="`z-index:${props.zIndex};`" />
</template>
<script setup lang="ts">
import { getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { portalHostProps } from './types'
import { usePagePortal, reportPortalError } from '../../composables/use-page-portal'
import { measurePortalHost, verifyPortalTarget } from '../../adapters/overlay'
defineOptions({ name: 'wd-portal-host', styleIsolation: 'isolated' })
const props = defineProps(portalHostProps)
const page = usePagePortal()
const instance = getCurrentInstance()?.proxy
let release: (() => void) | null | undefined
// 初始模板先保留测量节点；重复宿主在注册被拒绝后移除。
const accepted = ref(true)
let disposed = false
function registerHost() {
  if (disposed) return
  release = page?.register({
    // #ifdef MP-WEIXIN || APP-ANDROID
    // 大首屏的桥接查询可能晚于 600ms 返回，不能提前把未响应当成零尺寸。
    initialResponseTimeout: 3000,
    // #endif
    measure: (done) => measurePortalHost(instance, page.targetId, done),
    verify: (id, done) => verifyPortalTarget(instance, id, done)
  })
  accepted.value = release != null
}
// #ifdef MP-WEIXIN
// 等微信组件挂载及其视图更新回调后再测量，避免 setup 期间提前耗尽期限。
onMounted(() => instance?.$nextTick(registerHost))
// #endif
// #ifdef APP-ANDROID
onMounted(() => nextTick(registerHost))
// #endif
// #ifndef MP-WEIXIN
// #ifndef APP-ANDROID
registerHost()
// #endif
// #endif
if (!page) reportPortalError('missing-provider', 'wd-portal-host 需要页面调用 providePagePortal。')
onBeforeUnmount(() => {
  disposed = true
  release?.()
})
</script>
<style lang="scss">
@use './index.scss';
</style>
