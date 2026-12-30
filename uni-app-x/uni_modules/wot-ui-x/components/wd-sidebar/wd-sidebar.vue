<template>
  <!-- 长列表使用真实 scroll-view 承载滚动，不依赖旧版 overflow-y:auto；body 是本组元素树的稳定作用域。 -->
  <scroll-view direction="vertical" :class="['wd-sidebar', props.customClass]" :style="rootStyle">
    <view ref="body" class="wd-sidebar__body"><slot /></view>
    <view class="wd-sidebar__padding" :style="paddingStyle" />
  </scroll-view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, shallowRef, watch } from 'vue'
import {
  sidebarKey,
  sidebarProps,
  type SidebarEntry,
  type SidebarOrderState,
  type SidebarProps,
  type SidebarProvide,
  type SidebarValue
} from './types'
import { alignOrder, resolveActiveIndex, type SidebarElement, type SidebarOrderFailure, type SidebarOrderResult } from './order'
// #ifdef APP
import { readElementOrder } from './order'
// #endif
import { callBeforeChange } from './interceptor'
import { createChildCollection } from '../../common/child-collection'
import { useChildren } from '../../composables/use-children'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSidebarTheme } from '../../styles/generated/theme-web-sidebar.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import type { ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { sidebarTheme } from './theme.generated'
// #ifndef APP
// #ifndef MP-WEIXIN
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif
// #ifdef WEB
import { observeVNodeOrder } from './order-vnode'
// #endif

defineOptions({ name: 'wd-sidebar', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(sidebarProps)
const emit = defineEmits(['change', 'update:modelValue'])
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSidebarTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSidebarTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(sidebarTheme, tokens)
const token = (name: ThemeToken) => readThemeToken(tokens.value, name)

const body = shallowRef<SidebarElement | null>(null)
const instance = getCurrentInstance()
const order = shallowRef<readonly string[]>([])
const orderState = shallowRef<SidebarOrderState>('pending')

const members = shallowRef<readonly SidebarEntry[]>([])
const collection = createChildCollection<SidebarEntry>()
const memberCount = computed(() => members.value.length)

/** 顺序中的 id → 当前 value；getter 读取子项 props，value 变化会重新求值。 */
const valueById = computed(() => new Map(members.value.map((entry) => [entry.id, entry.value] as const)))

/** 选中身份按 value，不按位置；顺序未就绪时 activeIndex=-1，邻接样式不提交。 */
const activeIndex = computed(() => (orderState.value === 'ready' ? resolveActiveIndex(order.value, valueById.value, props.modelValue) : -1))

let stopped = false
let requestId = 0
watch(
  () => props.modelValue,
  () => {
    requestId++
  },
  { flush: 'sync' }
)

/**
 * 子项请求变更。每次请求取一个代次，只有最新请求能提交；
 * 提交前再次核对：组件未卸载、父 model 未在等待期间被外部更新、目标项仍注册且未禁用、值未被改写。
 * 同值点击不去重：旧版点击当前项同样经过 beforeChange 并发出两个事件，这里保留。
 */
function setChange(entryId: string, value: SidebarValue, label: string) {
  const ticket = ++requestId
  const startModelValue = props.modelValue
  callBeforeChange(props.beforeChange, [value], {
    accept() {
      if (stopped || ticket !== requestId) return
      if (props.modelValue !== startModelValue) return
      const entry = collection.snapshot().find((item) => item.id === entryId)
      if (!entry || entry.disabled || entry.value !== value) return
      emit('update:modelValue', value)
      emit('change', { value, label })
    },
    reject() {
      // 拦截返回假值、reject 或同步抛错：只丢弃本次请求，不提交选中也不发事件。
    }
  })
}

const context: SidebarProvide = {
  props: props as Readonly<SidebarProps>,
  order,
  orderState,
  activeIndex,
  memberCount,
  setChange
}
useChildren<SidebarProvide, SidebarEntry>(sidebarKey, context, collection)

/** 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信明确使用注册顺序。 */
let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN
strategy = 'registration'
// #endif

const failureText: Record<SidebarOrderFailure, string> = {
  'query-failed': '查询没有返回已渲染顺序',
  'duplicate-id': '顺序中出现重复 id',
  incomplete: '只返回部分已注册成员'
}

/** 每次调度最多尝试 3 次（首次 + 2 次 nextTick 重试），仍失败才进入 unavailable。 */
const MAX_ORDER_ATTEMPTS = 3

let mounted = false
let scheduled = false
let generation = 0
let attempts = 0
let lastWarning: string | null = null
let stopOrderObserver: (() => void) | undefined

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

/**
 * 读取平台顺序。微信的注册顺序是选定基线，不属于失败回退；
 * App/Web 必须给出完整、唯一且属于本 Sidebar 的成员顺序，否则返回失败原因。
 */
function readOrder(registered: readonly string[]): SidebarOrderResult {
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
function publish(next: readonly string[], state: SidebarOrderState) {
  if (state !== orderState.value) orderState.value = state
  if (!sameIds(order.value, next)) order.value = next
}

/**
 * 降级是明确标注的行为：清除可消费的顺序，子项停止输出邻接圆角，
 * 选中、禁用与事件仍按 value 工作；不把注册顺序或上次成功快照当作成功结果。
 */
function warnUnavailable(failure: SidebarOrderFailure, registered: number) {
  const message = `[wd-sidebar] 顺序不可用（${failureText[failure]}，已注册 ${registered} 个成员）：邻接圆角暂不生效，选中与事件不受影响；恢复完整查询后自动恢复。该降级不代表平台排序验证通过`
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
    // 成员集合已变化时，旧顺序不再代表当前有效成员；在新结果到达前不提交邻接样式。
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
  requestId++
  generation++
  stopOrderObserver?.()
  stopOrderObserver = undefined
  stopSubscription()
})

/** 宽度/高度交给 SCSS；sidebar-bg 属旧背景入口，仍按 componentBackground 下发。customStyle 最后追加。 */
const rootStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(tokens.value, 'sidebar-bg')
  return (
    styleToString({
      ...theme.style('width').value,
      ...theme.style('height').value,
      ...(roleBackground['background-color'] ? (legacyBackground.startsWith('var(') ? { 'background-color': legacyBackground } : roleBackground) : {})
    }) + props.customStyle
  )
})

const paddingStyle = computed(() => styleToString(theme.style('padding-bg').value))
</script>

<style lang="scss">
@use './index.scss';
</style>
