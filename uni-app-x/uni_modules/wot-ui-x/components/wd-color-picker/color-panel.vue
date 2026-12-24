<template>
  <view class="wd-color-picker__panel" :style="panelStyle">
    <text v-if="props.title && !props.hideTitle" class="wd-color-picker__title" :style="titleTextStyle">
      {{ props.title }}
    </text>

    <template v-if="props.showCustom">
      <view
        :id="paletteId"
        class="wd-color-picker__palette"
        :style="paletteStyle"
        @click.stop="handleTrackClick('palette', $event)"
        @touchstart.stop="handleTouchStart('palette', $event)"
        @touchmove.stop.prevent="handleTouchMove('palette', $event)"
        @touchend.stop="handleTouchEnd"
        @touchcancel.stop="handleTouchEnd"
        @mousedown.stop="handleMouseDown('palette', $event)"
      >
        <view class="wd-color-picker__palette-white" />
        <view class="wd-color-picker__palette-black" />
        <view class="wd-color-picker__palette-thumb" :style="paletteThumbStyle" />
      </view>

      <view class="wd-color-picker__slider-control">
        <view v-if="showPreviewControl" class="wd-color-picker__preview" :style="previewWrapStyle">
          <view class="wd-color-picker__checkerboard" :style="checkerboardStyle" />
          <view class="wd-color-picker__preview-color" :style="previewColorStyle" />
        </view>

        <view class="wd-color-picker__slider-list">
          <view
            :id="hueId"
            class="wd-color-picker__track wd-color-picker__track--hue"
            @click.stop="handleTrackClick('hue', $event)"
            @touchstart.stop="handleTouchStart('hue', $event)"
            @touchmove.stop.prevent="handleTouchMove('hue', $event)"
            @touchend.stop="handleTouchEnd"
            @touchcancel.stop="handleTouchEnd"
            @mousedown.stop="handleMouseDown('hue', $event)"
          >
            <view class="wd-color-picker__track-fill">
              <view v-for="(bg, index) in HUE_SEGMENTS" :key="index" class="wd-color-picker__hue-segment" :style="`background-image:${bg};`" />
            </view>
            <view class="wd-color-picker__track-thumb" :style="hueThumbStyle" />
          </view>

          <view
            v-if="props.showAlpha"
            :id="alphaId"
            class="wd-color-picker__track wd-color-picker__track--alpha"
            @click.stop="handleTrackClick('alpha', $event)"
            @touchstart.stop="handleTouchStart('alpha', $event)"
            @touchmove.stop.prevent="handleTouchMove('alpha', $event)"
            @touchend.stop="handleTouchEnd"
            @touchcancel.stop="handleTouchEnd"
            @mousedown.stop="handleMouseDown('alpha', $event)"
          >
            <view class="wd-color-picker__track-fill">
              <view class="wd-color-picker__checkerboard" :style="checkerboardStyle" />
              <view class="wd-color-picker__alpha-gradient" :style="alphaGradientStyle" />
            </view>
            <view class="wd-color-picker__track-thumb" :style="alphaThumbStyle" />
          </view>
        </view>
      </view>
    </template>

    <view v-if="showControl" class="wd-color-picker__control">
      <view class="wd-color-picker__input-wrap">
        <view v-if="showInputControl" :class="['wd-color-picker__input-list', showChannelInput ? 'is-multiple' : '']">
          <view v-if="!showChannelInput" class="wd-color-picker__input-item">
            <input
              class="wd-color-picker__input-field"
              type="text"
              :style="inputFieldStyle"
              :value="inputValue"
              :disabled="props.disabled || props.readonly"
              @input="handleHexInput"
              @blur="handleHexConfirm"
              @confirm="handleHexConfirm"
            />
            <text class="wd-color-picker__input-label" :style="inputLabelStyle">{{ hexInputLabel }}</text>
          </view>
          <view v-for="item in channelFields" v-else :key="item.key" class="wd-color-picker__input-item">
            <input
              class="wd-color-picker__input-field"
              :type="item.type"
              :style="inputFieldStyle"
              :value="item.value"
              :disabled="props.disabled || props.readonly"
              @input="(e: unknown) => handleChannelInput(item.key, e)"
              @blur="(e: unknown) => handleChannelConfirm(item.key, e)"
              @confirm="(e: unknown) => handleChannelConfirm(item.key, e)"
            />
            <text class="wd-color-picker__input-label" :style="inputLabelStyle">{{ item.label }}</text>
          </view>
        </view>

        <view
          v-if="showCopyControl"
          :class="['wd-color-picker__copy', props.disabled ? 'is-disabled' : '']"
          :style="copyStyle"
          @click="handleCopyClick"
        >
          <wd-icon name="copy" :size="18" :color="tokens['text-secondary']" />
        </view>

        <view
          v-if="showFormatSwitchControl"
          :class="['wd-color-picker__format-switch', isReadonlyOrDisabled ? 'is-disabled' : '']"
          :style="formatSwitchStyle"
          @click="toggleFormatMenu"
        >
          <text :style="formatSwitchTextStyle">{{ activeFormatLabel }}</text>
        </view>
      </view>

      <!-- Use v-show instead of v-if so closing the menu in the same tick as props.currentFormat changes does not trigger iOS Vapor UNIAPP_DOM v-if/v-for teardown SIGSEGV -->
      <view v-show="showFormatSwitchControl && isFormatMenuOpen" class="wd-color-picker__format-menu">
        <view
          v-for="item in props.formatOptions"
          :key="item"
          :class="['wd-color-picker__format-option', item === props.currentFormat ? 'is-active' : '']"
          :style="getFormatOptionStyle(item === props.currentFormat)"
          @click="handleFormatSelect(item)"
        >
          <text :style="getFormatOptionTextStyle(item === props.currentFormat)">{{ getFormatLabel(item) }}</text>
        </view>
      </view>
    </view>

    <view v-if="showPresetList" class="wd-color-picker__preset-list">
      <view
        v-for="item in normalizedPresets"
        :key="`preset-${item.label}-${item.value}`"
        :class="[
          'wd-color-picker__preset',
          presetShapeClass,
          isPresetActive(item.value) ? 'is-active' : '',
          props.disabled ? 'is-disabled' : '',
          isTransparentColor(item.value) ? 'is-transparent' : ''
        ]"
        :style="getPresetWrapStyle(item.value)"
        @click="handlePresetClick(item)"
      >
        <view v-if="isTransparentColor(item.value)" class="wd-color-picker__checkerboard" :style="checkerboardStyle" />
        <view v-else class="wd-color-picker__preset-fill" :style="`background-color:${item.value};`" />
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch, type PropType } from 'vue'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { useTranslate } from '../../composables/use-translate'
import WdIcon from '../wd-icon/wd-icon.vue'
import {
  clamp,
  colorToHsv,
  formatAlpha,
  getNumericInputValue,
  hslToRgb,
  hsvToCssRgba,
  hsvToRgb,
  hueToHex,
  isRgbFormat,
  isSameColor,
  isTransparentColor,
  normalizePresets,
  parseColor,
  rgbToHsl,
  rgbToHsv,
  round
} from './color'
import {
  createColorPickerId,
  getInputEventValue,
  getPercentFromPoint,
  isValidRect,
  lockPointerEvent,
  readPointerPoint,
  type ColorPickerPoint,
  type ColorPickerPointerEvent,
  type ColorPickerRect
} from './gesture'
import type { ColorPickerFormat, ColorPickerHsv, ColorPickerMode, ColorPickerPreset, ColorPickerPresetInput, ColorPickerShape } from './types'

defineOptions({ name: 'wd-color-picker-panel', styleIsolation: 'isolated' })

type DragTarget = 'palette' | 'hue' | 'alpha'
type ChannelField = {
  key: string
  label: string
  value: string
  type: 'number' | 'digit'
}

interface SelectorQueryNode {
  boundingClientRect: () => SelectorQuery
}
interface SelectorQuery {
  in: (scope: unknown) => SelectorQuery
  select: (selector: string) => SelectorQueryNode
  exec: (done: (rects: unknown) => void) => void
}
interface ClipboardOptions {
  data: string
  showToast?: boolean
  success?: () => void
}
interface ColorPickerHost {
  createSelectorQuery?: () => SelectorQuery
  setClipboardData?: (options: ClipboardOptions) => void
}
declare const uni: ColorPickerHost

const HUE_SEGMENTS = [
  'linear-gradient(to right, #ff0000, #ffff00)',
  'linear-gradient(to right, #ffff00, #00ff00)',
  'linear-gradient(to right, #00ff00, #00ffff)',
  'linear-gradient(to right, #00ffff, #0000ff)',
  'linear-gradient(to right, #0000ff, #ff00ff)',
  'linear-gradient(to right, #ff00ff, #ff0000)'
]

const CLICK_SUPPRESS_WINDOW = 400

const props = defineProps({
  color: {
    type: Object as PropType<ColorPickerHsv>,
    required: true
  },
  outputValue: {
    type: String,
    required: true
  },
  currentFormat: {
    type: String as PropType<ColorPickerFormat>,
    required: true
  },
  formatOptions: {
    type: Array as PropType<ColorPickerFormat[]>,
    required: true
  },
  title: {
    type: String,
    default: ''
  },
  hideTitle: {
    type: Boolean,
    default: false
  },
  mode: {
    type: String as PropType<ColorPickerMode>,
    default: 'advanced'
  },
  presets: {
    type: Array as PropType<ColorPickerPresetInput[]>,
    default: () => []
  },
  presetShape: {
    type: String as PropType<ColorPickerShape>,
    default: 'square'
  },
  showPresets: {
    type: Boolean,
    default: true
  },
  showCustom: {
    type: Boolean,
    default: true
  },
  showAlpha: {
    type: Boolean,
    default: true
  },
  showPreview: {
    type: Boolean,
    default: true
  },
  showInput: {
    type: Boolean,
    default: true
  },
  showCopy: {
    type: Boolean,
    default: true
  },
  showFormatSwitch: {
    type: Boolean,
    default: true
  },
  disabled: {
    type: Boolean,
    default: false
  },
  readonly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits<{
  'update-color': [payload: { color: ColorPickerHsv; custom: boolean }]
  'select-format': [format: ColorPickerFormat]
  copy: [value: string]
}>()

const { tokens } = useGlobalConfig()
const { translate } = useTranslate('colorPicker')
const instance = getCurrentInstance()
const scope = instance?.proxy

const uid = createColorPickerId()
const paletteId = `${uid}-palette`
const hueId = `${uid}-hue`
const alphaId = `${uid}-alpha`

const rects = ref<Record<DragTarget, ColorPickerRect | null>>({
  palette: null,
  hue: null,
  alpha: null
})

const inputValue = ref(props.outputValue)
const channelInputValues = ref<Record<string, string>>({})
const dirtyChannelKeys = new Set<string>()
const isFormatMenuOpen = ref(false)

let activeDragTarget: DragTarget | null = null
let pendingPoint: ColorPickerPoint | null = null
let pointerSession = 0
let disposed = false
let suppressClickUntil = 0
let removeMouseListeners: (() => void) | null = null

const isReadonlyOrDisabled = computed(() => props.disabled || props.readonly)
const isAdvanced = computed(() => props.mode !== 'basic')
const showPreviewControl = computed(() => props.showPreview && isAdvanced.value)
const showInputControl = computed(() => props.showInput && isAdvanced.value)
const showCopyControl = computed(() => props.showCopy && isAdvanced.value)
const showFormatSwitchControl = computed(() => props.showFormatSwitch && isAdvanced.value && props.formatOptions.length > 0)
const showControl = computed(() => showInputControl.value || showCopyControl.value || showFormatSwitchControl.value)
const showChannelInput = computed(() => props.currentFormat !== 'hex' && props.currentFormat !== 'hexa')
const hexInputLabel = computed(() => (props.currentFormat === 'hexa' ? 'HEXA' : 'HEX'))
const presetShapeClass = computed(() => `wd-color-picker__preset--${props.presetShape === 'circle' ? 'circle' : 'square'}`)
const normalizedPresets = computed(() => normalizePresets(props.presets, props.showAlpha))
const showPresetList = computed(() => props.showPresets && normalizedPresets.value.length > 0)
const activeFormatLabel = computed(() => getFormatLabel(props.currentFormat))

const panelStyle = computed(() =>
  styleToString({
    'background-color': tokens.value['filled-oppo'],
    'border-radius': tokens.value['radius-large']
  })
)

const titleTextStyle = computed(() =>
  styleToString({
    color: tokens.value['text-main'],
    'font-size': tokens.value['typography-title-size-main'],
    'font-weight': tokens.value['font-weight-medium'],
    'line-height': tokens.value['typography-title-line-height-size-main']
  })
)

const paletteStyle = computed(() =>
  styleToString({
    'background-color': hueToHex(props.color.h),
    'border-radius': tokens.value['radius-large']
  })
)

const paletteThumbStyle = computed(() =>
  styleToString({
    left: `${clamp(props.color.s, 0, 100)}%`,
    top: `${clamp(100 - props.color.v, 0, 100)}%`,
    'border-color': tokens.value['base-white'],
    'background-color': hsvToCssRgba(props.color, false),
    'box-shadow': '0 1px 6px 0 rgba(0, 0, 0, 0.24)'
  })
)

const hueThumbStyle = computed(() =>
  styleToString({
    left: `${clamp((props.color.h / 360) * 100, 0, 100)}%`,
    'border-color': tokens.value['base-white'],
    'background-color': hueToHex(props.color.h),
    'box-shadow': '0 1px 6px 0 rgba(0, 0, 0, 0.24)'
  })
)

const alphaGradientStyle = computed(() => {
  const rgb = hsvToRgb({ ...props.color, a: 1 })
  return styleToString({
    'background-image': `linear-gradient(to right, rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0), rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 1))`
  })
})

const alphaThumbStyle = computed(() =>
  styleToString({
    left: `${clamp(props.color.a * 100, 0, 100)}%`,
    'border-color': tokens.value['base-white'],
    'background-color': hsvToCssRgba(props.color, true),
    'box-shadow': '0 1px 6px 0 rgba(0, 0, 0, 0.24)'
  })
)

const checkerboardStyle = computed(() =>
  styleToString({
    'background-color': tokens.value['filled-strong']
  })
)

const previewWrapStyle = computed(() =>
  styleToString({
    'border-color': tokens.value['border-light']
  })
)

const previewColorStyle = computed(() =>
  styleToString({
    'background-color': hsvToCssRgba(props.color, props.showAlpha)
  })
)

const inputFieldStyle = computed(() =>
  styleToString({
    color: tokens.value['text-main'],
    'font-size': tokens.value['typography-body-size-main'],
    'background-color': tokens.value['filled-content'],
    'border-color': tokens.value['border-main'],
    'border-radius': tokens.value['radius-main']
  })
)

const inputLabelStyle = computed(() =>
  styleToString({
    color: tokens.value['text-placeholder'],
    'font-size': tokens.value['typography-label-size-main'],
    'line-height': tokens.value['typography-label-line-height-size-main']
  })
)

const copyStyle = computed(() => {
  const style: Record<string, string> = {
    'background-color': tokens.value['filled-content'],
    'border-color': tokens.value['border-main'],
    'border-radius': tokens.value['radius-main']
  }
  if (props.disabled) style.opacity = tokens.value['opacity-disabled']
  return styleToString(style)
})

const formatSwitchStyle = computed(() => {
  const style: Record<string, string> = {
    'background-color': tokens.value['filled-content'],
    'border-color': tokens.value['border-main'],
    'border-radius': tokens.value['radius-main']
  }
  if (isReadonlyOrDisabled.value) style.opacity = tokens.value['opacity-disabled']
  return styleToString(style)
})

const formatSwitchTextStyle = computed(() =>
  styleToString({
    color: tokens.value['text-secondary'],
    'font-size': tokens.value['typography-body-size-main']
  })
)

function getFormatOptionStyle(active: boolean): string {
  return styleToString({
    'background-color': tokens.value['filled-content'],
    'border-color': active ? tokens.value['primary-6'] : tokens.value['border-main'],
    'border-radius': tokens.value['radius-main']
  })
}

function getFormatOptionTextStyle(active: boolean): string {
  return styleToString({
    color: active ? tokens.value['primary-6'] : tokens.value['text-secondary'],
    'font-size': tokens.value['typography-label-size-main'],
    'line-height': tokens.value['typography-label-line-height-size-main']
  })
}

function getPresetWrapStyle(value: string): string {
  const active = isPresetActive(value)
  const style: Record<string, string> = {
    'border-color': active ? tokens.value['primary-6'] : tokens.value['border-light'],
    'border-width': active ? '2px' : '1px'
  }
  if (props.disabled) style.opacity = tokens.value['opacity-disabled']
  return styleToString(style)
}

const channelFields = computed<ChannelField[]>(() => {
  const rgb = hsvToRgb(props.color)
  const hsl = rgbToHsl(rgb)

  if (isRgbFormat(props.currentFormat)) {
    const fields: ChannelField[] = [buildChannelField('r', 'R', rgb.r), buildChannelField('g', 'G', rgb.g), buildChannelField('b', 'B', rgb.b)]
    if (props.currentFormat === 'rgba') fields.push(buildChannelField('a', 'A', formatAlpha(props.color.a)))
    return fields
  }

  const fields: ChannelField[] = [buildChannelField('h', 'H', hsl.h), buildChannelField('s', 'S', hsl.s), buildChannelField('l', 'L', hsl.l)]
  if (props.currentFormat === 'hsla') fields.push(buildChannelField('a', 'A', formatAlpha(props.color.a)))
  return fields
})

watch(
  () => [props.outputValue, props.currentFormat, props.color.h, props.color.s, props.color.v, props.color.a],
  () => {
    inputValue.value = props.outputValue
    syncChannelInputValues()
  },
  { immediate: true }
)

watch(isReadonlyOrDisabled, (blocked) => {
  if (blocked) {
    isFormatMenuOpen.value = false
    activeDragTarget = null
    pendingPoint = null
    pointerSession += 1
    cleanupMouseListeners()
  }
})

onMounted(() => {
  updateRect()
})

onBeforeUnmount(() => {
  disposed = true
  activeDragTarget = null
  pendingPoint = null
  pointerSession += 1
  cleanupMouseListeners()
})

function getFormatLabel(format: ColorPickerFormat): string {
  return translate(format)
}

function buildChannelField(key: string, label: string, fallbackValue: string | number): ChannelField {
  const isAlpha = key === 'a'
  return {
    key,
    label,
    value: channelInputValues.value[key] ?? String(fallbackValue),
    type: isAlpha ? 'digit' : 'number'
  }
}

function syncChannelInputValues() {
  dirtyChannelKeys.clear()
  const rgb = hsvToRgb(props.color)
  const hsl = rgbToHsl(rgb)
  const alpha = formatAlpha(props.color.a)

  if (isRgbFormat(props.currentFormat)) {
    channelInputValues.value = {
      r: String(rgb.r),
      g: String(rgb.g),
      b: String(rgb.b),
      a: alpha
    }
    return
  }

  channelInputValues.value = {
    h: String(Math.round(hsl.h)),
    s: String(Math.round(hsl.s)),
    l: String(Math.round(hsl.l)),
    a: alpha
  }
}

function isPresetActive(value: string): boolean {
  return isSameColor(props.outputValue, value, !props.showAlpha)
}

function handlePresetClick(item: ColorPickerPreset) {
  if (isReadonlyOrDisabled.value) return
  const next = colorToHsv(item.value, props.color, props.color.h)
  emit('update-color', { color: next, custom: false })
}

function hasInputEventValue(event: unknown): boolean {
  if (!event || typeof event !== 'object') return false
  const e = event as { detail?: { value?: unknown }; target?: { value?: unknown } }
  return e.detail?.value !== undefined || e.target?.value !== undefined
}

function restoreHexInput(dirtyValue?: string) {
  if (dirtyValue !== undefined && dirtyValue !== props.outputValue) {
    inputValue.value = dirtyValue
    nextTick(() => {
      if (!disposed) inputValue.value = props.outputValue
    })
    return
  }
  inputValue.value = props.outputValue
}

function handleHexInput(event: unknown) {
  inputValue.value = getInputEventValue(event)
}

function handleHexConfirm(event?: unknown) {
  const raw = hasInputEventValue(event) ? getInputEventValue(event) : inputValue.value
  if (isReadonlyOrDisabled.value) {
    restoreHexInput(raw)
    return
  }
  const parsed = parseColor(raw)
  if (!parsed) {
    restoreHexInput(raw)
    return
  }
  const next = rgbToHsv(parsed, props.color.h)
  emit('update-color', { color: next, custom: true })
  nextTick(() => {
    if (!disposed) inputValue.value = props.outputValue
  })
}

function handleChannelInput(key: string, event: unknown) {
  dirtyChannelKeys.add(key)
  channelInputValues.value = {
    ...channelInputValues.value,
    [key]: getNumericInputValue(key, getInputEventValue(event))
  }
}

function handleChannelConfirm(confirmKey?: string, event?: unknown) {
  if (confirmKey && hasInputEventValue(event)) {
    const eventVal = getNumericInputValue(confirmKey, getInputEventValue(event))
    if (eventVal !== channelInputValues.value[confirmKey]) {
      dirtyChannelKeys.add(confirmKey)
      channelInputValues.value = {
        ...channelInputValues.value,
        [confirmKey]: eventVal
      }
    }
  }

  if (dirtyChannelKeys.size === 0) return

  if (isReadonlyOrDisabled.value) {
    dirtyChannelKeys.clear()
    nextTick(() => {
      if (!disposed) syncChannelInputValues()
    })
    return
  }

  const readNumber = (key: string): number | null => {
    const raw = channelInputValues.value[key]
    if (raw === undefined || raw.trim() === '') return null
    const parsed = Number(raw)
    return Number.isFinite(parsed) ? parsed : null
  }

  const hasAlphaChannel = props.currentFormat === 'rgba' || props.currentFormat === 'hsla'
  const rawAlpha = readNumber('a')
  if (hasAlphaChannel && dirtyChannelKeys.has('a') && rawAlpha === null) {
    dirtyChannelKeys.clear()
    nextTick(() => {
      if (!disposed) syncChannelInputValues()
    })
    return
  }
  const alpha = hasAlphaChannel && dirtyChannelKeys.has('a') && rawAlpha !== null ? clamp(rawAlpha, 0, 1) : props.color.a

  const currentRgb = hsvToRgb(props.color)

  if (isRgbFormat(props.currentFormat)) {
    const r = dirtyChannelKeys.has('r') ? readNumber('r') : currentRgb.r
    const g = dirtyChannelKeys.has('g') ? readNumber('g') : currentRgb.g
    const b = dirtyChannelKeys.has('b') ? readNumber('b') : currentRgb.b
    if (r === null || g === null || b === null) {
      dirtyChannelKeys.clear()
      nextTick(() => {
        if (!disposed) syncChannelInputValues()
      })
      return
    }
    dirtyChannelKeys.clear()
    emit('update-color', {
      color: rgbToHsv(
        {
          r: clamp(Math.round(r), 0, 255),
          g: clamp(Math.round(g), 0, 255),
          b: clamp(Math.round(b), 0, 255),
          a: alpha
        },
        props.color.h
      ),
      custom: true
    })
    nextTick(() => {
      if (!disposed) syncChannelInputValues()
    })
    return
  }

  const currentHsl = rgbToHsl(currentRgb)
  const h = dirtyChannelKeys.has('h') ? readNumber('h') : currentHsl.h
  const s = dirtyChannelKeys.has('s') ? readNumber('s') : currentHsl.s
  const l = dirtyChannelKeys.has('l') ? readNumber('l') : currentHsl.l
  if (h === null || s === null || l === null) {
    dirtyChannelKeys.clear()
    nextTick(() => {
      if (!disposed) syncChannelInputValues()
    })
    return
  }

  dirtyChannelKeys.clear()
  emit('update-color', {
    color: rgbToHsv(
      hslToRgb({
        h: clamp(h, 0, 360),
        s: clamp(s, 0, 100),
        l: clamp(l, 0, 100),
        a: alpha
      }),
      props.color.h
    ),
    custom: true
  })
  nextTick(() => {
    if (!disposed) syncChannelInputValues()
  })
}

function toggleFormatMenu() {
  if (isReadonlyOrDisabled.value) return
  if (props.formatOptions.length <= 1) return
  isFormatMenuOpen.value = !isFormatMenuOpen.value
}

function handleFormatSelect(format: ColorPickerFormat) {
  isFormatMenuOpen.value = false
  if (isReadonlyOrDisabled.value) return
  emit('select-format', format)
}

function handleCopyClick() {
  if (props.disabled) return
  const snapshot = props.outputValue
  if (typeof uni !== 'undefined' && typeof uni.setClipboardData === 'function') {
    uni.setClipboardData({
      data: snapshot,
      showToast: false,
      success: () => {
        if (!disposed) emit('copy', snapshot)
      }
    })
  }
}

function getSelector(target: DragTarget): string {
  if (target === 'palette') return `#${paletteId}`
  if (target === 'hue') return `#${hueId}`
  return `#${alphaId}`
}

function queryNodeRect(selector: string): Promise<ColorPickerRect | null> {
  return new Promise((resolve) => {
    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function') {
      if (typeof document !== 'undefined') {
        const el = document.getElementById(selector.replace(/^#/, ''))
        if (el) {
          const domRect = el.getBoundingClientRect()
          const rect: ColorPickerRect = {
            left: domRect.left,
            top: domRect.top,
            width: domRect.width,
            height: domRect.height
          }
          resolve(isValidRect(rect) ? rect : null)
          return
        }
      }
      resolve(null)
      return
    }

    let settled = false
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        resolve(null)
      }
    }, 500)

    try {
      let query = uni.createSelectorQuery()
      if (scope && typeof query.in === 'function') {
        query = query.in(scope)
      }
      query
        .select(selector)
        .boundingClientRect()
        .exec((result: unknown) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          const raw = Array.isArray(result) ? result[0] : result
          if (!raw || typeof raw !== 'object') {
            resolve(null)
            return
          }
          const info = raw as { left?: unknown; top?: unknown; width?: unknown; height?: unknown }
          const rect: ColorPickerRect = {
            left: Number(info.left),
            top: Number(info.top),
            width: Number(info.width),
            height: Number(info.height)
          }
          resolve(isValidRect(rect) ? rect : null)
        })
    } catch {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        resolve(null)
      }
    }
  })
}

async function measureTarget(target: DragTarget): Promise<ColorPickerRect | null> {
  const rect = await queryNodeRect(getSelector(target))
  if (rect) {
    rects.value[target] = rect
    return rect
  }
  return rects.value[target]
}

async function updateRect() {
  const tasks: Promise<ColorPickerRect | null>[] = []
  if (props.showCustom) {
    tasks.push(measureTarget('palette'), measureTarget('hue'))
    if (props.showAlpha) tasks.push(measureTarget('alpha'))
  }
  await Promise.all(tasks)
}

function applyPointer(target: DragTarget, event: ColorPickerPointerEvent) {
  const rect = rects.value[target]
  const point = readPointerPoint(event)
  if (!rect || !point) return

  if (target === 'palette') {
    const s = getPercentFromPoint(point, rect, false)
    const yPercent = getPercentFromPoint(point, rect, true)
    if (s === null || yPercent === null) return
    emit('update-color', {
      color: { ...props.color, s: round(s, 2), v: round(100 - yPercent, 2) },
      custom: true
    })
    return
  }

  const percent = getPercentFromPoint(point, rect, false)
  if (percent === null) return

  if (target === 'hue') {
    emit('update-color', {
      color: { ...props.color, h: round((percent / 100) * 360, 2) },
      custom: true
    })
    return
  }

  emit('update-color', {
    color: { ...props.color, a: round(percent / 100, 2) },
    custom: true
  })
}

async function handleTrackClick(target: DragTarget, event: ColorPickerPointerEvent) {
  if (isReadonlyOrDisabled.value) return
  if (Date.now() < suppressClickUntil) return
  const point = readPointerPoint(event)
  if (!point) return
  const ticket = ++pointerSession
  await measureTarget(target)
  if (disposed || ticket !== pointerSession || isReadonlyOrDisabled.value) return
  applyPointer(target, { clientX: point.x, clientY: point.y })
}

async function handleTouchStart(target: DragTarget, event: ColorPickerPointerEvent) {
  if (isReadonlyOrDisabled.value) return
  suppressClickUntil = Date.now() + CLICK_SUPPRESS_WINDOW
  activeDragTarget = target
  const point = readPointerPoint(event)
  pendingPoint = point
  const ticket = ++pointerSession
  await measureTarget(target)
  if (disposed || ticket !== pointerSession || activeDragTarget !== target || isReadonlyOrDisabled.value) return
  const latest = pendingPoint ?? point
  if (latest) applyPointer(target, { clientX: latest.x, clientY: latest.y })
}

function handleTouchMove(target: DragTarget, event: ColorPickerPointerEvent) {
  if (isReadonlyOrDisabled.value) return
  if (activeDragTarget !== target) return
  lockPointerEvent(event)
  const point = readPointerPoint(event)
  if (point) pendingPoint = point
  if (rects.value[target]) {
    pointerSession += 1
    applyPointer(target, event)
  }
}

function handleTouchEnd() {
  activeDragTarget = null
  pendingPoint = null
  pointerSession += 1
}

function cleanupMouseListeners() {
  if (removeMouseListeners) {
    removeMouseListeners()
    removeMouseListeners = null
  }
}

async function handleMouseDown(target: DragTarget, event: ColorPickerPointerEvent) {
  if (isReadonlyOrDisabled.value) return
  if (Date.now() < suppressClickUntil) return
  lockPointerEvent(event)
  activeDragTarget = target
  const initialPoint = readPointerPoint(event)
  pendingPoint = initialPoint
  const ticket = ++pointerSession

  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    cleanupMouseListeners()
    const onMouseMove = (moveEvent: MouseEvent) => {
      if (disposed || activeDragTarget !== target || isReadonlyOrDisabled.value) {
        activeDragTarget = null
        pendingPoint = null
        cleanupMouseListeners()
        return
      }
      const movePoint = readPointerPoint(moveEvent as unknown as ColorPickerPointerEvent)
      if (movePoint) pendingPoint = movePoint
      if (rects.value[target]) {
        pointerSession += 1
        applyPointer(target, moveEvent as unknown as ColorPickerPointerEvent)
      }
    }
    const onMouseUp = () => {
      activeDragTarget = null
      pendingPoint = null
      pointerSession += 1
      suppressClickUntil = Date.now() + 100
      cleanupMouseListeners()
    }

    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
    removeMouseListeners = () => {
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
    }
  }

  await measureTarget(target)
  if (disposed || ticket !== pointerSession || activeDragTarget !== target || isReadonlyOrDisabled.value) return
  const latest = pendingPoint ?? initialPoint
  if (latest) applyPointer(target, { clientX: latest.x, clientY: latest.y })
}

defineExpose({
  updateRect
})
</script>

<style lang="scss">
@use './index.scss';
</style>
