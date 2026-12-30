<template>
  <wd-popup
    :model-value="props.visible"
    :close-on-click-modal="false"
    position="bottom"
    :z-index="props.zIndex"
    :modal="props.hideOnClickOutside"
    :modal-style="modalStyle"
    :lock-scroll="props.lockScroll"
    :root-portal="props.rootPortal"
    @click-modal="handleClose"
  >
    <view :class="['wd-keyboard', props.customClass, backgroundClass]" :style="rootStyle">
      <!-- 按键文字色跨组件传给 wd-key（与原生 placeholder-style 同理）：0×0 探针读回 CSS，未验收平台用回退值。 -->
      <WotStyleResolver
        v-if="resolveKeyTextColor"
        :key="keyTextRevision"
        :class="['wd-keyboard__key-text', 'wd-keyboard__key-text--color']"
        :revision="keyTextRevision"
        :properties="['color']"
        @resolved="onKeyTextResolved"
      />
      <WotStyleResolver
        v-if="hasCloseKey && resolveKeyPrimaryColor"
        :key="keyPrimaryRevision"
        :class="['wd-keyboard__key-text', 'wd-keyboard__key-text--primary-color']"
        :revision="keyPrimaryRevision"
        :properties="['color']"
        @resolved="onKeyPrimaryResolved"
      />
      <view v-if="showHeader" :class="['wd-keyboard__header', headerClass]" :style="headerStyle">
        <view v-if="showCancel" class="wd-keyboard__header-side wd-keyboard__header-side--left">
          <!-- #ifdef WEB -->
          <view
            class="wd-keyboard__cancel"
            :style="cancelStyle"
            role="button"
            tabindex="0"
            :aria-label="props.cancelText"
            @touchstart="handleCancelPressStart"
            @touchend="handleCancelPressEnd"
            @touchcancel="handleCancelPressEnd"
            @click="handleClose"
            @keydown="(event: any) => handleCancelKeydown(event)"
          >
            <text class="wd-keyboard__header-label" :style="cancelTextStyle">{{ props.cancelText }}</text>
          </view>
          <!-- #endif -->
          <!-- #ifndef WEB -->
          <view
            class="wd-keyboard__cancel"
            :style="cancelStyle"
            @touchstart="handleCancelPressStart"
            @touchend="handleCancelPressEnd"
            @touchcancel="handleCancelPressEnd"
            @click="handleClose"
          >
            <text class="wd-keyboard__header-label" :style="cancelTextStyle">{{ props.cancelText }}</text>
          </view>
          <!-- #endif -->
        </view>
        <view v-if="showTitle" :class="showCancel ? 'wd-keyboard__title-area wd-keyboard__title-area--with-cancel' : 'wd-keyboard__title-area'">
          <slot name="title">
            <text :class="[titleClass, showCancel ? 'wd-keyboard__header-label' : '']" :style="titleStyle">{{ props.title }}</text>
          </slot>
        </view>
        <view :class="showCancel ? 'wd-keyboard__header-side wd-keyboard__header-side--right' : 'wd-keyboard__header-side--legacy'">
          <view
            v-if="showClose"
            :class="[closeClass, showCancel ? 'wd-keyboard__header-action--bounded' : '']"
            :style="closeStyle"
            @touchstart="closePressed = true"
            @touchend="closePressed = false"
            @touchcancel="closePressed = false"
            @click="handleClose"
          >
            <text :class="[closeTextClass, showCancel ? 'wd-keyboard__header-label' : '']" :style="closeTextStyle">
              {{ props.closeText }}
            </text>
          </view>
        </view>
      </view>

      <view v-if="props.mode !== 'car'" :class="['wd-keyboard__body', bodyClass]" :style="bodyStyle">
        <view class="wd-keyboard__keys" :style="keysStyle">
          <wot-keyboard-key
            class="wd-keyboard__key-output"
            v-for="key in keys"
            :key="key.id"
            :text="key.text"
            :type="key.type"
            :wider="key.wider"
            :color="key.type === 'close' ? keyPrimaryColor : keyTextColor"
            @press="handlePress"
          />
        </view>
        <view v-if="props.mode === 'custom'" class="wd-keyboard__sidebar" :style="sidebarStyle">
          <wot-keyboard-key
            class="wd-keyboard__key-output"
            v-if="props.showDeleteKey"
            large
            :text="props.deleteText"
            type="delete"
            :color="keyTextColor"
            @press="handlePress"
          />
          <wot-keyboard-key
            class="wd-keyboard__key-output"
            large
            :text="props.closeText"
            type="close"
            :loading="props.closeButtonLoading"
            :color="keyPrimaryColor"
            @press="handlePress"
          />
        </view>
      </view>

      <view v-else :class="['wd-keyboard__body', bodyClass]" :style="bodyStyle">
        <view class="wd-keyboard__car-keys" :style="carKeysStyle">
          <wot-keyboard-key
            class="wd-keyboard__key-output"
            v-for="key in keys"
            :key="key.id"
            :text="key.text"
            :type="key.type"
            :wider="key.wider"
            :is-car="true"
            :color="keyTextColor"
            @press="handlePress"
          />
        </view>
      </view>
    </view>
  </wd-popup>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import WdPopup from '../wd-popup/wd-popup.vue'
import WotKeyboardKey from './key/wd-key.vue'
import { keyboardProps, type CarKeyboardLang, type KeyboardKey, type KeyboardKeyType } from './types'
import { CAR_KEYBOARD_AREAS, CAR_KEYBOARD_KEYS } from './constants'
import { readKeyboardBottomInset, subscribeKeyboardResize } from './safe-area'
import { styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { componentBackground, componentBoxSides } from '../../styles/theme'
import { useComponentTheme } from '../../styles/theme-role'
import { keyboardTheme } from './theme.generated'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'

defineOptions({ name: 'wd-keyboard', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(keyboardProps)
const emit = defineEmits<{
  'update:visible': [value: boolean]
  input: [text: string | number]
  close: []
  delete: []
  'update:modelValue': [value: string]
  'update:carLang': [value: CarKeyboardLang]
}>()

const slots = useSlots()
const { tokens: themeTokens } = useGlobalConfig()
const theme = useComponentTheme(keyboardTheme)
/**
 * 按键文字色：wd-key 的 color prop 不是系统原生参数，终点是文字 CSS color。
 * CSS 已接管时由探针从按键文字落点的计算值读回，未验收平台仍是当前主题值。
 */
const keyTextRevision = computed(() => JSON.stringify([themeTokens.value['keyboard-color']]))
const {
  enabled: resolveKeyTextColor,
  value: keyTextColor,
  onResolved: onKeyTextResolved
} = useResolvedStyleProperty(
  'color',
  keyTextRevision,
  computed(() => themeTokens.value['keyboard-color']),
  computed(() => theme.enabled('color').value)
)
/** 关闭键（含其加载指示器）固定使用主色令牌；没有关闭键时不建立读取。 */
const hasCloseKey = computed(() => props.mode === 'custom')
const keyPrimaryRevision = computed(() => (hasCloseKey.value ? JSON.stringify([themeTokens.value['keyboard-key-primary-color']]) : ''))
const {
  enabled: resolveKeyPrimaryColor,
  value: keyPrimaryColor,
  onResolved: onKeyPrimaryResolved
} = useResolvedStyleProperty(
  'color',
  keyPrimaryRevision,
  computed(() => themeTokens.value['keyboard-key-primary-color']),
  computed(() => theme.enabled('key-text-primary-color').value)
)

/** 未受控时的语言值；受控只读 props.carLang，自动切换也只写内部值。 */
const internalLang = ref<CarKeyboardLang>('zh')
const effectiveLang = computed<CarKeyboardLang>(() => (props.carLang ? props.carLang : internalLang.value))

const viewportBottom = ref(0)
const bottomInset = computed(() => (props.safeAreaInsetBottom ? viewportBottom.value : 0))
let stopResize: (() => void) | undefined

function syncViewport() {
  viewportBottom.value = readKeyboardBottomInset()
}

onMounted(() => {
  syncViewport()
  stopResize = subscribeKeyboardResize(syncViewport)
})

onBeforeUnmount(() => {
  stopResize?.()
  stopResize = undefined
})

watch(
  () => props.visible,
  (value) => {
    if (value) syncViewport()
  }
)

const showClose = computed(() => !!props.closeText && (props.mode === 'default' || props.mode === 'car'))
const showCancel = computed(() => !!props.cancelText)
const showTitle = computed(() => !!props.title || !!slots.title)
const showHeader = computed(() => showTitle.value || showClose.value || showCancel.value)
// 遮罩仍承接点击；透明背景不会被 Overlay 的原生 opacity 进场动画覆盖。
const modalStyle = computed(() => (props.modal ? '' : 'background-color:transparent;'))

/**
 * 随机只打乱 1-9；0 与删除键固定。每次 computed 重算只在依赖变化时发生，按键修改
 * modelValue 不会重洗。Math.random 不是加密随机，仅用于降低窥屏顺序。
 */
function shuffleArray<T>(arr: T[]): T[] {
  const newArr = [...arr]
  for (let i = newArr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[newArr[i], newArr[j]] = [newArr[j], newArr[i]]
  }
  return newArr
}

function genBasicKeys(): KeyboardKey[] {
  const keys = Array.from({ length: 9 }, (_, index) => ({ id: `digit-${index + 1}`, text: index + 1 }))
  return props.randomKeyOrder ? shuffleArray(keys) : keys
}

function genDefaultKeys(): KeyboardKey[] {
  return [
    ...genBasicKeys(),
    { id: 'extra-0', text: props.extraKey as string, type: 'extra' },
    { id: 'digit-0', text: 0 },
    {
      id: 'delete',
      text: props.showDeleteKey ? props.deleteText : '',
      type: props.showDeleteKey ? 'delete' : ''
    }
  ]
}

function genCustomKeys(): KeyboardKey[] {
  const keys = genBasicKeys()
  const extraKeys = Array.isArray(props.extraKey) ? props.extraKey : [props.extraKey]
  if (extraKeys.length === 1) {
    keys.push({ id: 'digit-0', text: 0, wider: true }, { id: 'extra-0', text: extraKeys[0], type: 'extra' })
  } else if (extraKeys.length === 2) {
    keys.push({ id: 'extra-0', text: extraKeys[0], type: 'extra' }, { id: 'digit-0', text: 0 }, { id: 'extra-1', text: extraKeys[1], type: 'extra' })
  }
  return keys
}

function splitCarKeys(): [KeyboardKey[], KeyboardKey[]] {
  const zh = effectiveLang.value === 'zh'
  const keys: KeyboardKey[] = zh
    ? CAR_KEYBOARD_AREAS.map((text, index) => ({ id: `car-area-${index}`, text }))
    : CAR_KEYBOARD_KEYS.map((text, index) => ({ id: `car-key-${index}`, text }))
  return [keys.slice(0, 30), keys.slice(30)]
}

function genCarKeys(): KeyboardKey[] {
  const [keys, remainKeys] = splitCarKeys()
  return [
    ...keys,
    { id: 'car-lang', text: effectiveLang.value === 'zh' ? 'ABC' : '省份', type: 'extra', wider: true },
    ...remainKeys,
    { id: 'car-delete', text: props.deleteText, type: 'delete', wider: true }
  ]
}

const keys = computed<KeyboardKey[]>(() => {
  if (props.mode === 'car') return genCarKeys()
  return props.mode === 'custom' ? genCustomKeys() : genDefaultKeys()
})

function handleClose() {
  emit('close')
  emit('update:visible', false)
}

const cancelPressed = ref(false)

function handleCancelPressStart() {
  cancelPressed.value = true
}

function handleCancelPressEnd() {
  cancelPressed.value = false
}

// #ifdef WEB
/**
 * Web 取消入口的键盘激活：沿用按钮语义，只响应无修饰键的单次 Enter/Space。
 */
function handleCancelKeydown(event: KeyboardEvent) {
  if (
    event.repeat ||
    event.isComposing ||
    event.keyCode === 229 ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    (event.key !== 'Enter' && event.key !== ' ' && event.key !== 'Space' && event.key !== 'Spacebar')
  ) {
    return
  }
  event.preventDefault()
  event.stopPropagation()
  handleClose()
}
// #endif

/**
 * 旧版事件顺序：input → update:modelValue，delete → update:modelValue，close →
 * update:visible(false)。长度判断在追加前进行，因此 maxlength 是软上限：'00' 等额外键
 * 仍可能让最终值超过一位。保持该语义，不静默改 payload。
 */
function handlePress(text: string | number, type: KeyboardKeyType) {
  if (type === 'extra') {
    if (text === '') {
      handleClose()
      return
    }
    if (text === 'ABC' || text === '省份') {
      const nextLang: CarKeyboardLang = effectiveLang.value === 'zh' ? 'en' : 'zh'
      if (props.carLang) {
        emit('update:carLang', nextLang)
      } else {
        internalLang.value = nextLang
      }
      return
    }
  }

  const value = props.modelValue
  if (type === 'delete') {
    emit('delete')
    const newValue = value.slice(0, value.length - 1)
    emit('update:modelValue', newValue)
    if (props.mode === 'car' && newValue.length === 0 && props.autoSwitchLang) {
      internalLang.value = 'zh'
    }
  } else if (type === 'close') {
    handleClose()
  } else if (value.length < +props.maxlength) {
    emit('input', text)
    const newValue = value + text
    emit('update:modelValue', newValue)
    if (props.mode === 'car' && newValue.length === 1 && props.autoSwitchLang) {
      // 输入第一位（省份）后，自动切换到英文。
      internalLang.value = 'en'
    }
  }
}

const closePressed = ref(false)
const backgroundClass = computed(() => theme.class('bg', { explicit: props.customStyle }).value)

const rootStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(themeTokens.value, 'keyboard-bg')
  const background = roleBackground['background-color']
    ? legacyBackground.startsWith('var(')
      ? { 'background-color': legacyBackground }
      : roleBackground
    : {}
  return (
    styleToString({
      ...background,
      'padding-bottom': `${bottomInset.value}px`
    }) + props.customStyle
  )
})
const headerClass = computed(() => [
  'wd-keyboard__header',
  showCancel.value ? 'wd-keyboard__header--with-cancel' : '',
  theme.class('header-height').value,
  theme.class('header-color').value,
  theme.class('header-font-size').value
])
const headerStyle = computed(() =>
  styleToString({
    ...theme.style('header-height').value,
    ...theme.style('header-color').value,
    ...theme.style('header-font-size').value
  })
)
const titleClass = computed(() => ['wd-keyboard__title', theme.class('title-color').value, theme.class('title-font-size').value])
const titleStyle = computed(() =>
  styleToString({
    ...theme.style('title-color').value,
    ...theme.style('title-font-size').value
  })
)
const closeClass = computed(() => [
  'wd-keyboard__close',
  theme.class('close-padding').value,
  theme.class('close-color').value,
  theme.class('close-font-size').value,
  ...(closePressed.value ? [theme.class('close-opacity-hover').value] : [])
])
const closeStyle = computed(() =>
  styleToString({
    ...theme.style('close-padding').value,
    ...theme.style('close-color').value,
    ...theme.style('close-font-size').value,
    ...(closePressed.value ? theme.style('close-opacity-hover').value : { opacity: '1' })
  })
)
const closeTextClass = computed(() => ['wd-keyboard__close-text', theme.class('close-text-color').value, theme.class('close-text-font-size').value])
const closeTextStyle = computed(() =>
  styleToString({
    ...theme.style('close-text-color').value,
    ...theme.style('close-text-font-size').value
  })
)
const cancelTextTheme = computed(() => ({
  color: themeTokens.value['keyboard-close-color'],
  'font-size': themeTokens.value['keyboard-close-font-size']
}))
const cancelTextStyle = computed(() => styleToString(cancelTextTheme.value))
const cancelStyle = computed(() =>
  styleToString({
    ...componentBoxSides(themeTokens.value['keyboard-close-padding'], 'padding'),
    ...cancelTextTheme.value,
    opacity: cancelPressed.value ? themeTokens.value['keyboard-close-opacity-hover'] : '1'
  })
)
const bodyClass = computed(() => [
  'wd-keyboard__body',
  theme.class('body-padding-left').value,
  // 有标题时顶部留白固定为 0，不再消费键盘内边距。
  ...(showHeader.value ? [] : [theme.class('body-padding-top').value])
])
const bodyStyle = computed(() =>
  styleToString({
    ...theme.style('body-padding-left').value,
    ...(showHeader.value ? { 'padding-top': '0px' } : theme.style('body-padding-top').value)
  })
)
const keysStyle = computed(() => 'flex:3;min-width:0px;')
const sidebarStyle = computed(() => 'flex:1;min-width:0px;')
const carKeysStyle = computed(() => 'flex:10;width:100%;min-width:0px;')
</script>

<style lang="scss">
@use './index.scss';
</style>
