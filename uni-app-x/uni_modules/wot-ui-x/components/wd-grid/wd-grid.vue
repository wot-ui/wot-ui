<template>
  <view :class="['wd-grid', props.customClass]" :style="rootStyle">
    <view ref="body" class="wd-grid__body"><slot /></view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, shallowRef } from 'vue'
import { gridKey, gridProps, type GridContext, type GridEntry, type GridOrderState, type GridProps } from './types'
import { alignOrder, type GridElement, type GridOrderFailure, type GridOrderResult } from './order'
import { createChildCollection } from '../../common/child-collection'
import { useChildren } from '../../composables/use-children'
import { addUnit, styleToString } from '../../common/props'
// #ifdef APP
import { readElementOrder } from './order'
// #endif
// #ifndef APP
// #ifndef MP-WEIXIN
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif
// #ifdef WEB
import { observeVNodeOrder } from './order-vnode'
// #endif

defineOptions({ name: 'wd-grid', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(gridProps)

const body = shallowRef<GridElement | null>(null)
const instance = getCurrentInstance()
const order = shallowRef<readonly string[]>([])
const orderState = shallowRef<GridOrderState>('pending')

const members = shallowRef<readonly GridEntry[]>([])
const collection = createChildCollection<GridEntry>()

const memberCount = computed(() => members.value.length)

/**
 * 有效列数：显式非 0 column 优先，否则按当前成员数等分。
 * 成员数为 0 时按 1 列计算，避免 100/0、Infinity 或 NaN 进入样式；不钳制公开的 column。
 */
const effectiveColumn = computed(() => {
  const explicit = props.column
  if (typeof explicit === 'number' && Number.isFinite(explicit) && explicit !== 0) return explicit
  return memberCount.value > 0 ? memberCount.value : 1
})

const context: GridContext = { props: props as Readonly<GridProps>, order, orderState, effectiveColumn, memberCount }
useChildren<GridContext, GridEntry>(gridKey, context, collection)

/** 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信明确使用注册顺序。 */
let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN
strategy = 'registration'
// #endif

const failureText: Record<GridOrderFailure, string> = {
  'query-failed': '查询没有返回已渲染顺序',
  'duplicate-id': '顺序中出现重复 id',
  incomplete: '只返回部分已注册成员'
}

let mounted = false
let scheduled = false
let stopped = false
let generation = 0
let lastWarning: string | null = null
let stopOrderObserver: (() => void) | undefined

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

/**
 * 读取平台顺序。微信的注册顺序是选定基线，不属于失败回退；
 * App/Web 必须给出完整、唯一且属于本 Grid 的成员顺序，否则返回失败原因。
 */
function readOrder(registered: readonly string[]): GridOrderResult {
  if (strategy === 'registration') return { ids: registered }
  let ids: string[] | null = null
  // #ifdef APP
  ids = readElementOrder(body.value)
  // #endif
  // #ifndef APP
  // #ifndef MP-WEIXIN
  ids = readVNodeOrder(instance)
  // #endif
  // #endif
  return alignOrder(ids, registered)
}

function sameIds(left: readonly string[], right: readonly string[]) {
  return left.length === right.length && left.every((id, index) => id === right[index])
}

/** 同一有效快照不重复提交，避免成员不变时反复触发子项更新。 */
function publish(next: readonly string[], state: GridOrderState) {
  if (state !== orderState.value) orderState.value = state
  if (!sameIds(order.value, next)) order.value = next
}

/**
 * 失败降级是明确标注的行为：清除可消费的索引，子项停止输出首行/末项分隔线和第二行间距，
 * 只保留按当前成员数计算的宽度与内容/点击，不把注册顺序、上次成功快照或 index=0 当作成功结果。
 */
function warnUnavailable(failure: GridOrderFailure, registered: number) {
  const message = `[wd-grid] 顺序不可用（${failureText[failure]}，已注册 ${registered} 个成员）：已清除索引，首行/末项分隔线与第二行间距暂不生效；恢复完整查询后自动恢复。该降级不代表平台布局验证通过`
  if (lastWarning === message) return
  lastWarning = message
  console.warn(message)
}

function refresh() {
  if (!mounted || stopped) return
  const registered = registeredIds()
  const result = readOrder(registered)
  if (result.ids) {
    lastWarning = null
    publish(result.ids, 'ready')
    return
  }
  publish([], 'unavailable')
  warnUnavailable(result.failure || 'query-failed', registered.length)
}

function schedule() {
  if (!mounted || scheduled || stopped) return
  scheduled = true
  const ticket = ++generation
  nextTick(() => {
    scheduled = false
    // 过期任务和卸载期间返回的响应都不写回顺序。
    if (stopped || ticket !== generation) return
    refresh()
  })
}

const stopSubscription = collection.subscribe(() => {
  const next = collection.snapshot()
  if (next.length !== members.value.length || next.some((entry, index) => entry !== members.value[index])) members.value = next
  schedule()
})

onMounted(() => {
  mounted = true
  // #ifdef WEB
  stopOrderObserver = observeVNodeOrder(instance, schedule)
  // #endif
  schedule()
})
onUpdated(schedule)
onBeforeUnmount(() => {
  stopped = true
  generation++
  stopOrderObserver?.()
  stopOrderObserver = undefined
  stopSubscription()
})

/** gutter（含显式 0）设置根节点左内边距；square 时用负下边距抵消正方形撑高。customStyle 最后覆盖。 */
const rootStyle = computed(() => {
  const style: Record<string, string> = {}
  const gutter = props.gutter
  if (gutter !== undefined && gutter !== null) {
    style['padding-left'] = addUnit(gutter)
    if (props.square) style['margin-bottom'] = addUnit(-gutter)
  }
  return styleToString(style) + props.customStyle
})
</script>

<style lang="scss">
@use './index.scss';
</style>
