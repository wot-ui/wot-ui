<template>
  <view ref="surface" class="wot-style-resolver" />
</template>
<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
// #ifdef APP
import * as appVue from 'vue'
// #endif

/**
 * 内部适配节点：读取调用方传入的 SCSS class/style，不监听本组件内部根样式。
 * 自身 class/style 输入改变或撤销时，调用方按输入签名设置 key 重建此小探针；
 * SDK 5.33 Android 的 useComputedStyle 否则可能保留旧内联值。revision 只参与发布去重。
 */
const props = defineProps<{ properties: string[]; revision?: string }>()
const emit = defineEmits<{ resolved: [values: Record<string, string>, revision?: string] }>()
const surface = ref<unknown>(null)
let last = ''
let alive = true
let stop = () => {}
function publish(values: Record<string, string>) {
  if (!alive) return
  const signature = JSON.stringify([props.revision, values])
  if (signature !== last) {
    last = signature
    emit('resolved', values, props.revision)
  }
}
// useComputedStyle 监听组件收到的样式，不监听组件自己内部拼接的根样式。
// #ifdef APP
// 项目通用 Vue 类型不含 App 扩展；只在 APP 分支约束真实运行时的公开 API。
const observed = (
  appVue as typeof appVue & {
    useComputedStyle(options: { properties: string[]; filterProperties: boolean }): Map<string, string>
  }
).useComputedStyle({ properties: props.properties, filterProperties: false })
watch(
  () => [props.revision, ...props.properties.map((property) => observed.get(property))],
  () => {
    publish(
      Object.fromEntries(
        props.properties.filter((property) => observed.get(property) !== undefined).map((property) => [property, observed.get(property)!])
      )
    )
  },
  { immediate: true, flush: 'post' }
)
// #endif
onMounted(() => {
  // #ifdef WEB
  const element = surface.value as HTMLElement | null
  if (!element) return
  let frame: number | undefined
  let disposed = false
  const read = () => {
    if (disposed || frame !== undefined) return
    frame = requestAnimationFrame(() => {
      frame = undefined
      if (disposed) return
      const style = getComputedStyle(element)
      publish(Object.fromEntries(props.properties.map((property) => [property, style.getPropertyValue(property).trim()])))
    })
  }
  const mutation = new MutationObserver(read)
  for (let node: HTMLElement | null = element; node; node = node.parentElement)
    mutation.observe(node, { attributes: true, attributeFilter: ['style', 'class'] })
  const resize = new ResizeObserver(read)
  resize.observe(element)
  const stopRevision = watch(() => props.revision, read)
  // 时长/颜色的媒体查询变化不一定改变隐藏节点尺寸。
  window.addEventListener('resize', read)
  const scheme = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null
  scheme?.addEventListener('change', read)
  read()
  stop = () => {
    disposed = true
    if (frame !== undefined) cancelAnimationFrame(frame)
    mutation.disconnect()
    resize.disconnect()
    stopRevision()
    window.removeEventListener('resize', read)
    scheme?.removeEventListener('change', read)
  }
  // #endif
})
onBeforeUnmount(() => {
  alive = false
  stop()
})
</script>
<style>
.wot-style-resolver {
  position: absolute;
  width: 0px;
  height: 0px;
  opacity: 0;
  pointer-events: none;
  overflow: hidden;
}
</style>
