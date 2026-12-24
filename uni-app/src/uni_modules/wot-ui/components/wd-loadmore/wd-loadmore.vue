<template>
  <view
    ref="rootElement"
    :class="['wd-loadmore', isClickable ? 'wd-loadmore--clickable' : '', customClass]"
    :style="customStyle"
    @click="handleClick"
  >
    <slot v-if="state === 'finished'" name="finished">
      <wd-divider custom-class="wd-loadmore__divider">{{ finishedText || translate('finished') }}</wd-divider>
    </slot>
    <slot v-else-if="state === 'error'" name="error">
      <text class="wd-loadmore__text">{{ errorText || translate('error') }}</text>
      <text class="wd-loadmore__refresh-text">{{ translate('retry') }}</text>
      <wd-icon name="refresh" custom-class="wd-loadmore__refresh" />
    </slot>
    <slot v-else-if="state === 'loading'" name="loading">
      <wd-loading v-bind="customLoadingProps" />
      <text class="wd-loadmore__text">{{ loadingText || translate('loading') }}</text>
    </slot>
    <slot v-else-if="state === 'more'" name="more">
      <text :class="['wd-loadmore__text', isMoreAction ? 'wd-loadmore__text--action' : '']">
        {{ displayMoreText }}
      </text>
    </slot>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-loadmore',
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
import wdDivider from '../wd-divider/wd-divider.vue'
import wdLoading from '../wd-loading/wd-loading.vue'
import wdIcon from '../wd-icon/wd-icon.vue'
import { computed, ref } from 'vue'
// #ifdef H5
import { useAttrs, watchPostEffect } from 'vue'
// #endif
import { useTranslate } from '../../composables/useTranslate'
import { loadmoreProps } from './types'
import type { LoadingProps } from '../wd-loading/types'
import { isDef, isUndefined, omitBy } from '../../common/util'

// 计算 Loading 组件的属性 - 合并用户传入的属性和组件需要的自定义样式
const customLoadingProps = computed(() => {
  const loadingProps: Partial<LoadingProps> = isDef(props.loadingProps) ? omitBy(props.loadingProps, isUndefined) : {}
  loadingProps.customClass = `wd-loadmore__loading ${loadingProps.customClass || ''}`
  return loadingProps
})

const props = defineProps(loadmoreProps)
const emit = defineEmits(['reload', 'load'])

const { translate } = useTranslate('loadmore')

/** 根节点引用，H5 端用于同步键盘无障碍属性与事件 */
const rootElement = ref<HTMLElement | { $el: HTMLElement } | null>(null)

/** 是否处于可点击触发 load 的 more 交互模式（仅根据 state 与 moreMode 判定，不根据文案猜交互） */
const isMoreAction = computed(() => props.state === 'more' && props.moreMode !== 'hint')

/** 当前组件区域是否允许点击交互 */
const isClickable = computed(() => props.state === 'error' || isMoreAction.value)

/** more 状态展示文案：优先使用非空 moreText，否则按模式回退对应国际化文案 */
const displayMoreText = computed(() => {
  if (props.moreText) return props.moreText
  return props.moreMode === 'hint' ? translate('moreHint') : translate('more')
})

/**
 * 处理组件区域点击：
 * - error 状态触发 reload 事件
 * - more 状态且非 hint 模式触发一次 load 事件
 * - 其他状态不响应点击；组件内部不切换状态，由父级控制后续请求与状态回写
 */
function handleClick() {
  if (props.state === 'error') {
    emit('reload')
    return
  }
  if (isMoreAction.value) {
    emit('load')
  }
}

// #ifdef H5
/**
 * H5 端键盘激活处理：仅当焦点位于组件根节点自身时响应 Enter / Space，
 * 避免自定义插槽内原生交互元素冒泡后与浏览器合成 click 重复触发 load。
 */
function handleRootKeydown(event: KeyboardEvent) {
  if (!isMoreAction.value || event.repeat) return
  if (event.target !== event.currentTarget) return
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
    event.preventDefault()
    emit('load')
  }
}

const attrs = useAttrs()
/** 标记当前实例是否已由 action 模式接管根属性，避免从未进入 action 的实例额外改写 DOM */
let hasTakenOverAttrs = false

/**
 * 读取调用方当前透传到根节点的实时属性值：
 * undefined / null / false 按 Vue DOM 属性语义视为未设置，其余转为字符串
 */
function resolveCallerAttribute(source: Record<string, unknown>, name: 'role' | 'tabindex'): string | null {
  const rawValue = name === 'tabindex' ? source.tabindex ?? source.tabIndex : source.role
  if (rawValue === undefined || rawValue === null || rawValue === false) {
    return null
  }
  return String(rawValue)
}

/**
 * 将根节点属性同步为目标值：null 时移除属性，否则写入对应字符串
 */
function syncRootAttribute(element: HTMLElement, name: string, value: string | null) {
  if (value === null) {
    element.removeAttribute(name)
  } else {
    element.setAttribute(name, value)
  }
}

watchPostEffect((onCleanup) => {
  const node = rootElement.value
  const element = node && '$el' in node ? node.$el : node
  // 始终读取调用方当前实时透传值，使 action 期间属性变更也能重新触发接管并在退出时同步最新值
  const callerRole = resolveCallerAttribute(attrs, 'role')
  const callerTabindex = resolveCallerAttribute(attrs, 'tabindex')
  if (!element) return

  if (isMoreAction.value) {
    hasTakenOverAttrs = true
    element.setAttribute('role', 'button')
    element.setAttribute('tabindex', '0')
    element.addEventListener('keydown', handleRootKeydown)
    onCleanup(() => {
      element.removeEventListener('keydown', handleRootKeydown)
    })
    return
  }

  if (hasTakenOverAttrs) {
    hasTakenOverAttrs = false
    syncRootAttribute(element, 'role', callerRole)
    syncRootAttribute(element, 'tabindex', callerTabindex)
  }
})
// #endif
</script>

<style lang="scss">
@use './index.scss';
</style>
