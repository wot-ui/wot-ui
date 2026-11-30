<template>
  <view :class="[rootClass, props.customClass]" :style="props.customStyle">
    <!-- body 是本组元素树的稳定作用域；成员锚点由 Step 根节点自身提供 -->
    <view ref="body" :class="bodyClass"><slot /></view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, shallowRef } from 'vue'
import { STEPS_KEY, stepsProps, type StepsEntry, type StepsOrderState, type StepsProps, type StepsProvide } from './types'
import { alignOrder, type StepElement, type StepsOrderFailure, type StepsOrderResult } from './order'
import { createChildCollection } from '../../common/child-collection'
import { useChildren } from '../../composables/use-children'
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

defineOptions({ name: 'wd-steps', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(stepsProps)

const body = shallowRef<StepElement | null>(null)
const instance = getCurrentInstance()
const order = shallowRef<readonly string[]>([])
const orderState = shallowRef<StepsOrderState>('pending')

const members = shallowRef<readonly StepsEntry[]>([])
const collection = createChildCollection<StepsEntry>()
const memberCount = computed(() => members.value.length)

const context: StepsProvide = {
  props: props as Readonly<StepsProps>,
  order,
  orderState,
  memberCount
}
useChildren<StepsProvide, StepsEntry>(STEPS_KEY, context, collection)

/** 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信明确使用注册顺序。 */
let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN
strategy = 'registration'
// #endif

const failureText: Record<StepsOrderFailure, string> = {
  'query-failed': '查询没有返回已渲染顺序',
  'duplicate-id': '顺序中出现重复 id',
  incomplete: '只返回部分已注册成员'
}

/** 每次调度最多尝试 3 次（首次 + 2 次 nextTick 重试），仍失败才进入 unavailable。 */
const MAX_ORDER_ATTEMPTS = 3

let mounted = false
let scheduled = false
let stopped = false
let generation = 0
let attempts = 0
let lastWarning: string | null = null
let stopOrderObserver: (() => void) | undefined

const rootClass = computed(() => {
  if (props.vertical) return 'wd-steps is-vertical'
  return 'wd-steps'
})

const bodyClass = computed(() => {
  if (props.vertical) return 'wd-steps__body is-vertical'
  return 'wd-steps__body'
})

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

/**
 * 读取平台顺序。微信的注册顺序是选定基线，不属于失败回退；
 * App/Web 必须给出完整、唯一且属于本 Steps 的成员顺序，否则返回失败原因。
 */
function readOrder(registered: readonly string[]): StepsOrderResult {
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
function publish(next: readonly string[], state: StepsOrderState) {
  if (state !== orderState.value) orderState.value = state
  if (!sameIds(order.value, next)) order.value = next
}

/**
 * 失败降级是明确标注的行为：清除可消费的索引，子 Step 停止输出序号、状态、宽度和连接线，
 * 但保留全部成员锚点与静态文案，不把注册顺序、上次成功快照或 index=0 当作成功结果。
 */
function warnUnavailable(failure: StepsOrderFailure, registered: number) {
  const message = `[wd-steps] 顺序不可用（${failureText[failure]}，已注册 ${registered} 个成员）：序号、状态、宽度与连接线暂不输出；恢复完整查询后自动恢复。该降级不代表平台排序验证通过`
  if (lastWarning === message) return
  lastWarning = message
  console.warn(message)
}

function refresh() {
  if (!mounted || stopped) return
  const registered = registeredIds()
  const result = readOrder(registered)
  if (result.ids) {
    attempts = 0
    lastWarning = null
    publish(result.ids, 'ready')
    return
  }
  // 先做有界 nextTick 重试；重试期间不提交任何顺序，也不复用旧快照。
  if (strategy !== 'registration' && attempts + 1 < MAX_ORDER_ATTEMPTS) {
    attempts++
    const ticket = generation
    nextTick(() => {
      if (stopped || ticket !== generation) return
      refresh()
    })
    return
  }
  attempts = 0
  publish([], 'unavailable')
  warnUnavailable(result.failure || 'query-failed', registered.length)
}

function schedule() {
  if (!mounted || scheduled || stopped) return
  scheduled = true
  attempts = 0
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
  const changed = next.length !== members.value.length || next.some((entry, index) => entry !== members.value[index])
  if (changed) {
    members.value = next
    // 成员集合已变化时，旧顺序不再代表当前有效成员；在新结果到达前不提交索引相关视觉。
    orderState.value = 'pending'
  }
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
</script>

<style lang="scss">
@use './index.scss';
</style>
