<template>
  <wd-popup
    v-model="show"
    position="bottom"
    :z-index="zIndex"
    :safe-area-inset-bottom="safeAreaInsetBottom"
    :modal-style="modal ? '' : 'opacity: 0;'"
    :modal="hideOnClickOutside"
    :lockScroll="lockScroll"
    :root-portal="rootPortal"
    @click-modal="handleClose"
  >
    <view :class="`wd-keyboard ${customClass}`" :style="customStyle">
      <view class="wd-keyboard__header" :class="{ 'wd-keyboard__header--with-cancel': showCancel }" v-if="showHeader">
        <view class="wd-keyboard__header-side wd-keyboard__header-side-left">
          <!-- #ifdef H5 -->
          <view
            v-if="showCancel"
            class="wd-keyboard__cancel"
            role="button"
            tabindex="0"
            :aria-label="cancelText"
            hover-class="wd-keyboard__cancel--hover"
            @click="handleClose"
            @keydown="(event: any) => handleCancelKeydown(event)"
          >
            <text class="wd-keyboard__header-label">{{ cancelText }}</text>
          </view>
          <!-- #endif -->
          <!-- #ifndef H5 -->
          <view v-if="showCancel" class="wd-keyboard__cancel" hover-class="wd-keyboard__cancel--hover" @click="handleClose">
            <text class="wd-keyboard__header-label">{{ cancelText }}</text>
          </view>
          <!-- #endif -->
        </view>
        <view class="wd-keyboard__title-area" v-if="showTitle">
          <slot name="title">
            <text class="wd-keyboard__title">{{ title }}</text>
          </slot>
        </view>
        <view class="wd-keyboard__header-side wd-keyboard__header-side-right">
          <view class="wd-keyboard__close" hover-class="wd-keyboard__close--hover" v-if="showClose" @click="handleClose">
            <text class="wd-keyboard__header-label">{{ closeText }}</text>
          </view>
        </view>
      </view>
      <template v-if="mode !== 'car'">
        <view class="wd-keyboard__body">
          <view class="wd-keyboard__keys">
            <wd-key v-for="key in keys" :key="key.text" :text="key.text" :type="key.type" :wider="key.wider" @press="handlePress"></wd-key>
          </view>
          <view class="wd-keyboard__sidebar" v-if="mode === 'custom'">
            <wd-key v-if="showDeleteKey" large :text="deleteText" type="delete" @press="handlePress"></wd-key>
            <wd-key large :text="closeText" type="close" :loading="closeButtonLoading" @press="handlePress"></wd-key>
          </view>
        </view>
      </template>
      <template v-if="mode === 'car'">
        <view class="wd-keyboard__body">
          <view class="wd-keyboard__car-keys">
            <wd-key v-for="key in keys" :key="key.text" :text="key.text" :type="key.type" :wider="key.wider" is-car @press="handlePress"></wd-key>
          </view>
        </view>
      </template>
    </view>
  </wd-popup>
</template>
<script lang="ts">
export default {
  name: 'wd-keyboard',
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
import { computed, ref, watch, useSlots } from 'vue'
import wdPopup from '../wd-popup/wd-popup.vue'
import WdKey from './key/index.vue'
import { keyboardProps, type Key, type CarKeyboardLang } from './types'
import type { NumberKeyType } from './key/types'
import { CAR_KEYBOARD_AREAS, CAR_KEYBOARD_KEYS } from './constants'

const props = defineProps(keyboardProps)
const emit = defineEmits(['update:visible', 'input', 'close', 'delete', 'update:modelValue', 'update:carLang'])
const slots = useSlots()

const show = ref(props.visible)
watch(
  () => props.visible,
  (newValue) => {
    show.value = newValue
  }
)

const carLang = ref<CarKeyboardLang>('zh')
const carKeyboardLang = computed({
  get: () => (props.carLang ? props.carLang : carLang.value),
  set: (value: CarKeyboardLang) => {
    carLang.value = value
  }
})

const keys = computed(() => (props.mode !== 'car' ? (props.mode === 'custom' ? genCustomKeys() : genDefaultKeys()) : genCarKeys()))

const showClose = computed(() => {
  return props.closeText && (props.mode === 'default' || props.mode === 'car')
})

const showCancel = computed(() => {
  return !!props.cancelText
})

const showTitle = computed(() => {
  return !!props.title || !!slots.title
})

const showHeader = computed(() => {
  return showTitle.value || showClose.value || showCancel.value
})

/**
 * 随机打乱数组的顺序
 * @param {T[]} arr 要打乱顺序的数组
 * @returns {T[]} 打乱顺序后的数组
 */
function shuffleArray<T>(arr: T[]): T[] {
  const newArr = [...arr]
  for (let i = newArr.length - 1; i > 0; i--) {
    // 生成一个随机索引 j，范围是 [0, i]
    const j = Math.floor(Math.random() * (i + 1))

    // 交换索引 i 和 j 处的元素
    ;[newArr[i], newArr[j]] = [newArr[j], newArr[i]]
  }
  return newArr
}

/**
 * 生成基础按键（1-9）
 * @returns {Key[]} 基础按键数组
 */
function genBasicKeys(): Key[] {
  const keys = Array.from({ length: 9 }, (_, i) => ({ text: i + 1 }))

  // 如果需要随机顺序，则调用 shuffleArray 方法打乱数组顺序
  return props.randomKeyOrder ? shuffleArray(keys) : keys
}

/**
 * 生成默认键盘按键
 * @returns {Key[]} 默认键盘按键数组
 */
function genDefaultKeys(): Key[] {
  return [
    ...genBasicKeys(),
    { text: props.extraKey as string, type: 'extra' },
    { text: 0 },
    {
      // 根据条件是否显示删除键的文本和类型
      text: props.showDeleteKey ? props.deleteText : '',
      type: props.showDeleteKey ? 'delete' : ''
    }
  ]
}

/**
 * 生成自定义键盘按键
 * @returns {Key[]} 自定义键盘按键数组
 */
function genCustomKeys(): Key[] {
  const keys = genBasicKeys()
  const extraKeys = Array.isArray(props.extraKey) ? props.extraKey : [props.extraKey]
  if (extraKeys.length === 1) {
    // 如果只有一个额外按键，则添加一个宽度较大的数字0和一个额外按键
    keys.push({ text: 0, wider: true }, { text: extraKeys[0], type: 'extra' })
  } else if (extraKeys.length === 2) {
    // 如果有两个额外按键，则添加两个额外按键和一个数字0
    keys.push({ text: extraKeys[0], type: 'extra' }, { text: 0 }, { text: extraKeys[1], type: 'extra' })
  }

  return keys
}

/**
 * 生成车牌键盘按键
 * @returns {Key[]} 车牌键盘按键数组
 */
function genCarKeys(): Array<Key> {
  const [keys, remainKeys] = splitCarKeys()
  return [
    ...keys,
    { text: carKeyboardLang.value === 'zh' ? 'ABC' : '省份', type: 'extra', wider: true },
    ...remainKeys,
    { text: props.deleteText, type: 'delete', wider: true }
  ]
}

/**
 * 分割车牌键盘按键
 * @returns {Array<Array<Key>>} 分割后的按键数组
 */
function splitCarKeys(): Array<Array<Key>> {
  const keys = carKeyboardLang.value === 'zh' ? CAR_KEYBOARD_AREAS.map((key) => ({ text: key })) : CAR_KEYBOARD_KEYS.map((key) => ({ text: key }))
  return [keys.slice(0, 30), keys.slice(30)]
}

/**
 * 处理关闭事件
 */
const handleClose = () => {
  emit('close')
  emit('update:visible', false)
}

// #ifdef H5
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
 * 处理按键点击事件
 * @param {string} text 按键文本
 * @param {NumberKeyType} type 按键类型
 */
const handlePress = (text: string, type: NumberKeyType) => {
  if (type === 'extra') {
    if (text === '') {
      return handleClose()
    } else if (text === 'ABC' || text === '省份') {
      const newLang = carKeyboardLang.value === 'zh' ? 'en' : 'zh'
      if (props.carLang) {
        emit('update:carLang', newLang)
      } else {
        carKeyboardLang.value = newLang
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
      carKeyboardLang.value = 'zh'
    }
  } else if (type === 'close') {
    handleClose()
  } else if (value.length < +props.maxlength) {
    emit('input', text)
    const newValue = value + text
    emit('update:modelValue', newValue)
    if (props.mode === 'car' && newValue.length === 1 && props.autoSwitchLang) {
      // 输入第一位（省份）后，自动切换到英文
      carKeyboardLang.value = 'en'
    }
  }
}
</script>

<style lang="scss">
@use './index.scss';
</style>
