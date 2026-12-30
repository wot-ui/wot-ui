<template>
  <view :class="['wd-text-ellipsis', props.customClass]" :style="props.customStyle">
    <view :id="bodyId" ref="bodyRef" class="wd-text-ellipsis__body">
      <view :class="contentClass" :style="contentStyle">
        <text :class="textClass" :style="textStyle" :max-lines="maxLines">
          <text class="wd-text-ellipsis__value" :style="textStyle">{{ displayText }}</text>
          <!-- #ifdef APP-HARMONY -->
          <!-- 鸿蒙用显式停止冒泡，规避当前 Vapor .stop 回调保留已卸载实例。 -->
          <text v-if="actionRendered" ref="actionRef" :class="actionClass" :style="actionStyle" @click="handleNativeActionClick">
            <slot name="action" :expanded="currentExpanded">{{ actionText }}</slot>
          </text>
          <!-- #endif -->
          <!-- #ifndef APP-HARMONY -->
          <text v-if="actionRendered" ref="actionRef" :class="actionClass" :style="actionStyle" @click.stop="handleActionClick">
            <slot name="action" :expanded="currentExpanded">{{ actionText }}</slot>
          </text>
          <!-- #endif -->
        </text>
      </view>
      <view v-if="mirror.active" class="wd-text-ellipsis__mirror">
        <view class="wd-text-ellipsis__measure wd-text-ellipsis__full">
          <text class="wd-text-ellipsis__text" :style="textStyle">
            <text class="wd-text-ellipsis__value" :style="textStyle">{{ mirror.full }}</text>
          </text>
        </view>
        <view class="wd-text-ellipsis__measure wd-text-ellipsis__reference">
          <text class="wd-text-ellipsis__text" :style="textStyle">
            <text class="wd-text-ellipsis__value wd-text-ellipsis__reference-text" :style="textStyle">{{ mirror.reference }}</text>
          </text>
        </view>
        <view v-for="probe in mirror.probes" :key="probe.count" class="wd-text-ellipsis__measure wd-text-ellipsis__probe">
          <text class="wd-text-ellipsis__text" :style="textStyle">
            <text class="wd-text-ellipsis__value" :style="textStyle">{{ probe.text }}</text>
            <!-- #ifdef APP -->
            <text v-if="probe.slot" class="wd-text-ellipsis__probe-action" :style="actionStyle">
              <slot name="action" :expanded="false"></slot>
            </text>
            <!-- #endif -->
            <text v-if="probe.placeholder" class="wd-text-ellipsis__placeholder" :style="probe.placeholder"></text>
            <text v-if="probe.action" class="wd-text-ellipsis__probe-action" :style="actionStyle">{{ probe.action }}</text>
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
/**
 * TextEllipsis 文本省略
 * @description 纯文本超出指定行数时在末尾省略，并提供展开/收起操作。
 * @property {String} customStyle 根节点自定义样式
 * @property {String} customClass 根节点外部样式类
 * @property {String} content 文本内容，仅支持纯文本
 * @property {Number} rows 收起时最多展示的行数
 * @property {String} expandText 展开操作文案，传入空字符串时不显示展开操作
 * @property {String} collapseText 收起操作文案，传入空字符串时不显示收起操作
 * @property {Boolean} expanded 是否展开，传入布尔值时为受控模式
 * @event {Function} toggle 点击操作或调用 toggle 方法请求切换展开状态时触发
 */
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, reactive, ref, useSlots, watch } from 'vue'
// #ifdef WEB
import { watchPostEffect } from 'vue'
// #endif
import { getStyleValue, styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { useTranslate } from '../../composables/use-translate'
// #ifndef MP
import { createPublicResizeObserver, type PublicResizeObserver } from '../wd-resize/observer'
// #endif
import {
  buildReferenceText,
  buildTruncatedText,
  normalizeContent,
  normalizeRows,
  runTextEllipsisMeasurement,
  type TextEllipsisBaseMetrics,
  type TextEllipsisOutcome
} from './engine'
import { splitGraphemes } from './graphemes'
import {
  createTextEllipsisId,
  isSelectorQueryAvailable,
  listenWindowResize,
  observeVisibility,
  queryTextEllipsisRects,
  type TextEllipsisQueryItem,
  type TextEllipsisRect
} from './measure'
import { textEllipsisProps, type TextEllipsisExpose } from './types'

defineOptions({ name: 'wd-text-ellipsis', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

/** 测量状态：pending 未完成或已失效；fit 不超过 rows 行；overflow 需要省略；unavailable 平台无测量能力。 */
type TextEllipsisPhase = 'pending' | 'fit' | 'overflow' | 'unavailable'

interface TextEllipsisProbeView {
  count: number
  text: string
  action: string
  placeholder: string
  slot: boolean
}

interface TextEllipsisRunInput {
  id: number
  content: string
  graphemes: string[]
  rows: number
  slotAction: boolean
  measureAction: boolean
  actionLabel: string
  /** 收起态是否展示操作（插槽或非空展开文案）。 */
  hasAction: boolean
}

/** 插槽占位前的 WORD JOINER，禁止候选在省略符与占位之间换行，占位比真实操作更保守。 */
const WORD_JOINER = '\u2060'
/** 原生 text 不继承父节点排版，customStyle 中的文字声明同步到每个 text 节点。 */
const TYPOGRAPHY_PROPERTIES = ['font-size', 'line-height', 'font-weight', 'font-family', 'font-style', 'letter-spacing']

const props = defineProps(textEllipsisProps)
const emit = defineEmits(['update:expanded', 'toggle'])
const slots = useSlots()
const { tokens } = useGlobalConfig()
const { translate } = useTranslate('text-ellipsis')
const scope = getCurrentInstance()?.proxy
const bodyId = createTextEllipsisId()

const bodyRef = ref<unknown>(null)
const actionRef = ref<unknown>(null)
const phase = ref<TextEllipsisPhase>('pending')
const truncatedText = ref('')
const truncationReady = ref(false)
/** 连“省略符 + 操作”都放不下 rows 行：收起态按 rows 行截断，有操作时只展示操作。 */
const noFit = ref(false)
const measuringAction = ref(false)
const innerExpanded = ref(false)
/** 收起态插槽操作的实测宽度；插槽为短静态内容，展开期间复用最近一次收起态结果。 */
let actionWidth = 0

const mirror = reactive({
  active: false,
  full: '',
  reference: '',
  probes: [] as TextEllipsisProbeView[]
})

const content = computed(() => normalizeContent(props.content))
const graphemes = computed(() => splitGraphemes(content.value))
const rows = computed(() => normalizeRows(props.rows))
const expandLabel = computed(() => (props.expandText === undefined ? translate('expand') : props.expandText))
const collapseLabel = computed(() => (props.collapseText === undefined ? translate('collapse') : props.collapseText))
const currentExpanded = computed(() => (props.expanded === undefined ? innerExpanded.value : !!props.expanded))
const actionText = computed(() => (currentExpanded.value ? collapseLabel.value : expandLabel.value))

function hasActionSlot(): boolean {
  return !!slots.action
}

const typography = computed(() => {
  const style: Record<string, string> = {
    'font-size': tokens.value['typography-body-size-main'] || '14px',
    'line-height': tokens.value['typography-body-line-height-size-main'] || '20px'
  }
  for (const property of TYPOGRAPHY_PROPERTIES) {
    const value = getStyleValue(props.customStyle, property)
    if (value !== undefined) style[property] = value
  }
  return style
})
const textStyle = computed(() => {
  const color = getStyleValue(props.customStyle, 'color') || tokens.value['text-main'] || '#1D1F29FF'
  return styleToString({ ...typography.value, color })
})
const actionStyle = computed(() => styleToString({ ...typography.value, color: tokens.value['primary-6'] || '#1C64FDFF' }))

const showTruncated = computed(() => phase.value === 'overflow' && truncationReady.value && !currentExpanded.value)
const displayText = computed(() => (showTruncated.value ? truncatedText.value : content.value))
const actionVisible = computed(() => {
  if (phase.value !== 'overflow') return false
  if (currentExpanded.value) return hasActionSlot() || collapseLabel.value !== ''
  return truncationReady.value && (hasActionSlot() || expandLabel.value !== '')
})
const actionRendered = computed(() => actionVisible.value || measuringAction.value)
const showNoFit = computed(() => showTruncated.value && noFit.value)
/** 收起态尚无最终截断结果时，用原生行数截断占位，避免首帧整段文字撑开再回缩；放不下时同样按行数截断，并裁剪超出容器的操作。 */
const clamped = computed(
  () => !currentExpanded.value && (phase.value === 'pending' || (phase.value === 'overflow' && !truncationReady.value) || showNoFit.value)
)
const maxLines = computed(() => (clamped.value ? rows.value : -1))
const contentClass = computed(() => (clamped.value ? 'wd-text-ellipsis__content wd-text-ellipsis__content--clamped' : 'wd-text-ellipsis__content'))
const textClass = computed(() => (clamped.value ? 'wd-text-ellipsis__text wd-text-ellipsis__text--clamped' : 'wd-text-ellipsis__text'))
const contentStyle = computed(() => {
  // #ifndef APP
  if (clamped.value) return `-webkit-line-clamp:${rows.value};`
  // #endif
  return ''
})
const actionClass = computed(() =>
  actionVisible.value ? 'wd-text-ellipsis__action' : 'wd-text-ellipsis__action wd-text-ellipsis__action--measuring'
)

let mounted = false
let disposed = false
let runId = 0
let activeRunId = 0
let scheduled = false
let nextRunFromVisibility = false
let committedWidth = 0
let waiters: Array<() => void> = []
let stopWindowResize: (() => void) | null = null
let stopVisibility: (() => void) | null = null
// #ifndef MP
let resizeObserver: PublicResizeObserver | null = null
let checkingWidth = false
let recheckWidth = false
// #endif
// #ifdef WEB
let resizeFrame: number | null = null
// #endif

function settleWaiters() {
  const list = waiters
  waiters = []
  list.forEach((resolve) => resolve())
}

/** 等待本次状态渲染完成；小程序的实例 $nextTick 会等待 setData 回调。 */
function renderTick(): Promise<unknown> {
  const instanceTick = scope ? (scope as { $nextTick?: () => Promise<unknown> }).$nextTick : undefined
  return typeof instanceTick === 'function' ? instanceTick.call(scope) : nextTick()
}

function clearMirror() {
  mirror.active = false
  mirror.probes = []
  measuringAction.value = false
}

/**
 * 让在途测量失效并安排下一次测量；同一帧内的多次触发合并为一次。
 * @param keepStale 是否保留上次结果直到新结果提交（仅宽度类变化使用；内容变化必须立即失效）
 */
function invalidate(keepStale: boolean) {
  runId++
  if (!keepStale) {
    phase.value = 'pending'
    truncationReady.value = false
  }
  if (!mounted || disposed || scheduled) return
  scheduled = true
  void nextTick(() => {
    scheduled = false
    void runMeasure()
  })
}

async function measureBase(run: TextEllipsisRunInput): Promise<TextEllipsisBaseMetrics | null> {
  mirror.full = run.content
  mirror.reference = buildReferenceText(run.rows)
  mirror.probes = []
  mirror.active = true
  if (run.measureAction && !actionVisible.value) measuringAction.value = true
  await renderTick()
  if (disposed || run.id !== runId) return null
  const items: TextEllipsisQueryItem[] = [
    { selector: '.wd-text-ellipsis__body' },
    { selector: '.wd-text-ellipsis__full' },
    { selector: '.wd-text-ellipsis__reference' }
  ]
  if (run.measureAction) items.push({ selector: '.wd-text-ellipsis__action' })
  const result = await queryTextEllipsisRects(scope, items)
  if (!result) return null
  const body = result[0] as TextEllipsisRect | null
  const full = result[1] as TextEllipsisRect | null
  const reference = result[2] as TextEllipsisRect | null
  const action = run.measureAction ? (result[3] as TextEllipsisRect | null) : null
  if (!body || !full || !reference) return null
  return {
    width: body.width,
    fullHeight: full.height,
    referenceHeight: reference.height,
    actionWidth: run.measureAction ? (action ? action.width : undefined) : actionWidth || undefined
  }
}

async function measureProbes(run: TextEllipsisRunInput, counts: number[], base: TextEllipsisBaseMetrics): Promise<number[] | null> {
  let placeholder = ''
  let slot = false
  if (run.slotAction) {
    // #ifdef APP
    // 原生 text 片段不能设置占位宽度，App 在候选中直接渲染插槽文本。
    slot = true
    // #endif
    // #ifndef APP
    placeholder = `width:${base.actionWidth}px;`
    // #endif
  }
  const action = run.slotAction ? '' : run.actionLabel
  mirror.probes = counts.map((count) => ({
    count,
    text: buildTruncatedText(run.graphemes, count) + (placeholder ? WORD_JOINER : ''),
    action,
    placeholder,
    slot
  }))
  await renderTick()
  if (disposed || run.id !== runId) return null
  const result = await queryTextEllipsisRects(scope, [{ selector: '.wd-text-ellipsis__probe', all: true }])
  const rects = result ? result[0] : null
  if (!Array.isArray(rects) || rects.length !== counts.length) return null
  return rects.map((rect) => rect.height)
}

function armVisibilityWatcher() {
  // #ifdef MP
  if (stopVisibility || disposed) return
  stopVisibility = observeVisibility(scope, '.wd-text-ellipsis__body', () => {
    stopVisibility = null
    nextRunFromVisibility = true
    invalidate(true)
  })
  // #endif
}

function commit(run: TextEllipsisRunInput, outcome: TextEllipsisOutcome, fromVisibility: boolean) {
  clearMirror()
  if (outcome.status === 'fit') {
    committedWidth = outcome.width
    phase.value = 'fit'
    truncationReady.value = false
  } else if (outcome.status === 'overflow') {
    committedWidth = outcome.width
    if (outcome.count === null) {
      truncationReady.value = false
    } else {
      noFit.value = !!outcome.noFit
      // 连“省略符 + 操作”都放不下 rows 行时只展示操作，收起态不超过 rows 行，操作仍可点击。
      truncatedText.value = noFit.value && run.hasAction ? '' : buildTruncatedText(run.graphemes, outcome.count)
      truncationReady.value = true
      if (outcome.actionWidth) actionWidth = outcome.actionWidth
    }
    phase.value = 'overflow'
  } else if (outcome.status === 'unknown-width') {
    committedWidth = 0
    if (!fromVisibility) armVisibilityWatcher()
  }
}

async function runMeasure() {
  if (disposed) return
  const id = ++runId
  activeRunId = id
  const fromVisibility = nextRunFromVisibility
  nextRunFromVisibility = false
  if (!content.value || !isSelectorQueryAvailable()) {
    clearMirror()
    phase.value = content.value ? 'unavailable' : 'fit'
    truncationReady.value = false
    activeRunId = 0
    settleWaiters()
    return
  }
  const slotAction = hasActionSlot()
  const collapsed = !currentExpanded.value
  let measureAction = slotAction && collapsed
  let slotInProbe = false
  // #ifdef APP
  // App 的候选直接渲染插槽文本，不依赖展示节点宽度。
  measureAction = false
  slotInProbe = slotAction
  // #endif
  const run: TextEllipsisRunInput = {
    id,
    content: content.value,
    graphemes: graphemes.value,
    rows: rows.value,
    slotAction,
    measureAction,
    actionLabel: expandLabel.value,
    hasAction: slotAction || expandLabel.value !== ''
  }
  const outcome = await runTextEllipsisMeasurement({
    graphemes: run.graphemes,
    rows: run.rows,
    // 其余端的候选按插槽实测宽度占位：展开期间缺少该宽度时只判断是否溢出，收起后再补算截断位置。
    needTruncation: !slotAction || collapsed || actionWidth > 0 || slotInProbe,
    requireActionWidth: slotAction && !slotInProbe,
    measureBase: () => measureBase(run),
    measureProbes: (counts, base) => measureProbes(run, counts, base),
    isStale: () => disposed || id !== runId
  })
  if (disposed || id !== runId) return
  activeRunId = 0
  commit(run, outcome, fromVisibility)
  settleWaiters()
}

function setExpanded(next: boolean) {
  if (next === currentExpanded.value) return
  if (props.expanded === undefined) innerExpanded.value = next
  emit('update:expanded', next)
  emit('toggle', { expanded: next })
}

function handleActionClick() {
  if (!actionVisible.value) return
  setExpanded(!currentExpanded.value)
}

// #ifdef APP-HARMONY
function handleNativeActionClick(event: { stopPropagation: () => void }) {
  event.stopPropagation()
  handleActionClick()
}
// #endif

/**
 * 切换展开状态；受控模式下只派发事件，由 expanded 属性决定实际状态。
 * @param expanded 目标状态，不传时取反
 */
function toggle(expanded?: boolean) {
  setExpanded(typeof expanded === 'boolean' ? expanded : !currentExpanded.value)
}

/** 重新测量；最新一次测量结束或组件卸载后 resolve，中途被新的测量取代时等待新的测量。 */
function measure(): Promise<void> {
  return new Promise((resolve) => {
    if (disposed) {
      resolve()
      return
    }
    waiters.push(resolve)
    // 显式重测通常发生在组件无法感知的变化之后（例如外部样式改了字号），插槽操作宽度一并重新测量。
    actionWidth = 0
    if (mounted) invalidate(true)
  })
}

// #ifdef WEB
let keyboardTarget: HTMLElement | null = null
function handleActionKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Spacebar') return
  event.preventDefault()
  handleActionClick()
}
// Web 端补充按钮语义与键盘操作；原生端不写入无效属性。
watchPostEffect(() => {
  const node = actionRef.value as HTMLElement | { $el?: HTMLElement } | null
  const element = node && '$el' in node ? node.$el : (node as HTMLElement | null)
  if (keyboardTarget && keyboardTarget !== element) keyboardTarget.removeEventListener('keydown', handleActionKeydown)
  if (!element || typeof element.setAttribute !== 'function') {
    keyboardTarget = null
    return
  }
  if (keyboardTarget !== element) {
    element.addEventListener('keydown', handleActionKeydown)
    keyboardTarget = element
  }
  element.setAttribute('role', 'button')
  element.setAttribute('tabindex', actionVisible.value ? '0' : '-1')
  element.setAttribute('aria-expanded', currentExpanded.value ? 'true' : 'false')
  if (actionVisible.value) element.removeAttribute('aria-hidden')
  else element.setAttribute('aria-hidden', 'true')
})
// #endif

// #ifndef MP
/** observer 只提示“尺寸可能变化”，宽度以 selector query 读取为准；仅高度变化（展开/收起）不重新测量。 */
async function handleResizeNotify() {
  if (!mounted || disposed) return
  if (checkingWidth) {
    // 复核查询在途时到达的通知可能对应更新的宽度（例如过渡末尾），查询返回后再复核一次。
    recheckWidth = true
    return
  }
  checkingWidth = true
  const result = await queryTextEllipsisRects(scope, [{ selector: '.wd-text-ellipsis__body' }])
  checkingWidth = false
  if (disposed) return
  const body = result ? (result[0] as TextEllipsisRect | null) : null
  if (body && Math.abs(body.width - committedWidth) >= 0.5) {
    // 新一轮测量会读取届时的最新宽度，在途期间的通知无需再单独复核。
    recheckWidth = false
    invalidate(true)
    return
  }
  if (recheckWidth) {
    recheckWidth = false
    void handleResizeNotify()
  }
}

/**
 * Web 端把尺寸通知推迟到下一帧并合并同帧多次通知：在 ResizeObserver 回调内同步重新测量会在同一帧
 * 再次改变被观察节点的高度，浏览器会报告 “ResizeObserver loop completed with undelivered notifications”。
 */
function scheduleResizeNotify() {
  // #ifdef WEB
  if (typeof requestAnimationFrame === 'function') {
    if (resizeFrame !== null) return
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = null
      void handleResizeNotify()
    })
    return
  }
  // #endif
  void handleResizeNotify()
}
// #endif

watch(
  () => props.expanded,
  (value) => {
    if (value !== undefined) innerExpanded.value = !!value
  },
  { immediate: true }
)

watch([content, rows], () => invalidate(false))
// 文案只改变操作占位宽度，与宽度变化一样保留当前结果直到新结果提交，操作节点与焦点不中断。
watch(expandLabel, () => invalidate(true))
// 主题令牌或 customStyle 中的文字排版变化会改变字宽与行高，同样保留当前结果后重新测量；
// 插槽操作宽度按旧排版测得，一并作废，展开期间只判断是否溢出，收起后重新测量。
watch(
  () => styleToString(typography.value),
  () => {
    actionWidth = 0
    invalidate(true)
  }
)

watch(currentExpanded, (expanded) => {
  // 插槽操作宽度取自展示中的收起态节点，测量期间切换状态会改变该节点，需要重新测量。
  if (activeRunId && activeRunId === runId && hasActionSlot()) {
    invalidate(true)
    return
  }
  // 展开期间缺少插槽操作宽度时只判断了是否溢出，收起时补算截断位置。
  if (!expanded && phase.value === 'overflow' && !truncationReady.value) invalidate(false)
})

onMounted(() => {
  mounted = true
  stopWindowResize = listenWindowResize(() => invalidate(true))
  // #ifndef MP
  resizeObserver = createPublicResizeObserver(bodyRef.value, scheduleResizeNotify, bodyId)
  // #endif
  invalidate(false)
})

onBeforeUnmount(() => {
  disposed = true
  runId++
  if (stopWindowResize) stopWindowResize()
  if (stopVisibility) stopVisibility()
  stopWindowResize = null
  stopVisibility = null
  // #ifndef MP
  if (resizeObserver) resizeObserver.disconnect()
  resizeObserver = null
  // #endif
  // #ifdef WEB
  if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
  resizeFrame = null
  if (keyboardTarget) keyboardTarget.removeEventListener('keydown', handleActionKeydown)
  keyboardTarget = null
  // #endif
  settleWaiters()
})

defineExpose<TextEllipsisExpose>({ toggle, measure })
</script>

<style lang="scss">
@use './index.scss';
</style>
