<template>
  <view :class="rootClass" :style="props.customStyle">
    <!-- 减号：视觉与手势都挂在 view 上；原生 input 保持叶子，不与图形/按钮混层。 -->
    <view
      class="wd-input-number__action wd-input-number__sub"
      :class="subActionClasses"
      :style="subActionStyle"
      @click.stop="handleActionClick('sub')"
      @touchstart="handleTouchStart('sub')"
      @touchend.stop="handleTouchEnd"
      @touchcancel.stop="handleTouchCancel"
    >
      <view class="wd-input-number__glyph" :style="glyphStyle">
        <view class="wd-input-number__line-h" :class="minusLineClasses" :style="minusLineStyle" />
      </view>
      <view
        v-if="showDivider"
        class="wd-input-number__action-divider wd-input-number__action-divider--sub"
        :class="dividerTokenClasses"
        :style="dividerStyle"
      />
    </view>
    <!-- 原生 input 是叶子节点，外层 view 承载内边距与边框。 -->
    <view v-if="!props.withoutInput" class="wd-input-number__inner" :class="innerClasses" :style="innerStyle" @click.stop="">
      <input
        class="wd-input-number__input"
        :class="inputClasses"
        :style="inputStyle"
        :type="props.inputType"
        :disabled="inputDisabled"
        :value="inputText"
        :placeholder="props.placeholder"
        :adjust-position="props.adjustPosition"
        @input="handleInput"
        @focus="handleFocus"
        @blur="handleBlur"
      />
    </view>
    <!-- 加号：横线 + 竖线用真实 view 替代旧版伪元素。 -->
    <view
      class="wd-input-number__action wd-input-number__add"
      :class="addActionClasses"
      :style="addActionStyle"
      @click.stop="handleActionClick('add')"
      @touchstart="handleTouchStart('add')"
      @touchend.stop="handleTouchEnd"
      @touchcancel.stop="handleTouchCancel"
    >
      <view class="wd-input-number__glyph" :style="glyphStyle">
        <view class="wd-input-number__line-h" :class="plusLineClasses" :style="plusLineStyle" />
        <view class="wd-input-number__line-v" :class="plusVerticalLineClasses" :style="plusVerticalLineStyle" />
      </view>
      <view
        v-if="showDivider"
        class="wd-input-number__action-divider wd-input-number__action-divider--add"
        :class="dividerTokenClasses"
        :style="dividerStyle"
      />
    </view>
  </view>
</template>

<script setup lang="ts">
import { useFormItemValidate } from '../wd-form-item/use-form-item'
import { useFormDisabled } from '../wd-form/use-form-disabled'
import { computed, nextTick, onBeforeMount, onBeforeUnmount, ref, watch } from 'vue'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebInputNumberTheme } from '../../styles/generated/theme-web-input-number.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBoxSides } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { inputNumberProps, type InputNumberOperation } from './types'
import {
  addStepRaw,
  addStepValue,
  cleanInputValue,
  createNumberRules,
  formatDisplayValue,
  formatValue,
  isEmptyValue,
  isIntermediateValue,
  toNumber,
  type NumberRules
} from './number-value'
import { inputNumberTheme } from './theme.generated'

defineOptions({ name: 'wd-input-number', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(inputNumberProps)
const effectiveDisabled = useFormDisabled(props)
const formItem = useFormItemValidate()
const emit = defineEmits<{
  (e: 'update:modelValue', value: number | string): void
  (e: 'change', detail: { value: number | string }): void
  (e: 'focus', detail: unknown): void
  (e: 'blur', detail: { value: string }): void
}>()

/** 长按起步与重复间隔，与旧版 600ms / 250ms 一致。 */
const PRESS_DELAY = 600
const PRESS_INTERVAL = 250

let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebInputNumberTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebInputNumberTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(inputNumberTheme, tokens)
type InputNumberRole = keyof typeof inputNumberTheme
const rules = computed<NumberRules>(() => createNumberRules(props))

const initialRules = createNumberRules(props)
const initialDisplay = props.updateOnInit ? formatValue(props.modelValue, initialRules) : formatDisplayValue(props.modelValue, initialRules)
const inputValue = ref<string | number>(initialDisplay)
/** 最近一次已接受（初始化/外部赋值/提交成功）的显示值，用于拦截拒绝后的恢复。 */
let committedDisplay: string | number = initialDisplay
const focused = ref(false)
const inputText = computed(() => String(inputValue.value))

/** 提交版本号：外部 model/边界变化、卸载、较新的提交都会让旧异步决策失效。 */
let commitVersion = 0
/** 正在等待 beforeChange 异步决策的版本；非 null 时步进操作等待而不堆积。 */
let pendingVersion: number | null = null
let disposed = false
let inputTask = 0
/** 最近一次自身 emit 的值；用于在 modelValue watch 中区分自身回写与外部赋值。 */
let lastEmitted: string | number | undefined

let pressTimer: ReturnType<typeof setTimeout> | null = null
let pressType: InputNumberOperation | null = null
/** 本次触摸手势已经产生过长按步进；用于吞掉松手后多出来的合成 click。 */
let pressTicked = false

const inputDisabled = computed(() => effectiveDisabled.value || props.disableInput)
const isPrimary = computed(() => props.theme === 'primary')
const isOutline = computed(() => props.theme === 'outline')
const isOutlineSplit = computed(() => props.theme === 'outline-split')
const showDivider = computed(() => !isPrimary.value && !isOutline.value)

const valueNumber = computed(() => toNumber(inputValue.value, rules.value))
const minusDisabled = computed(() => {
  if (effectiveDisabled.value) return true
  const activeRules = rules.value
  const value = valueNumber.value
  if (!Number.isFinite(value)) return false
  return value <= activeRules.min || addStepRaw(value, -activeRules.step, activeRules) < activeRules.min
})
const plusDisabled = computed(() => {
  if (effectiveDisabled.value) return true
  const activeRules = rules.value
  const value = valueNumber.value
  if (!Number.isFinite(value)) return false
  return value >= activeRules.max || addStepRaw(value, activeRules.step, activeRules) > activeRules.max
})

const rootClass = computed(() => [
  'wd-input-number',
  `wd-input-number--${props.theme}`,
  props.customClass,
  {
    'is-disabled': effectiveDisabled.value,
    'is-without-input': props.withoutInput,
    'is-round': props.round
  }
])

/** 按钮圆角：非 round 用 radius-main，round 用 radius-full；只保留外侧面圆角。 */
function actionRadiusRoles(side: 'sub' | 'add'): [InputNumberRole, InputNumberRole] {
  if (props.round)
    return side === 'sub'
      ? ['radius-full-sub-top-left', 'radius-full-sub-bottom-left']
      : ['radius-full-add-top-right', 'radius-full-add-bottom-right']
  return side === 'sub' ? ['radius-sub-top-left', 'radius-sub-bottom-left'] : ['radius-add-top-right', 'radius-add-bottom-right']
}
function actionRadiusClasses(side: 'sub' | 'add'): string[] {
  return [
    ...new Set(
      actionRadiusRoles(side)
        .map((role) => theme.class(role).value)
        .filter(Boolean)
    )
  ]
}
function actionRadiusStyle(side: 'sub' | 'add'): Record<string, string> {
  const style: Record<string, string> = {}
  for (const role of actionRadiusRoles(side)) Object.assign(style, theme.style(role).value)
  return style
}

/** 线条色：primary 主题走主色通道，其它主题按禁用态切换；只做落点归类，不断言具体值。 */
function lineRole(el: 'line-h' | 'line-v', side: 'sub' | 'add', disabled: boolean): InputNumberRole {
  if (isPrimary.value) {
    if (side === 'sub' && el === 'line-h') return 'line-h-primary-sub'
    return el === 'line-h' ? 'line-h-primary' : 'line-v-primary'
  }
  if (el === 'line-h') return disabled ? 'line-h-disabled' : 'line-h-color'
  return disabled ? 'line-v-disabled' : 'line-v-color'
}

function lineClass(el: 'line-h' | 'line-v', side: 'sub' | 'add', disabled: boolean): string {
  return theme.class(lineRole(el, side, disabled)).value
}

function lineBackground(el: 'line-h' | 'line-v', side: 'sub' | 'add', disabled: boolean): Record<string, string> {
  return theme.style(lineRole(el, side, disabled)).value
}

/** primary 主题的减号按钮只描边不填色；其它主题共用按钮底色令牌。 */
function actionBackground(side: 'sub' | 'add'): Record<string, string> {
  if (!isPrimary.value) return theme.style('action-bg').value
  return side === 'add' ? theme.style('action-primary-bg').value : { 'background-color': 'transparent' }
}

/** 默认/描边主题不用整体透明度，只有 primary 禁用态消费令牌。 */
function actionOpacity(disabled: boolean): Record<string, string> {
  return isPrimary.value && disabled ? theme.style('action-opacity').value : { opacity: '1' }
}

function actionClasses(side: 'sub' | 'add', disabled: boolean): (string | Record<string, boolean>)[] {
  const classes: string[] = []
  if (isPrimary.value) {
    classes.push(side === 'add' ? theme.class('action-primary-bg').value : theme.class('primary-sub-border').value)
  } else {
    classes.push(theme.class('action-bg').value)
  }
  if (isOutline.value) classes.push(theme.class('action-border').value)
  if (isPrimary.value && disabled) classes.push(theme.class('action-opacity').value)
  classes.push(...actionRadiusClasses(side))
  return [{ 'is-disabled': disabled }, ...classes]
}

function actionStyle(side: 'sub' | 'add', disabled: boolean): string {
  const activeTokens = tokens.value
  const style: Record<string, string> = {
    // 按钮边长与分隔线高度同源：分隔线居中偏移由该值派生，局部覆盖会让两者不同步。
    width: activeTokens['input-number-action-size'],
    height: activeTokens['input-number-action-size'],
    ...actionRadiusStyle(side),
    ...actionBackground(side),
    ...actionOpacity(disabled)
  }
  const outlineBorder = isOutline.value
  const primarySubBorder = isPrimary.value && side === 'sub'
  if (outlineBorder || primarySubBorder) {
    style['border-width'] = '1px'
    style['border-style'] = 'solid'
    Object.assign(style, outlineBorder ? theme.style('action-border').value : theme.style('primary-sub-border').value)
    style['box-sizing'] = 'border-box'
  } else {
    style['border-width'] = '0px'
  }
  return styleToString(style)
}

const minusActionDisabled = computed(() => minusDisabled.value || !!props.disableMinus)
const plusActionDisabled = computed(() => plusDisabled.value || !!props.disablePlus)
const subActionClasses = computed(() => actionClasses('sub', minusActionDisabled.value))
const addActionClasses = computed(() => actionClasses('add', plusActionDisabled.value))
const subActionStyle = computed(() => actionStyle('sub', minusActionDisabled.value))
const addActionStyle = computed(() => actionStyle('add', plusActionDisabled.value))

const dividerTokenClasses = computed(() => [
  theme.class('divider-width').value,
  isOutlineSplit.value ? theme.class('divider-split-bg').value : theme.class('divider-bg').value
])
const dividerStyle = computed(() => {
  const activeTokens = tokens.value
  // 分隔线高度与按钮边长同源；居中偏移由 parseFloat(height) 派生，保留现状具体值。
  const height = isOutlineSplit.value ? activeTokens['input-number-action-divider-split-height'] : activeTokens['input-number-action-size']
  const half = parseFloat(height)
  return styleToString({
    ...theme.style('divider-width').value,
    height,
    top: '50%',
    'margin-top': Number.isFinite(half) ? `${-half / 2}px` : '0px',
    ...(isOutlineSplit.value ? theme.style('divider-split-bg').value : theme.style('divider-bg').value)
  })
})

/** 旧版图标线宽取主题值的一半；空值和非数值仍回退 1.5px。 */
const iconWeight = computed(() => {
  const weight = parseFloat(tokens.value['input-number-icon-weight'])
  return Number.isFinite(weight) ? `${weight / 2}px` : '1.5px'
})

const glyphStyle = computed(() => {
  const activeTokens = tokens.value
  return styleToString({
    width: activeTokens['input-number-icon-size'],
    height: activeTokens['input-number-icon-size']
  })
})
/** 不用 transform 居中：按图标尺寸与线宽直接算偏移。 */
const iconOffset = computed(() => {
  const activeTokens = tokens.value
  const size = parseFloat(activeTokens['input-number-icon-size'])
  const weight = parseFloat(iconWeight.value)
  const offset = Number.isFinite(size) && Number.isFinite(weight) ? (size - weight) / 2 : 0
  return `${offset}px`
})
const minusLineClasses = computed(() => lineClass('line-h', 'sub', minusActionDisabled.value))
const plusLineClasses = computed(() => lineClass('line-h', 'add', plusActionDisabled.value))
const plusVerticalLineClasses = computed(() => lineClass('line-v', 'add', plusActionDisabled.value))
const minusLineStyle = computed(() => {
  const activeTokens = tokens.value
  return styleToString({
    left: '0px',
    top: iconOffset.value,
    width: activeTokens['input-number-icon-size'],
    height: iconWeight.value,
    ...lineBackground('line-h', 'sub', minusActionDisabled.value)
  })
})
const plusLineStyle = computed(() => {
  const activeTokens = tokens.value
  return styleToString({
    left: '0px',
    top: iconOffset.value,
    width: activeTokens['input-number-icon-size'],
    height: iconWeight.value,
    ...lineBackground('line-h', 'add', plusActionDisabled.value)
  })
})
/** 加号竖线：与横线同色，长宽互换。 */
const plusVerticalLineStyle = computed(() => {
  const activeTokens = tokens.value
  return styleToString({
    left: iconOffset.value,
    top: '0px',
    width: iconWeight.value,
    height: activeTokens['input-number-icon-size'],
    ...lineBackground('line-v', 'add', plusActionDisabled.value)
  })
})

/** CSS 简写消费整串值；未启用的平台保持原有四边具体值回退。 */
const innerPaddingSides = computed(() =>
  theme.enabled('inner-padding').value ? {} : componentBoxSides(tokens.value['input-number-input-padding'], 'padding')
)
const innerClasses = computed(() => {
  const classes = [theme.class('inner-padding').value, theme.class('inner-height').value, theme.class('inner-bg').value]
  if (isOutline.value) classes.push(theme.class('inner-border').value)
  return classes
})
const innerStyle = computed(() => {
  const style: Record<string, string> = {
    ...theme.style('inner-height').value,
    ...innerPaddingSides.value,
    ...theme.style('inner-bg').value
  }
  if (isOutline.value) {
    style['border-top-width'] = '1px'
    style['border-bottom-width'] = '1px'
    style['border-style'] = 'solid'
    Object.assign(style, theme.style('inner-border').value)
  } else {
    style['border-width'] = '0px'
  }
  return styleToString(style)
})

const inputClasses = computed(() => [
  theme.class('input-font-size').value,
  theme.class('input-color').value,
  props.inputWidth ? '' : theme.class('input-width').value
])
const inputStyle = computed(() => {
  // 显式 inputWidth 优先；未给定时才由宽度令牌（或已验收的 CSS 落点）提供。
  const widthStyle = props.inputWidth ? { width: addUnit(props.inputWidth) } : theme.style('input-width').value
  return styleToString({
    ...widthStyle,
    height: '100%',
    ...theme.style('input-font-size').value,
    'font-weight': tokens.value['font-weight-medium'],
    ...theme.style('input-color').value,
    'text-align': 'center'
  })
})

// 初始化与旧版一致：只在格式化结果与原输入不同时回写一次 update，不发 change。
// 旧实现发生在 JS 变量初始化期间；这里推迟到 onBeforeMount，父级监听已就绪且仍只发一次。
onBeforeMount(() => {
  if (!props.updateOnInit) return
  if (String(initialDisplay) === String(props.modelValue)) return
  lastEmitted = initialDisplay
  emit('update:modelValue', initialDisplay)
})

watch(
  () => props.modelValue,
  (value) => {
    // 区分自身回写与外部赋值：自身回写不应作废尚未执行的输入清理任务。
    const ownWriteBack = lastEmitted !== undefined && String(value) === String(lastEmitted)
    lastEmitted = undefined
    if (!ownWriteBack) {
      invalidatePending()
      inputTask++
    }
    const next = formatValue(value, rules.value)
    inputValue.value = next
    committedDisplay = next
  }
)

// min / max / step / precision / allowNull 变化时重新格式化当前显示，不额外发事件（对齐旧版）。
watch(
  () => [props.min, props.max, props.step, props.precision, props.stepStrictly, props.allowNull],
  () => {
    invalidatePending()
    inputTask++
    const next = formatValue(inputValue.value, rules.value)
    inputValue.value = next
    committedDisplay = next
  }
)

// 禁用或关闭长按时立即停止重复，不把定时器留到卸载之后。
watch(
  () => [effectiveDisabled.value, props.disableMinus, props.disablePlus, props.longPress],
  () => {
    if (props.longPress && !effectiveDisabled.value) {
      if (!pressType) return
      if (pressType === 'sub' && !props.disableMinus) return
      if (pressType === 'add' && !props.disablePlus) return
    }
    stopPress()
  }
)

watch(
  effectiveDisabled,
  () => {
    invalidatePending()
    inputTask++
    if (effectiveDisabled.value) {
      focused.value = false
      stopPress()
    }
  },
  { flush: 'sync' }
)

type CommitTarget = { kind: 'empty' } | { kind: 'number'; value: number; display: string | number } | { kind: 'display'; display: string | number }

/** 把原始输入/步进结果解析成“空值 / 数值提交 / 只更新显示”。 */
function resolveTarget(raw: string | number): CommitTarget {
  const activeRules = rules.value
  if (activeRules.allowNull && isEmptyValue(raw)) return { kind: 'empty' }
  const value = toNumber(raw, activeRules)
  const display = formatValue(raw, activeRules)
  // 旧版用 String 比较：同值不发 update/change，只刷新显示。
  if (String(value) === String(props.modelValue)) return { kind: 'display', display }
  return { kind: 'number', value, display }
}

/** 让所有尚未完成的异步决策失效（外部赋值、边界变化、卸载）。 */
function invalidatePending() {
  commitVersion++
  pendingVersion = null
}

/**
 * 提交一次变更。
 * - 无拦截器或同步返回：同步发 update → change（正常顺序）；
 * - 异步返回：等待决策，较新的提交会让旧 Promise 失效；拒绝时不发事件；
 * - 拒绝后的显示：非聚焦态恢复到最近一次已接受的值，聚焦中保留用户中间态。
 */
function commit(target: CommitTarget) {
  invalidatePending()
  if (target.kind === 'display') {
    inputValue.value = target.display
    committedDisplay = target.display
    return
  }
  if (target.kind === 'empty' && String(props.modelValue) === '') {
    inputValue.value = ''
    committedDisplay = ''
    return
  }

  const nextValue: number | string = target.kind === 'empty' ? '' : target.value
  const nextDisplay: string | number = target.kind === 'empty' ? '' : target.display
  const version = ++commitVersion
  const apply = () => {
    if (disposed || effectiveDisabled.value || version !== commitVersion) return
    inputValue.value = nextDisplay
    committedDisplay = nextDisplay
    lastEmitted = nextValue
    emit('update:modelValue', nextValue)
    emit('change', { value: nextValue })
  }
  const cancel = () => {
    if (disposed || version !== commitVersion) return
    if (!focused.value) inputValue.value = committedDisplay
  }

  const interceptor = props.beforeChange
  if (!interceptor) {
    apply()
    return
  }
  let returned: boolean | Promise<boolean>
  try {
    returned = interceptor(nextValue)
  } catch {
    cancel()
    return
  }
  if (returned && typeof (returned as Promise<boolean>).then === 'function') {
    const pending = returned as Promise<boolean>
    pendingVersion = version
    pending.then(
      (allowed) => {
        if (pendingVersion === version) pendingVersion = null
        if (disposed || version !== commitVersion) return
        if (allowed) apply()
        else cancel()
      },
      () => {
        if (pendingVersion === version) pendingVersion = null
        if (disposed || version !== commitVersion) return
        cancel()
      }
    )
    return
  }
  if (returned) apply()
  else cancel()
}

function isStepDisabled(type: InputNumberOperation): boolean {
  if (type === 'sub') return !!props.disableMinus || minusDisabled.value
  return !!props.disablePlus || plusDisabled.value
}

/** 加减按钮/长按的公共步进入口；异步决策未完成时不启动新操作。 */
function applyStep(type: InputNumberOperation) {
  if (pendingVersion !== null) return
  if (isStepDisabled(type)) return
  const activeRules = rules.value
  // 旧版 addStep 对纯负号中间态先 Number() 得 NaN，直接回到归一化的 min，不加步长。
  const text = String(inputValue.value)
  if (text === '-' || text === '-.') {
    commit(resolveTarget(activeRules.min))
    return
  }
  const current = toNumber(inputValue.value, activeRules)
  // allowNull 的空值按旧版 Number('') = 0 处理，再经过边界归一化。
  const base = Number.isFinite(current) ? current : 0
  const delta = type === 'add' ? activeRules.step : -activeRules.step
  commit(resolveTarget(addStepValue(base, delta, activeRules)))
}

function toRawText(value: unknown): string {
  if (value === undefined || value === null) return ''
  return typeof value === 'string' ? value : String(value)
}

function handleInput(event: unknown) {
  if (effectiveDisabled.value || props.disableInput) return
  const detail = (event as { detail?: { value?: string | number } } | undefined)?.detail
  const raw = toRawText(detail?.value)
  invalidatePending()
  // 立即显示用户输入，保证光标/输入法不被格式化打断；清理与提交放到 nextTick。
  inputValue.value = raw
  const task = ++inputTask
  nextTick(() => {
    if (disposed || task !== inputTask) return
    applyInput(raw)
  })
}

function applyInput(raw: string) {
  if (effectiveDisabled.value || props.disableInput) return
  const activeRules = rules.value
  if (raw === '') {
    inputValue.value = ''
    if (props.immediateChange && activeRules.allowNull) commit({ kind: 'empty' })
    return
  }
  const cleaned = cleanInputValue(raw, activeRules.precision)
  // 中间态只更新显示，不提交；'.'、'-'、'-.'、'1.' 不会被一次输入就强制修正。
  if (isIntermediateValue(raw, activeRules.precision) || isIntermediateValue(cleaned, activeRules.precision)) {
    inputValue.value = cleaned
    return
  }
  inputValue.value = cleaned
  if (props.immediateChange) commit(resolveTarget(cleaned))
}

function handleFocus(event: unknown) {
  if (inputDisabled.value) return
  focused.value = true
  emit('focus', (event as { detail?: unknown } | undefined)?.detail)
}

function handleBlur(event: unknown) {
  if (inputDisabled.value) return
  const detail = (event as { detail?: { value?: string | number } } | undefined)?.detail
  // blur 载荷保持原生原始输入（含中间态），不能替换为校正值。
  const raw = toRawText(detail?.value)
  focused.value = false
  // 失焦即提交原始输入；先作废尚未执行的 nextTick 清理，避免同一次输入重复提交。
  inputTask++
  commit(resolveTarget(raw))
  emit('blur', { value: raw })
  void formItem.validateOnBlur()
}

function handleActionClick(type: InputNumberOperation) {
  // 长按已经按节奏步进过，松手后的合成 click 不再多加一次。
  if (pressTicked) {
    pressTicked = false
    return
  }
  applyStep(type)
}

function clearPressTimer() {
  if (pressTimer === null) return
  clearTimeout(pressTimer)
  pressTimer = null
}

function stopPress() {
  clearPressTimer()
  pressType = null
}

/** 长按重复：到边界/禁用时停止；异步决策未完成时跳过本次但不堆积。 */
function repeatPress(type: InputNumberOperation) {
  pressTimer = null
  if (disposed || pressType !== type) return
  if (isStepDisabled(type)) {
    stopPress()
    return
  }
  pressTicked = true
  applyStep(type)
  pressTimer = setTimeout(() => repeatPress(type), PRESS_INTERVAL)
}

function handleTouchStart(type: InputNumberOperation) {
  // 新手势开始：清掉上一次长按遗留的合成 click 抑制标记。
  pressTicked = false
  stopPress()
  if (!props.longPress || effectiveDisabled.value) return
  pressType = type
  pressTimer = setTimeout(() => {
    pressTimer = null
    if (disposed || pressType !== type) return
    repeatPress(type)
  }, PRESS_DELAY)
}

function handleTouchEnd() {
  clearPressTimer()
  pressType = null
}

function handleTouchCancel() {
  // 移出/系统取消：只停计时器，不产生额外步进；遗留的抑制标记在下次 touchstart 清理。
  stopPress()
}

onBeforeUnmount(() => {
  disposed = true
  invalidatePending()
  inputTask++
  stopPress()
  pressTicked = false
})
</script>

<style lang="scss">
@use './index.scss';
</style>
