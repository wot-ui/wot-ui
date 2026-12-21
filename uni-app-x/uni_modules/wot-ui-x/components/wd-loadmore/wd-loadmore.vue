<template>
  <view
    ref="rootElement"
    :class="['wd-loadmore', isClickable ? 'wd-loadmore--clickable' : '', props.customClass]"
    :style="rootStyle"
    @click="handleClick"
  >
    <!-- 完成态沿用 Divider；文案颜色与文本样式显式下发，不依赖插槽继承。 -->
    <slot v-if="props.state === 'finished'" name="finished">
      <wd-divider custom-class="wd-loadmore__divider" :custom-style="dividerStyle" :color="textColor">
        <text class="wd-loadmore__text" :style="textStyle">{{ props.finishedText || translate('finished') }}</text>
      </wd-divider>
    </slot>

    <!-- 错误态点击由根节点统一处理；刷新图标不重复绑定 reload，避免一次点击发出两次事件。 -->
    <slot v-else-if="props.state === 'error'" name="error">
      <text class="wd-loadmore__text" :style="textStyle">{{ props.errorText || translate('error') }}</text>
      <text class="wd-loadmore__refresh-text" :style="refreshTextStyle">{{ translate('retry') }}</text>
      <WotStyleResolver
        v-if="refreshSizeCssEnabled"
        :key="refreshSizeRevision"
        class="wd-loadmore__refresh-size-probe"
        :revision="refreshSizeRevision"
        :properties="['font-size']"
        @resolved="onRefreshSizeResolved"
      />
      <wd-icon class="wd-loadmore__refresh" custom-class="wd-loadmore__refresh" name="refresh" :size="refreshIconSize" :color="refreshColor" />
    </slot>

    <!-- 间距由局部 wrapper 承担，Loading 只接收合并后的属性；默认尺寸显式传入。 -->
    <slot v-else-if="props.state === 'loading'" name="loading">
      <view class="wd-loadmore__loading-wrap" :style="loadingWrapStyle">
        <WotStyleResolver
          v-if="loadingSizeCssEnabled"
          :key="loadingSizeRevision"
          class="wd-loadmore__loading-size-probe"
          :revision="loadingSizeRevision"
          :properties="['width', 'height']"
          @resolved="onLoadingSizeResolved"
        />
        <wd-loading class="wd-loadmore__loading" v-bind="customLoadingProps" :size="displayLoadingSize" />
      </view>
      <text class="wd-loadmore__text" :style="textStyle">{{ props.loadingText || translate('loading') }}</text>
    </slot>

    <!-- 空闲待加载态：action 模式可点击/键盘触发 load，hint 模式仅静态提示不触发事件。 -->
    <slot v-else-if="props.state === 'more'" name="more">
      <text :class="['wd-loadmore__text', isMoreAction ? 'wd-loadmore__text--action' : '']" :style="isMoreAction ? moreActionTextStyle : textStyle">
        {{ displayMoreText }}
      </text>
    </slot>
  </view>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
// #ifdef WEB
import { useAttrs, watchPostEffect } from 'vue'
// #endif
import WdDivider from '../wd-divider/wd-divider.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { loadmoreProps } from './types'
import type { LoadingProps } from '../wd-loading/types'
import { addUnit, styleToString } from '../../common/props'
import { useGlobalConfig } from '../../composables/use-global-config'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useComponentTheme } from '../../styles/theme-role'
import { loadmoreTheme } from './theme.generated'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('loadmore')

defineOptions({ name: 'wd-loadmore', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(loadmoreProps)
const emit = defineEmits(['reload', 'load'])
const { tokens } = useGlobalConfig()
const theme = useComponentTheme(loadmoreTheme)

/** 根节点引用，Web 端用于在 more + action 模式下绑定无障碍角色与键盘激活 */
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

const textColor = computed(() => tokens.value['loadmore-color'])
const textStyle = computed(() =>
  styleToString({
    ...theme.style('color-text').value,
    ...theme.style('font-size-text').value,
    ...theme.style('line-height-text').value
  })
)
/** more 状态 action 模式文本样式：颜色走主色令牌，字号与行高沿用正文文本规格 */
const moreActionTextStyle = computed(() =>
  styleToString({
    ...theme.style('more-action-color').value,
    ...theme.style('font-size-text').value,
    ...theme.style('line-height-text').value
  })
)
const rootStyle = computed(
  () =>
    styleToString({
      ...theme.style('height').value,
      ...theme.style('padding').value,
      ...theme.style('color-root').value
    }) + props.customStyle
)
const loadingWrapStyle = computed(() => styleToString(theme.style('loading-spacing').value))
const refreshTextStyle = computed(() =>
  styleToString({
    ...theme.style('refresh-color').value,
    ...theme.style('font-size-refresh').value,
    ...theme.style('line-height-refresh').value,
    ...theme.style('retry-spacing').value
  })
)
// 刷新图标与 loading 的尺寸从真实 CSS 落点读取最终值，再回填子组件 props。
const refreshColor = theme.use('refresh-color')
const refreshSizeFallback = theme.use('refresh-font-size')
const refreshSizeCssEnabled = computed(() => props.state === 'error' && theme.enabled('refresh-font-size').value)
const refreshSizeRevision = computed(() =>
  JSON.stringify(['loadmore-refresh-font-size', refreshSizeFallback.value, props.state, refreshSizeCssEnabled.value])
)
const refreshIconSizeBridge = useResolvedStyleProperty('font-size', refreshSizeRevision, refreshSizeFallback, refreshSizeCssEnabled)
const refreshIconSize = refreshIconSizeBridge.value
function onRefreshSizeResolved(values: Record<string, string>, revision?: string) {
  refreshIconSizeBridge.onResolved(values, revision)
}

const LOADING_SIZE_SELECTOR = '.wd-loadmore__loading-size-probe'
const explicitLoadingSize = computed(() => props.loadingProps?.size)
const loadingWidthCssEnabled = computed(
  () => props.state === 'loading' && explicitLoadingSize.value === undefined && theme.enabled('loading-size-width').value
)
const loadingHeightCssEnabled = computed(
  () => props.state === 'loading' && explicitLoadingSize.value === undefined && theme.enabled('loading-size-height').value
)
const loadingSizeCssEnabled = computed(() => loadingWidthCssEnabled.value && loadingHeightCssEnabled.value)
const loadingSizeRevision = computed(() =>
  JSON.stringify([
    'loadmore-loading-size',
    theme.use('loading-size-width').value,
    props.state,
    explicitLoadingSize.value,
    loadingWidthCssEnabled.value,
    loadingHeightCssEnabled.value
  ])
)
const loadingSizeFallback = computed<string>(() =>
  explicitLoadingSize.value === undefined ? theme.use('loading-size-width').value : addUnit(explicitLoadingSize.value)
)
const loadingWidthBridge = useResolvedStyleProperty('width', loadingSizeRevision, loadingSizeFallback, loadingWidthCssEnabled)
const loadingHeightBridge = useResolvedStyleProperty('height', loadingSizeRevision, loadingSizeFallback, loadingHeightCssEnabled)
const resolvedLoadingSize = computed(() => {
  const values = [loadingWidthBridge.value.value, loadingHeightBridge.value.value]
  return values.every((value) => value === values[0]) ? values[0] : loadingSizeFallback.value
})
const displayLoadingSize = computed<string | number>(() =>
  explicitLoadingSize.value === undefined ? resolvedLoadingSize.value : explicitLoadingSize.value
)
function onLoadingSizeResolved(values: Record<string, string>, revision?: string) {
  loadingWidthBridge.onResolved(values, revision)
  loadingHeightBridge.onResolved(values, revision)
}
/** 旧版通过深度类覆盖 Divider 的宽度与 margin，这里改为显式 customStyle。 */
const dividerStyle = 'width:100%;margin:0;'

/**
 * 复制 loadingProps 并过滤 undefined，追加内部加载类。
 * 不修改调用者对象，保留 false/0/空字符串等已定义值；默认尺寸仅在调用者未指定时补入。
 */
const customLoadingProps = computed<Partial<LoadingProps>>(() => {
  const merged: Partial<LoadingProps> = {}
  const source = props.loadingProps
  if (source) {
    for (const [key, value] of Object.entries(source)) {
      if (value !== undefined) Object.assign(merged, { [key]: value })
    }
  }
  const callerClass = merged.customClass
  merged.customClass = callerClass ? `wd-loadmore__loading ${callerClass}` : 'wd-loadmore__loading'
  if (merged.size === undefined) merged.size = resolvedLoadingSize.value
  return merged
})

/**
 * 处理组件区域点击：
 * - error 状态发出无载荷 reload
 * - more 状态且非 hint 模式发出无载荷 load
 * - 其他状态不响应点击；组件内部不切换状态，由父级控制后续请求与防重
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

// #ifdef WEB
/**
 * Web 端键盘激活处理：仅当焦点位于组件根节点自身时响应 Enter / Space，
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
