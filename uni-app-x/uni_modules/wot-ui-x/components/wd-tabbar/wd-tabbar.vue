<template>
  <!-- 外层只为 fixed + placeholder 保留等高占位；round + safe 的额外底部距离只加在这里，不重复计入条内。 -->
  <view :class="['wd-tabbar__wrapper', placeholderClass]" :style="placeholderStyle">
    <view ref="body" class="wd-tabbar" :class="rootClass" :style="rootStyle">
      <!-- 顶部边框使用真实节点：App 不支持伪元素，旧版 halfPixelBorder 的 1px 线由此承接。 -->
      <view v-if="showBorder" class="wd-tabbar__border" :style="borderStyle" />
      <slot />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, watch } from 'vue'
import { tabbarKey, tabbarProps, type TabbarEntry, type TabbarOrderState, type TabbarProps, type TabbarProvide, type TabbarValue } from './types'
import { alignOrder, resolveTabbarValue, type TabbarElement, type TabbarOrderFailure, type TabbarOrderResult } from './order'
// #ifdef APP
import { readElementOrder } from './order'
// #endif
import { callBeforeChange } from './interceptor'
import { createTabbarMeasure, readTabbarRect } from './tabbar-measure'
import { createChildCollection } from '../../common/child-collection'
import { useChildren } from '../../composables/use-children'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTabbarTheme } from '../../styles/generated/theme-web-tabbar.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { tabbarTheme } from './theme.generated'
// #ifndef APP
// #ifndef MP-WEIXIN
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif
// #ifdef WEB
import { observeVNodeOrder } from './order-vnode'
// #endif

interface TabbarWindowHost {
  onWindowResize?: (callback: () => void) => void
  offWindowResize?: (callback: () => void) => void
}
declare const uni: TabbarWindowHost

defineOptions({ name: 'wd-tabbar', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(tabbarProps)
const emit = defineEmits<{
  'update:modelValue': [value: TabbarValue]
  change: [payload: { value: TabbarValue }]
}>()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTabbarTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTabbarTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(tabbarTheme, tokens)
const instance = getCurrentInstance()

const body = shallowRef<TabbarElement | null>(null)
const order = shallowRef<readonly string[]>([])
const orderState = shallowRef<TabbarOrderState>('pending')
const placeholderHeight = ref('')

const collection = createChildCollection<TabbarEntry>()
const members = shallowRef<readonly TabbarEntry[]>([])
const orderWaiters = new Set<(state: TabbarOrderState) => void>()

let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN
strategy = 'registration'
// #endif

const failureText: Record<TabbarOrderFailure, string> = {
  'query-failed': '查询没有返回已渲染顺序',
  'duplicate-id': '顺序中出现重复 id',
  incomplete: '只返回部分已注册成员'
}

/** 每次调度最多尝试 3 次（首次 + 2 次 nextTick 重试），仍失败才进入 unavailable。 */
const MAX_ORDER_ATTEMPTS = 3

let mounted = false
let stopped = false
let scheduled = false
let generation = 0
let attempts = 0
let requestId = 0
watch(
  () => props.modelValue,
  () => {
    requestId++
  },
  { flush: 'sync' }
)
watch(
  () => members.value.map((entry) => [entry.id, entry.name]),
  () => {
    requestId++
  },
  { flush: 'sync' }
)
watch(
  order,
  (_next, previous) => {
    if (previous.length) requestId++
  },
  { flush: 'sync' }
)

let lastWarning: string | null = null
let stopOrderObserver: (() => void) | undefined
let resizeHandler: (() => void) | undefined
let measureVersion = 0

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

function findEntry(entryId: string): TabbarEntry | undefined {
  return collection.snapshot().find((entry) => entry.id === entryId)
}

/**
 * 读取平台顺序。微信的注册顺序是选定基线，不属于失败回退；
 * App/Web 必须给出完整、唯一且属于本 Tabbar 的成员顺序，否则返回失败原因。
 */
function readOrder(registered: readonly string[]): TabbarOrderResult {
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

/** 同一有效快照不重复提交；只有非 pending 状态才唤醒等待中的点击。 */
function publish(next: readonly string[], state: TabbarOrderState) {
  if (state !== orderState.value) orderState.value = state
  if (!sameIds(order.value, next)) order.value = next
  if (state === 'pending') return
  const waiters = Array.from(orderWaiters)
  orderWaiters.clear()
  waiters.forEach((waiter) => waiter(state))
}

/**
 * 顺序不可用是明确标注的降级：清空可消费顺序，无名子项停止判定选中与切换，
 * 具名子项仍按 name 工作；不把注册顺序或上次成功快照当作成功结果。
 */
function warnUnavailable(failure: TabbarOrderFailure | 'index-missing', registered: number) {
  const reason = failure === 'index-missing' ? '当前索引不在有效顺序中' : failureText[failure]
  const message = `[wd-tabbar] 顺序不可用（${reason}，已注册 ${registered} 个成员）：无名子项暂不可切换，具名子项不受影响；恢复完整查询后自动恢复。该降级不代表平台排序验证通过`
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

/** 无名子项点击时若顺序尚未就绪，等最新一次结果；不提前用注册顺序或 0 猜索引。 */
function ensureOrder(): Promise<TabbarOrderState> {
  if (orderState.value === 'ready') return Promise.resolve(orderState.value)
  return new Promise((resolve) => {
    orderWaiters.add(resolve)
    schedule()
  })
}

/** 子项当前目标值：显式 name 不需要顺序，其余必须有 ready 顺序和有效位置。 */
function currentValue(entry: TabbarEntry): TabbarValue | undefined {
  return resolveTabbarValue(order.value, entry.id, entry.name)
}

/**
 * 子项请求切换。显式 name 直接进入拦截；无 name 先确认平台顺序。
 * 请求代次、父 model 更新、目标移除/改名、顺序变化、卸载都会让旧结果失效，
 * 避免迟到的 beforeChange 把选中切到错误项。
 */
function setChange(entryId: string) {
  const entry = findEntry(entryId)
  if (!entry) return
  const ticket = ++requestId
  const startModelValue = props.modelValue
  const startName = entry.name

  function isCurrent(): boolean {
    if (stopped || ticket !== requestId) return false
    if (props.modelValue !== startModelValue) return false
    const current = findEntry(entryId)
    return !!current && current.name === startName
  }

  function commit(target: TabbarValue) {
    if (!isCurrent()) return
    const current = findEntry(entryId)
    // 顺序在等待期间变化时，无名子项的目标索引可能已不同：取消过期目标而不是切错项。
    if (!current || currentValue(current) !== target) return
    // 与旧版一致：相同 active === modelValue 不调用钩子、不发事件。
    if (target === startModelValue) return
    callBeforeChange(props.beforeChange, [target], {
      accept() {
        if (!isCurrent()) return
        const latest = findEntry(entryId)
        if (!latest || currentValue(latest) !== target) return
        emit('update:modelValue', target)
        emit('change', { value: target })
      },
      reject() {
        // 拦截返回假值、reject 或同步抛错：只丢弃本次请求。
      }
    })
  }

  if (startName !== undefined) {
    commit(startName)
    return
  }
  if (orderState.value === 'ready') {
    const target = currentValue(entry)
    if (target === undefined) {
      warnUnavailable('index-missing', registeredIds().length)
      return
    }
    commit(target)
    return
  }
  void ensureOrder().then((state) => {
    if (!isCurrent()) return
    const current = findEntry(entryId)
    if (!current || state !== 'ready' || orderState.value !== 'ready') {
      warnUnavailable(state === 'unavailable' ? 'query-failed' : 'index-missing', registeredIds().length)
      return
    }
    const target = currentValue(current)
    if (target === undefined) {
      warnUnavailable('index-missing', registeredIds().length)
      return
    }
    commit(target)
  })
}

const context: TabbarProvide = {
  props: props as Readonly<TabbarProps>,
  order,
  orderState,
  setChange
}
useChildren<TabbarProvide, TabbarEntry>(tabbarKey, context, collection)

const stopSubscription = collection.subscribe(() => {
  const next = collection.snapshot()
  const changed = next.length !== members.value.length || next.some((entry, index) => entry !== members.value[index])
  if (changed) {
    members.value = next
    // 成员集合已变化时，旧顺序不再代表当前成员；新结果到达前不判定无名子项。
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
  if (props.fixed && props.placeholder) nextTick(syncPlaceholder)
  if (typeof uni !== 'undefined' && typeof uni.onWindowResize === 'function') {
    resizeHandler = () => syncPlaceholder()
    uni.onWindowResize(resizeHandler)
  }
})
onUpdated(schedule)
onBeforeUnmount(() => {
  stopped = true
  requestId++
  generation++
  stopOrderObserver?.()
  stopOrderObserver = undefined
  stopSubscription()
  measure.dispose()
  placeholderHeight.value = ''
  if (resizeHandler && typeof uni !== 'undefined' && typeof uni.offWindowResize === 'function') {
    uni.offWindowResize(resizeHandler)
  }
  resizeHandler = undefined
  // 卸载时结束所有等待者，回调内仍会检查 stopped。
  const waiters = Array.from(orderWaiters)
  orderWaiters.clear()
  waiters.forEach((waiter) => waiter('unavailable'))
})

const placeholderClass = computed(() =>
  props.fixed && props.placeholder && props.safeAreaInsetBottom && props.shape === 'round' ? 'wd-tabbar__placeholder' : ''
)
const placeholderStyle = computed(() => {
  if (props.fixed && props.placeholder && !props.safeAreaInsetBottom) return `height:var(--wot-tabbar-height,${tokens.value['tabbar-height']});`
  return placeholderHeight.value ? 'height:' + placeholderHeight.value + ';' : ''
})

/** round 令牌只挂在显式 round 形状上，默认形状不消费。 */
function roundClasses() {
  return props.shape === 'round' ? [theme.class('round-margin-left').value, theme.class('round-radius').value, theme.class('round-shadow').value] : []
}
const rootClass = computed(() => {
  const classes = ['wd-tabbar', 'wd-tabbar--' + props.shape]
  if (props.fixed) classes.push('wd-tabbar--fixed')
  if (props.safeAreaInsetBottom) classes.push('wd-tabbar--safe')
  if (props.bordered) classes.push('wd-tabbar--border')
  classes.push(...roundClasses())
  if (props.customClass) classes.push(props.customClass)
  return classes.join(' ')
})
/** 层级、背景、高度与 round 变体按组件令牌解析；显式 zIndex 与 customStyle 保持覆盖优先级。 */
const rootStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(tokens.value, 'tabbar-bg')
  const style: Record<string, string> = {
    ...(roleBackground['background-color'] ? (legacyBackground.startsWith('var(') ? { 'background-color': legacyBackground } : roleBackground) : {})
  }
  Object.assign(style, theme.style('height').value)
  if (props.zIndex === undefined) Object.assign(style, theme.style('z-index').value)
  else style['z-index'] = String(props.zIndex)
  if (props.shape === 'round') {
    Object.assign(
      style,
      theme.style('round-margin-left').value,
      theme.style('round-margin-right').value,
      theme.style('round-radius').value,
      theme.style('round-shadow').value
    )
  }
  return styleToString(style) + props.customStyle
})

/** 旧版只在 default 形状绘制顶部边框。 */
const showBorder = computed(() => props.bordered && props.shape === 'default')
const borderStyle = computed(() =>
  styleToString({
    height: tokens.value['stroke-main'],
    'background-color': tokens.value['border-main']
  })
)

const measure = createTabbarMeasure((done) => readTabbarRect(instance?.proxy, '.wd-tabbar', done))

/**
 * fixed + placeholder 时测量当前条高作为占位；关闭其中任一条件立即清理旧高度。
 * shape/safe/theme/窗口变化都重测，测量失败、零尺寸或取消时不用旧值冒充。
 */
function syncPlaceholder() {
  const version = ++measureVersion
  if (!props.fixed || !props.placeholder) {
    placeholderHeight.value = ''
    measure.cancel()
    return
  }
  void measure.measure().then((height) => {
    if (stopped || !mounted || version !== measureVersion) return
    if (!props.fixed || !props.placeholder) return
    placeholderHeight.value = height === null ? '' : height + 'px'
  })
}

watch(
  [() => props.fixed, () => props.placeholder, () => props.shape, () => props.safeAreaInsetBottom, () => props.customStyle],
  () => syncPlaceholder(),
  {
    flush: 'post'
  }
)
watch(
  () => tokens.value,
  () => syncPlaceholder()
)
</script>

<style lang="scss">
@use './index.scss';
</style>
