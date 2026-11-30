<template>
  <view :id="stickyId" class="wd-sticky__placeholder" :style="rootStyle">
    <view :id="contentId" :class="['wd-sticky', props.customClass]" :style="containerStyle">
      <slot />
    </view>
  </view>
</template>
<script setup lang="ts">
import { computed, getCurrentInstance, inject, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onHide, onShow } from '@dcloudio/uni-app'
import { stickyProps, type StickyState } from './types'
import { STICKY_BOX_KEY } from '../wd-sticky-box/types'
import { createStickyId, createStickyMeasure } from '../wd-sticky-box/measure'
import { resolveStickyPosition } from './position'
defineOptions({ name: 'wd-sticky', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(stickyProps)
const scope = getCurrentInstance()?.proxy
const measurement = createStickyMeasure(scope)
const box = inject(STICKY_BOX_KEY, null)
const stickyId = createStickyId('sticky')
const contentId = createStickyId('sticky-content')
const stickyState = reactive<StickyState>({ position: 'relative', top: 0, height: 0, width: 0, state: 'normal', boxLeaved: false })
const left = ref(0)
let active = false
let disposed = false
let generation = 0
let timer: ReturnType<typeof setTimeout> | undefined
let navigationOffset = 0
// #ifdef WEB
navigationOffset = 44
// #endif
const rootStyle = computed(
  () =>
    `position:relative;z-index:${props.zIndex};${
      stickyState.state === 'sticky' && stickyState.width > 0 ? `width:${stickyState.width}px;height:${stickyState.height}px;` : ''
    }${props.customStyle}`
)
const containerStyle = computed(
  () =>
    `position:${stickyState.position};top:${stickyState.top}px;z-index:${props.zIndex};${
      stickyState.position === 'fixed' ? `left:${left.value}px;` : ''
    }`
)
function setPosition(boxLeaved: boolean, position: string, top: number) {
  Object.assign(stickyState, { boxLeaved, position, top })
}
function handleResize(rect: { height: number; width: number }) {
  stickyState.height = rect.height
  stickyState.width = rect.width
}
/** App 无旧交叉观察 API：局部顺序采样，不重叠查询，隐藏/卸载使旧响应失效。 */
async function measure() {
  const ticket = ++generation
  const [rect, boxRect, contentRect] = await Promise.all([
    measurement.read('#' + stickyId),
    box ? box.read() : Promise.resolve(null),
    measurement.read('#' + contentId)
  ])
  if (disposed || !active || ticket !== generation) return
  if (contentRect) handleResize(contentRect)
  if (rect && stickyState.height > 0 && (!box || boxRect)) {
    left.value = rect.left
    const next = resolveStickyPosition(rect.top, stickyState.height, props.offsetTop + navigationOffset, boxRect)
    if (next.state === 'normal') next.position = 'relative'
    Object.assign(stickyState, next)
  }
  timer = setTimeout(() => {
    void measure()
  }, 50)
}
function start() {
  if (disposed || active) return
  active = true
  void measure()
}
function stop() {
  active = false
  generation++
  measurement.cancel()
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
}
onMounted(start)
onShow(start)
onHide(stop)
onBeforeUnmount(() => {
  disposed = true
  measurement.dispose()
  stop()
})
watch(
  () => props.offsetTop,
  () => {
    if (active) {
      stop()
      start()
    }
  }
)
defineExpose({ setPosition, stickyState, offsetTop: computed(() => props.offsetTop) })
</script>
<style lang="scss">
@use './index.scss';
</style>
