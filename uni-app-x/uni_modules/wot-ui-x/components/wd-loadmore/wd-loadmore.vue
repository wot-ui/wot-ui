<template>
  <view :class="['wd-loadmore', props.customClass]" :style="rootStyle" @click="reload">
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
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import WdDivider from '../wd-divider/wd-divider.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdLoading from '../wd-loading/wd-loading.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { loadmoreProps } from './types'
import type { LoadingProps } from '../wd-loading/types'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebLoadmoreTheme } from '../../styles/generated/theme-web-loadmore.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { loadmoreTheme } from './theme.generated'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('loadmore')

defineOptions({ name: 'wd-loadmore', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(loadmoreProps)
const emit = defineEmits(['reload'])
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebLoadmoreTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebLoadmoreTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(loadmoreTheme, tokens)

const textColor = computed(() => tokens.value['loadmore-color'])
const textStyle = computed(() =>
  styleToString({
    ...theme.style('color-text').value,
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

/** 仅错误态响应根点击，发出无载荷 reload；不内部切换状态，父级不回写时可再次触发。 */
function reload() {
  if (props.state !== 'error') return
  emit('reload')
}
</script>

<style lang="scss">
@use './index.scss';
</style>
