<template>
  <view :class="['wd-checkbox-group', props.customClass]" :style="props.customStyle">
    <view ref="body" class="wd-checkbox-group__body"><slot /></view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, shallowRef, watch } from 'vue'
import { checkboxGroupProps, type CheckboxGroupContext, type CheckboxGroupExpose, type CheckboxGroupToggleAllOptions } from './types'
import { alignOrder, type CheckboxElement, type CheckboxOrderFailure, type CheckboxOrderResult } from './order'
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
import { checkboxKey, type CheckboxEntry, type CheckboxOrderState, type CheckboxProvide, type CheckboxValue } from '../wd-checkbox/types'
import { createChildCollection } from '../../common/child-collection'
import { useChildren } from '../../composables/use-children'

defineOptions({ name: 'wd-checkbox-group', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(checkboxGroupProps)
const emit = defineEmits<{
  'update:modelValue': [value: CheckboxValue[]]
  change: [payload: { value: CheckboxValue[] }]
}>()

const body = shallowRef<CheckboxElement | null>(null)
const instance = getCurrentInstance()
const collection = createChildCollection<CheckboxEntry>()
/** 一次遍历供全部子项共享；NaN 保留 indexOf 的不匹配语义。 */
const selectedValues = computed(() => new Set(props.modelValue))
function isSelected(value: CheckboxValue) {
  return !(typeof value === 'number' && Number.isNaN(value)) && selectedValues.value.has(value)
}

/** 有效成员顺序；只用于 toggleAll 的数组输出与末项间距，不参与选择身份。 */
const order = shallowRef<readonly string[]>([])
const orderState = shallowRef<CheckboxOrderState>('pending')

const validTypes = ['circle', 'square', 'button', 'dot']

/** 旧版 checkNumRange：min/max 为负数时直接抛出，保持入参不可用的失败方式。 */
function assertNonNegative(value: number, label: string) {
  if (value < 0) throw new Error(`${label} shouldn't be less than zero`)
}

watch(
  () => props.modelValue,
  (newValue) => {
    if (new Set(newValue).size !== newValue.length) {
      // eslint-disable-next-line quotes
      console.error("checkboxGroup's bound value includes same value")
    }
    if (newValue.length < props.min) {
      // eslint-disable-next-line quotes
      console.error("checkboxGroup's bound value's length can't be less than min")
    }
    if (props.max !== 0 && newValue.length > props.max) {
      // eslint-disable-next-line quotes
      console.error("checkboxGroup's bound value's length can't be large than max")
    }
  },
  { deep: true, immediate: true }
)

watch(
  () => props.type,
  (newValue) => {
    if (validTypes.indexOf(newValue) === -1) console.error(`type must be one of ${validTypes.toString()}`)
  },
  { deep: true, immediate: true }
)

watch(
  () => props.min,
  (newValue) => assertNonNegative(newValue, 'min'),
  { deep: true, immediate: true }
)
watch(
  () => props.max,
  (newValue) => assertNonNegative(newValue, 'max'),
  { deep: true, immediate: true }
)

/**
 * 点击路径：由子项在自身非禁用/非只读后调用。
 * 严格身份 indexOf；移除不受 min 限制，新增受 max 限制；不直接修改调用者数组。
 */
function changeSelectState(value: CheckboxValue) {
  const temp = props.modelValue.slice()
  const index = temp.indexOf(value)
  if (index > -1) {
    temp.splice(index, 1)
  } else {
    if (props.max !== 0 && temp.length >= props.max) return
    temp.push(value)
  }
  emit('update:modelValue', temp)
  emit('change', { value: temp })
}

/** 末项判断给 horizontal 的相邻间距使用；顺序未就绪时按注册顺序，仅影响样式。 */
function isLastChild(id: string) {
  if (orderState.value === 'ready' && order.value.length > 0) return order.value[order.value.length - 1] === id
  const entries = collection.snapshot()
  return entries.length > 0 && entries[entries.length - 1].id === id
}

/** 重复 name 诊断：只告警，不去重、不改写调用者 modelValue。 */
function checkDuplicateName(id: string, name: CheckboxValue) {
  for (const entry of collection.snapshot()) {
    if (entry.id !== id && entry.name === name) {
      console.error(`The checkbox's bound value: ${String(name)} has been used`)
      return
    }
  }
}

const context: CheckboxProvide = {
  props,
  order,
  orderState,
  isSelected,
  changeSelectState,
  isLastChild,
  checkDuplicateName
}
const { members } = useChildren<CheckboxProvide, CheckboxEntry>(checkboxKey, context, collection)

/**
 * 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信使用注册顺序兼容基线。
 * 顺序只在挂载、更新与成员集合变化后调度，不在每次点击时测量。
 */
let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN
strategy = 'registration'
// #endif

const failureText: Record<CheckboxOrderFailure, string> = {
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
let unavailableWarned = false
let stopOrderObserver: (() => void) | undefined

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

/** 读取平台顺序；微信的注册顺序是选定基线，不属于失败回退。 */
function readOrder(registered: readonly string[]): CheckboxOrderResult {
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

function publish(next: readonly string[], state: CheckboxOrderState) {
  if (state !== orderState.value) orderState.value = state
  if (!sameIds(order.value, next)) order.value = next
  // 恢复可信顺序后允许下一次真实失败重新告警。
  if (state === 'ready') unavailableWarned = false
}

function warnUnavailable(failure: CheckboxOrderFailure, registered: number) {
  // 同一次不可用状态只告警一次；查询失败与回退输出共用这条提示，避免每次点击刷屏。
  if (unavailableWarned) return
  unavailableWarned = true
  console.warn(
    `[wd-checkbox-group] 顺序不可用（${failureText[failure]}，已注册 ${registered} 个成员）：toggleAll 回退为注册顺序输出，末项间距按注册顺序；该结果不代表已核实渲染顺序，恢复完整查询后自动恢复。`
  )
}

function refresh() {
  if (!mounted || stopped) return
  const registered = registeredIds()
  const result = readOrder(registered)
  if (result.ids) {
    attempts = 0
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
  // 子项属性变化也会 notify；只有成员集合真的变化才作废旧顺序并重新查询，
  // 避免每次点击/状态刷新都测量一次顺序。
  const next = collection.snapshot()
  const changed = next.length !== members.value.length || next.some((entry, index) => entry !== members.value[index])
  if (!changed) return
  members.value = next
  if (orderState.value === 'ready') orderState.value = 'pending'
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
  order.value = []
  body.value = null
})

/**
 * toggleAll：与旧版程序调用路径一致。
 * 直接遍历当前注册子项，不检查 min/max/readonly/组 disabled；skipDisabled 读取子项 raw disabled，
 * 已禁用且原本选中保留；不在注册集合里的 model 值会丢失；输出允许重复 name（旧版逐子项 push）。
 */
function toggleAll(options: CheckboxGroupToggleAllOptions = {}) {
  let checked: boolean | undefined
  let skipDisabled = false
  if (typeof options === 'boolean') {
    checked = options
  } else {
    checked = options.checked
    skipDisabled = options.skipDisabled || false
  }

  const { modelValue } = props
  const newModelValue: CheckboxValue[] = []

  for (const entry of orderedEntries()) {
    if (skipDisabled && entry.disabled) {
      if (modelValue.includes(entry.name)) newModelValue.push(entry.name)
    } else {
      const isCurrentChecked = modelValue.includes(entry.name)
      const target = checked === undefined ? !isCurrentChecked : checked
      if (target) newModelValue.push(entry.name)
    }
  }

  emit('update:modelValue', newModelValue)
  emit('change', { value: newModelValue })
}

/**
 * 顺序就绪时按已核实顺序输出；pending/unavailable 时明确回退注册顺序并告警，
 * 不把注册顺序命名成渲染顺序，也不返回上次成功快照。
 */
function orderedEntries(): CheckboxEntry[] {
  const entries = collection.snapshot()
  if (orderState.value === 'ready') {
    const byId = new Map(entries.map((entry) => [entry.id, entry] as const))
    const result: CheckboxEntry[] = []
    for (const id of order.value) {
      const entry = byId.get(id)
      if (entry) result.push(entry)
    }
    if (result.length === entries.length) return result
    orderState.value = 'pending'
  }
  // pending 是尚未完成查询的过渡态，按注册顺序输出；只有 unavailable（已明确失败）才告警。
  if (orderState.value === 'unavailable' && strategy !== 'registration') {
    warnUnavailable('incomplete', entries.length)
  }
  return entries
}

defineExpose<CheckboxGroupExpose>({ toggleAll })
</script>

<style lang="scss">
@use './index.scss';
</style>
