<template>
  <view :class="rootClass" :style="props.customStyle">
    <view ref="bodyRef" class="wd-text-ellipsis__body">
      <view :class="contentClass" :style="contentStyle">
        <text class="wd-text-ellipsis__text">
          <text>{{ displayText }}</text>
          <text
            v-if="actionRendered"
            :class="actionClass"
            role="button"
            :tabindex="actionVisible ? 0 : -1"
            :aria-hidden="actionVisible ? undefined : 'true'"
            :aria-expanded="currentExpanded ? 'true' : 'false'"
            @click.stop="handleActionClick"
            @keydown="handleActionKeydown"
          >
            <slot name="action" :expanded="currentExpanded">{{ actionText }}</slot>
          </text>
        </text>
      </view>
      <view v-if="mirror.active" class="wd-text-ellipsis__mirror" aria-hidden="true">
        <view class="wd-text-ellipsis__measure wd-text-ellipsis__full">
          <text class="wd-text-ellipsis__text">
            <text>{{ mirror.full }}</text>
          </text>
        </view>
        <view class="wd-text-ellipsis__measure wd-text-ellipsis__reference">
          <text class="wd-text-ellipsis__text">
            <text class="wd-text-ellipsis__reference-text">{{ mirror.reference }}</text>
          </text>
        </view>
        <view v-for="probe in mirror.probes" :key="probe.count" class="wd-text-ellipsis__measure wd-text-ellipsis__probe">
          <text class="wd-text-ellipsis__text">
            <text>{{ probe.text }}</text>
            <text v-if="probe.placeholder" class="wd-text-ellipsis__placeholder" :style="probe.placeholder"></text>
            <text v-else-if="probe.action" class="wd-text-ellipsis__probe-action">{{ probe.action }}</text>
          </text>
        </view>
      </view>
    </view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-text-ellipsis',
  options: {
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    addGlobalClass: true,
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, reactive, ref, useSlots, watch } from 'vue'
import { isDef } from '../../common/util'
import { useTranslate } from '../../composables/useTranslate'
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
  isSelectorQueryAvailable,
  listenWindowResize,
  observeElementWidth,
  observeVisibility,
  queryTextEllipsisRects,
  resolveDomElement,
  type TextEllipsisQueryItem,
  type TextEllipsisRect
} from './measure'
import { textEllipsisProps, type TextEllipsisExpose, type TextEllipsisToggleEvent } from './types'

/** 测量状态：pending 未完成或已失效；fit 不超过 rows 行；overflow 需要省略；unavailable 平台无测量能力。 */
type TextEllipsisPhase = 'pending' | 'fit' | 'overflow' | 'unavailable'

interface TextEllipsisProbeView {
  count: number
  text: string
  action: string
  placeholder: string
}

/** 插槽占位前的 WORD JOINER，禁止候选在省略符与占位之间换行，占位比真实操作更保守。 */
const WORD_JOINER = '\u2060'

const props = defineProps(textEllipsisProps)
const emit = defineEmits<{
  (e: 'update:expanded', value: boolean): void
  (e: 'toggle', event: TextEllipsisToggleEvent): void
}>()
const slots = useSlots()
const { translate } = useTranslate('text-ellipsis')
const { proxy } = getCurrentInstance() as any

const bodyRef = ref<unknown>(null)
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
const expandLabel = computed(() => (isDef(props.expandText) ? props.expandText : translate('expand')))
const collapseLabel = computed(() => (isDef(props.collapseText) ? props.collapseText : translate('collapse')))
const currentExpanded = computed(() => (isDef(props.expanded) ? !!props.expanded : innerExpanded.value))
const actionText = computed(() => (currentExpanded.value ? collapseLabel.value : expandLabel.value))

function hasActionSlot(): boolean {
  return !!slots.action
}

const showTruncated = computed(() => phase.value === 'overflow' && truncationReady.value && !currentExpanded.value)
const displayText = computed(() => (showTruncated.value ? truncatedText.value : content.value))
const actionVisible = computed(() => {
  if (phase.value !== 'overflow') return false
  if (currentExpanded.value) return hasActionSlot() || collapseLabel.value !== ''
  return truncationReady.value && (hasActionSlot() || expandLabel.value !== '')
})
const actionRendered = computed(() => actionVisible.value || measuringAction.value)
const showNoFit = computed(() => showTruncated.value && noFit.value)
/** 收起态尚无最终截断结果时，用 CSS 行数截断占位，避免首帧整段文字撑开再回缩；放不下时同样按行数截断，并裁剪超出容器的操作。 */
const clamped = computed(
  () => !currentExpanded.value && (phase.value === 'pending' || (phase.value === 'overflow' && !truncationReady.value) || showNoFit.value)
)

const rootClass = computed(() => `wd-text-ellipsis ${props.customClass}`)
const contentClass = computed(() => `wd-text-ellipsis__content ${clamped.value ? 'is-clamped' : ''}`)
const contentStyle = computed(() => (clamped.value ? `-webkit-line-clamp:${rows.value};` : ''))
const actionClass = computed(() => `wd-text-ellipsis__action ${actionVisible.value ? '' : 'is-measuring'}`)

let mounted = false
let disposed = false
let runId = 0
let activeRunId = 0
let scheduled = false
let nextRunFromVisibility = false
let observedWidth: number | null = null
let waiters: Array<() => void> = []
let stopWindowResize: (() => void) | null = null
let stopWidthObserver: (() => void) | null = null
let stopVisibility: (() => void) | null = null

function settleWaiters() {
  const list = waiters
  waiters = []
  list.forEach((resolve) => resolve())
}

/** 等待本次状态渲染完成；小程序的实例 $nextTick 会等待 setData 回调。 */
function renderTick(): Promise<unknown> {
  return proxy && typeof proxy.$nextTick === 'function' ? proxy.$nextTick() : nextTick()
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
  const result = await queryTextEllipsisRects(proxy, items)
  if (!result) return null
  const [body, full, reference, action] = result as Array<TextEllipsisRect | null>
  if (!body || !full || !reference) return null
  return {
    width: body.width,
    fullHeight: full.height,
    referenceHeight: reference.height,
    actionWidth: run.measureAction ? action?.width : actionWidth || undefined
  }
}

async function measureProbes(run: TextEllipsisRunInput, counts: number[], base: TextEllipsisBaseMetrics): Promise<number[] | null> {
  const placeholder = run.slotAction ? `width:${base.actionWidth}px;` : ''
  const action = run.slotAction ? '' : run.actionLabel
  mirror.probes = counts.map((count) => ({
    count,
    text: buildTruncatedText(run.graphemes, count) + (placeholder ? WORD_JOINER : ''),
    action,
    placeholder
  }))
  await renderTick()
  if (disposed || run.id !== runId) return null
  const result = await queryTextEllipsisRects(proxy, [{ selector: '.wd-text-ellipsis__probe', all: true }])
  const rects = result ? result[0] : null
  if (!Array.isArray(rects) || rects.length !== counts.length) return null
  return rects.map((rect) => rect.height)
}

function armVisibilityWatcher() {
  // #ifndef H5
  if (stopVisibility || disposed) return
  stopVisibility = observeVisibility(proxy, '.wd-text-ellipsis__body', () => {
    stopVisibility = null
    nextRunFromVisibility = true
    invalidate(true)
  })
  // #endif
}

function commit(run: TextEllipsisRunInput, outcome: TextEllipsisOutcome, fromVisibility: boolean) {
  switch (outcome.status) {
    case 'fit':
      clearMirror()
      phase.value = 'fit'
      truncationReady.value = false
      break
    case 'overflow':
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
      clearMirror()
      break
    case 'unknown-width':
      clearMirror()
      if (!fromVisibility) armVisibilityWatcher()
      break
    default:
      clearMirror()
  }
}

async function runMeasure() {
  if (disposed) return
  const id = ++runId
  activeRunId = id
  const fromVisibility = nextRunFromVisibility
  nextRunFromVisibility = false
  if (!content.value) {
    clearMirror()
    phase.value = 'fit'
    truncationReady.value = false
    activeRunId = 0
    settleWaiters()
    return
  }
  if (!isSelectorQueryAvailable()) {
    clearMirror()
    phase.value = 'unavailable'
    activeRunId = 0
    settleWaiters()
    return
  }
  const slotAction = hasActionSlot()
  const collapsed = !currentExpanded.value
  const run: TextEllipsisRunInput = {
    id,
    content: content.value,
    graphemes: graphemes.value,
    rows: rows.value,
    slotAction,
    measureAction: slotAction && collapsed,
    actionLabel: expandLabel.value,
    hasAction: slotAction || expandLabel.value !== ''
  }
  const outcome = await runTextEllipsisMeasurement({
    graphemes: run.graphemes,
    rows: run.rows,
    needTruncation: !slotAction || collapsed || actionWidth > 0,
    requireActionWidth: slotAction,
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
  if (!isDef(props.expanded)) innerExpanded.value = next
  emit('update:expanded', next)
  emit('toggle', { expanded: next })
}

function handleActionClick() {
  if (!actionVisible.value) return
  setExpanded(!currentExpanded.value)
}

function handleActionKeydown(event: KeyboardEvent) {
  const key = event && event.key
  if (key !== 'Enter' && key !== ' ' && key !== 'Spacebar') return
  if (typeof event.preventDefault === 'function') event.preventDefault()
  handleActionClick()
}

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
    // 显式重测通常发生在组件无法感知的变化之后（例如主题变量改了字号），插槽操作宽度一并重新测量。
    actionWidth = 0
    if (mounted) invalidate(true)
  })
}

watch(
  () => props.expanded,
  (value) => {
    if (isDef(value)) innerExpanded.value = !!value
  },
  { immediate: true }
)

watch([content, rows], () => invalidate(false))
// 文案只改变操作占位宽度，与宽度变化一样保留当前结果直到新结果提交，操作节点与焦点不中断。
watch(expandLabel, () => invalidate(true))
// customStyle 可能改变字号、行高等排版，保留当前结果后重新测量；
// 插槽操作宽度按旧排版测得，一并作废，展开期间只判断是否溢出，收起后重新测量。
watch(
  () => props.customStyle,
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
  // #ifdef H5
  stopWidthObserver = observeElementWidth(resolveDomElement(bodyRef.value), (width) => {
    // 与上次触发测量（或首次通知）时的宽度比较；忽略微小变化时不移动基准，缓慢的累计变化也会重新测量。
    if (observedWidth !== null && Math.abs(width - observedWidth) < 0.5) return
    const first = observedWidth === null
    observedWidth = width
    if (first) return
    invalidate(true)
  })
  // #endif
  invalidate(false)
})

onBeforeUnmount(() => {
  disposed = true
  runId++
  stopWindowResize?.()
  stopWidthObserver?.()
  stopVisibility?.()
  stopWindowResize = null
  stopWidthObserver = null
  stopVisibility = null
  settleWaiters()
})

defineExpose<TextEllipsisExpose>({ toggle, measure })
</script>

<style lang="scss">
@use './index.scss';
</style>
