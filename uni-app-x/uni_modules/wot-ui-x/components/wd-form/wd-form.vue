<template>
  <view ref="root" :class="['wd-form', props.customClass]" :style="props.customStyle">
    <slot />
    <wd-toast v-if="props.errorType === 'toast'" :selector="toastSelector" />
  </view>
</template>

<script setup lang="ts">
import { computed, provide, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, reactive, shallowRef, watch } from 'vue'
import { formItemDisabledKey, formItemValidateKey } from '../wd-form-item/types'
import { createFormItemId } from '../wd-form-item/id'
import WdToast from '../wd-toast/wd-toast.vue'
import { useToast } from '../wd-toast'
import { createChildCollection } from '../../common/child-collection'
import { useChildren } from '../../composables/use-children'
import {
  FORM_SCHEMA_ERROR_NAME,
  formKey,
  formProps,
  isDefined,
  type ErrorMessage,
  type FormContext,
  type FormEntry,
  type FormOrderState,
  type FormProps,
  type FormSchemaIssue,
  type FormValidateResult
} from './types'
import { alignOrder, type FormItemElement, type FormOrderFailure } from './order'
// #ifdef APP
import { readElementOrder } from './order'
// #endif
// #ifdef WEB
import { observeVNodeOrder } from './order-vnode'
// #endif
// #ifndef APP
// #ifndef MP-WEIXIN
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif

defineOptions({ name: 'wd-form', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(formProps)

/** toast 通道与表单内 wd-toast 共用；errorType 不是 toast 时不会被展示。 */
const toastSelector = `form-toast-${createFormItemId()}`
const toast = useToast(toastSelector)
// 内层 Form 截断外层 Item 的校验和禁用，内部 Item 再提供自己的上下文。
provide(formItemDisabledKey, { disabled: computed(() => undefined) })
provide(formItemValidateKey, null)

const root = shallowRef<FormItemElement | null>(null)
const instance = getCurrentInstance()

const errorMessages = reactive<Record<string, string>>({})
/** 成员顺序；pending/unavailable 时是注册顺序，只作可用顺序的回退。 */
const order = shallowRef<readonly string[]>([])
const orderState = shallowRef<FormOrderState>('pending')
const collection = createChildCollection<FormEntry>()

/** 每次 validate() 递增；用于同字段并发时丢弃更早发起、更晚返回的结果。 */
let callSequence = 0
/** 重置/模型变更/schema 替换/卸载都会递增；旧结果不再写回 UI。 */
let epoch = 0
let disposed = false
/** 每个字段最近一次写入的调用序号；按字段独立，不能用全局序号互相丢弃。 */
const writeSeq = new Map<string, number>()
/** 已诊断过的 schema 失败消息；成功一次后允许再次诊断。 */
const reportedSchemaErrors = new Set<string>()

function entryOf(id: string): FormEntry | undefined {
  return collection.snapshot().find((entry) => entry.id === id)
}

function positionOf(id: string): number {
  return order.value.indexOf(id)
}

/** 按当前顺序表取成员；顺序尚未覆盖到的成员追加在末尾，不丢成员。 */
function orderedEntries(): FormEntry[] {
  const registered = collection.snapshot()
  const byId = new Map(registered.map((entry) => [entry.id, entry]))
  const result: FormEntry[] = []
  const included = new Set<FormEntry>()
  for (const id of order.value) {
    const entry = byId.get(id)
    if (entry) {
      result.push(entry)
      included.add(entry)
    }
  }
  for (const entry of registered) {
    if (!included.has(entry)) result.push(entry)
  }
  return result
}

/** 有序的字段路径；重复 prop 保留重复，匹配与去重按“首次出现”语义。 */
function registeredProps(): string[] {
  return orderedEntries()
    .map((entry) => entry.getProp())
    .filter((prop): prop is string => Boolean(prop))
}

function isSameOrSubPath(prop: string, target: string) {
  return prop === target || prop.startsWith(`${target}.`) || target.startsWith(`${prop}.`)
}

/** 精确匹配优先，其次才是父子路径前缀；`user` 不会匹配 `username`。 */
function getMatchedChildProp(prop: string, childrenProps: string[]) {
  return childrenProps.find((target) => target === prop) || childrenProps.find((target) => isSameOrSubPath(prop, target))
}

function invalidate() {
  epoch++
}

/** 全量清空提示：用户 reset、模型变更（resetOnChange）与卸载都走这里。 */
const populatedMessages = new Set<string>()
function clearAllMessages() {
  epoch++
  writeSeq.clear()
  // 同一轮多个字段更新时只清仍有内容的提示；旧校验仍同步失效。
  for (const key of populatedMessages) errorMessages[key] = ''
  populatedMessages.clear()
}

function writeMessage(key: string, message: string, seq?: number) {
  if (seq !== undefined) {
    const previous = writeSeq.get(key)
    if (previous !== undefined && previous > seq) return
    writeSeq.set(key, seq)
  }
  if (errorMessages[key] !== message) errorMessages[key] = message
  if (message) populatedMessages.add(key)
  else populatedMessages.delete(key)
}

function clearMessage(prop?: string, seq?: number, liveFields?: string[]) {
  const keys = Object.keys(errorMessages)
  const effects = prop ? keys.filter((key) => isSameOrSubPath(key, prop)) : keys
  for (const key of effects) {
    if (!liveFields || liveFields.includes(key)) writeMessage(key, '', seq)
  }
}

function createSchemaError(error: unknown): Error {
  const reason = error instanceof Error ? error.message : String(error)
  const wrapped = new Error(`表单校验执行失败：${reason}`)
  wrapped.name = FORM_SCHEMA_ERROR_NAME
  ;(wrapped as { cause?: unknown }).cause = error
  return wrapped
}

/** 自动触发（change/blur）里的 schema 失败不能变成未处理的 Promise，也不能掩盖成 valid。 */
function reportSchemaError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error)
  if (reportedSchemaErrors.has(message)) return
  reportedSchemaErrors.add(message)
  console.error(`[wd-form] ${message}`)
}

async function validate(prop?: string | string[]): Promise<FormValidateResult> {
  const targets = Array.isArray(prop) ? prop : isDefined(prop) ? [prop] : []
  const seq = ++callSequence
  const startEpoch = epoch
  // 在发起时预占字段代次，后发的成功/拒绝也必须阻止旧结果回写。
  const entrySnapshot = orderedEntries().map((entry) => ({ entry, prop: entry.getProp(), version: entry.getValidationVersion?.() }))
  const requestedFields = entrySnapshot
    .map((saved) => saved.prop)
    .filter((field): field is string => Boolean(field) && (!targets.length || targets.some((target) => isSameOrSubPath(field!, target))))
  for (const field of requestedFields) writeSeq.set(field, seq)

  let rawIssues: FormSchemaIssue[]
  try {
    const result = props.schema ? props.schema.validate(props.model) : []
    rawIssues = await Promise.resolve(result)
    if (!Array.isArray(rawIssues)) throw new TypeError('schema.validate 必须返回问题数组或其 Promise')
  } catch (error) {
    throw createSchemaError(error)
  }
  reportedSchemaErrors.clear()

  const errors: ErrorMessage[] = rawIssues
    .filter((issue) => issue && Array.isArray(issue.path) && issue.path.length > 0 && issue.message)
    .map((issue) => ({
      prop: issue.path.map((item) => String(item)).join('.'),
      message: issue.message
    }))
  // 只有当前仍注册的表单项参与可见错误匹配；解析期间卸载的字段不会写回。
  const childrenProps = registeredProps()
  const visibleErrors = errors.filter((error) => getMatchedChildProp(error.prop, childrenProps))
  const filteredErrors =
    targets.length > 0 ? visibleErrors.filter((error) => targets.some((target) => isSameOrSubPath(error.prop, target))) : visibleErrors
  const valid = filteredErrors.length === 0

  if (!disposed && startEpoch === epoch) {
    const currentEntries = collection.snapshot()
    const liveFields = requestedFields.filter((field) =>
      entrySnapshot.some(
        (saved) =>
          saved.prop === field &&
          currentEntries.includes(saved.entry) &&
          saved.entry.getProp() === field &&
          saved.entry.getValidationVersion?.() === saved.version
      )
    )
    showMessage(filteredErrors, seq, liveFields)
    if (valid) {
      if (targets.length) {
        targets.forEach((target) => clearMessage(target, seq, liveFields))
      } else {
        clearMessage(undefined, seq, liveFields)
      }
    }
  }

  return { valid, errors: filteredErrors }
}

function showMessage(errors: ErrorMessage[], seq: number, liveFields: string[]) {
  const childrenProps = registeredProps()
  const messages: ErrorMessage[] = []
  for (const error of errors) {
    const matchedProp = getMatchedChildProp(error.prop, childrenProps)
    if (!error.message || !matchedProp || !liveFields.includes(matchedProp) || writeSeq.get(matchedProp) !== seq) continue
    // 同一表单项只展示首条消息；顺序在这里固定，后面按表单项顺序排序。
    if (messages.some((message) => message.prop === matchedProp)) continue
    messages.push({ prop: matchedProp, message: error.message })
  }
  if (!messages.length) return
  messages.sort((left, right) => childrenProps.indexOf(left.prop) - childrenProps.indexOf(right.prop))
  if (props.errorType === 'toast') {
    toast.show({ msg: messages[0].message })
  } else if (props.errorType === 'message') {
    messages.forEach((message) => writeMessage(message.prop, message.message, seq))
  }
}

/** 只清提示，不重置 model；同时让进行中的旧校验结果失效。 */
function reset() {
  clearAllMessages()
}

/** 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信使用注册顺序兼容基线。 */
let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN
strategy = 'registration'
// #endif

const failureText: Record<FormOrderFailure, string> = {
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

function readOrder(registered: readonly string[]): { ids: readonly string[] | null; failure?: FormOrderFailure } {
  if (strategy === 'registration') return { ids: registered }
  let ids: string[] | null = null
  // #ifdef APP
  ids = readElementOrder(root.value)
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

function publish(next: readonly string[], state: FormOrderState) {
  if (state !== orderState.value) orderState.value = state
  if (!sameIds(order.value, next)) order.value = next
  if (state === 'ready') unavailableWarned = false
}

function warnUnavailable(failure: FormOrderFailure, registered: number) {
  if (unavailableWarned) return
  unavailableWarned = true
  console.warn(
    `[wd-form] 顺序不可用（${failureText[failure]}，已注册 ${registered} 个表单项）：首项边框与错误排序回退为注册顺序；该结果不代表已核实渲染顺序，恢复完整查询后自动恢复。`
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
  // 失败时只回退到注册顺序并标记 unavailable，不复用上次成功快照当作成功。
  publish(registered, 'unavailable')
  warnUnavailable(result.failure || 'query-failed', registered.length)
}

function schedule() {
  if (!mounted || scheduled || stopped) return
  scheduled = true
  attempts = 0
  const ticket = ++generation
  nextTick(() => {
    scheduled = false
    if (stopped || ticket !== generation) return
    refresh()
  })
}

const stopOrderSubscription = collection.subscribe(() => {
  for (const key of Object.keys(errorMessages)) {
    if (!registeredProps().includes(key)) {
      delete errorMessages[key]
      populatedMessages.delete(key)
    }
  }
  // 成员变化时先同步发布注册顺序，保证首帧 index/border 可用；真实顺序随后异步核实。
  if (orderState.value === 'ready') orderState.value = 'pending'
  publish(
    collection.snapshot().map((entry) => entry.id),
    orderState.value
  )
  schedule()
})

/** FormItem 通过 useChildren 拿到的上下文；只含配置、消息与校验入口。 */
const context: FormContext = {
  props: props as Readonly<FormProps>,
  errorMessages,
  validate,
  order,
  orderState,
  entryOf,
  positionOf,
  reportSchemaError
}

useChildren(formKey, context, collection)

// 与旧实现一致：model 深变化即清提示（resetOnChange=false 时只让旧结果失效）。
watch(
  () => props.model,
  () => {
    if (props.resetOnChange) {
      clearAllMessages()
    } else {
      invalidate()
    }
  },
  { immediate: true, deep: true, flush: 'sync' }
)

// schema 替换后，旧 schema 的异步结果不得写回。
watch(
  () => props.schema,
  () => invalidate(),
  { flush: 'sync' }
)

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
  disposed = true
  epoch++
  toast.close()
  generation++
  stopOrderObserver?.()
  stopOrderObserver = undefined
  stopOrderSubscription()
})

defineExpose({ validate, reset })
</script>

<style scoped lang="scss">
@use '../../styles/bem' as *;

@include b(form) {
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}
</style>
