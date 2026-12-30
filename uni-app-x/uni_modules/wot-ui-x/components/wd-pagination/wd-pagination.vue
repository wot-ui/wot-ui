<template>
  <view v-if="!hidden" :class="['wd-pagination', props.customClass]" :style="rootStyle">
    <!-- hideIfOnePage 只在总页数恰好为 1 时隐藏；0 页保持可见（判断见 script 的 hidden）。 -->
    <view class="wd-pagination__content">
      <!-- 四个作用域插槽都提供同一组参数；插槽存在时整块默认内容被替换。 -->
      <slot name="prev" :modelValue="props.modelValue" :totalPageNum="totalPageNum" :total="props.total" :pageSize="props.pageSize">
        <!-- 图标使用 wd-button 的 icon；宽度在自身内联样式上覆写，不用 deep 影响 Button 内部。 -->
        <wd-button
          type="info"
          size="small"
          :variant="props.buttonVariant"
          :disabled="props.modelValue <= 1"
          :icon="props.showIcon ? 'left' : ''"
          :text="props.showIcon ? '' : prevLabel"
          custom-class="wd-pagination__nav"
          :custom-style="navStyle"
          @click="sub"
        />
      </slot>

      <slot name="size" :modelValue="props.modelValue" :totalPageNum="totalPageNum" :total="props.total" :pageSize="props.pageSize">
        <view class="wd-pagination__size">
          <text class="wd-pagination__current" :style="currentTextStyle">{{ props.modelValue }}</text>
          <text class="wd-pagination__separator" :style="separatorTextStyle">/</text>
          <text class="wd-pagination__total" :style="sizeTextStyle">{{ totalPageNum }}</text>
        </view>
      </slot>

      <slot name="next" :modelValue="props.modelValue" :totalPageNum="totalPageNum" :total="props.total" :pageSize="props.pageSize">
        <wd-button
          type="primary"
          size="small"
          :variant="props.buttonVariant"
          :disabled="props.modelValue >= totalPageNum"
          :icon="props.showIcon ? 'right' : ''"
          :text="props.showIcon ? '' : nextLabel"
          custom-class="wd-pagination__nav"
          :custom-style="navStyle"
          @click="add"
        />
      </slot>
    </view>

    <!-- message 插槽只在 showMessage 为 true 时渲染；默认为三段显式 text。 -->
    <slot
      v-if="props.showMessage"
      name="message"
      :modelValue="props.modelValue"
      :totalPageNum="totalPageNum"
      :total="props.total"
      :pageSize="props.pageSize"
    >
      <view class="wd-pagination__message" :style="messageStyle">
        <text class="wd-pagination__message-text" :style="messageTextStyle">{{ messageParts.page }}，</text>
        <text v-if="props.total" class="wd-pagination__message-text" :style="messageTextStyle">{{ messageParts.total }}，</text>
        <text class="wd-pagination__message-text" :style="messageTextStyle">{{ messageParts.size }}</text>
      </view>
    </slot>
  </view>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import WdButton from '../wd-button/wd-button.vue'
import { paginationProps, type PaginationChangePayload } from './types'
import { formatPaginationMessage } from './message'
import { resolveTotalPage } from './total-page'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { provideWebConfig } from '../../composables/use-web-config-provider'
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebPaginationTheme } from '../../styles/generated/theme-web-pagination.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { provideGlobalConfig, useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { isThemeStyleEnabled } from '../../styles/theme-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { paginationTheme } from './theme.generated'
import { useTranslate } from '../../composables/use-translate'

const { translate } = useTranslate('pagination')

defineOptions({ name: 'wd-pagination', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(paginationProps)
const emit = defineEmits<{
  change: [payload: PaginationChangePayload]
  'update:modelValue': [value: number]
}>()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebPaginationTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebPaginationTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(paginationTheme, tokens)

/** 用局部 Provider 的既有配置将分页图标尺寸传给 Button，无需扩展 Button API。 */
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
provideWebConfig(() => ({ themeVars: { buttonSizeIconSmall: tokens.value['pagination-icon-size'] } }))
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
provideGlobalConfig(() => ({ themeVars: { buttonSizeIconSmall: tokens.value['pagination-icon-size'] } }))
// #endif

/** 响应式总页数；props 变化即时重算，不写内部副本，也不因此自动发事件。 */
const totalPageNum = computed(() => resolveTotalPage({ total: props.total, totalPage: props.totalPage, pageSize: props.pageSize }))
const hidden = computed(() => props.hideIfOnePage && totalPageNum.value === 1)
const prevLabel = computed(() => props.prevText || translate('prev'))
const nextLabel = computed(() => props.nextText || translate('next'))
const messageParts = computed(() => formatPaginationMessage(props.modelValue, props.total, props.pageSize))

const rootStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(tokens.value, 'pagination-bg')
  return (
    styleToString({
      ...(roleBackground['background-color']
        ? legacyBackground.startsWith('var(')
          ? { 'background-color': legacyBackground }
          : roleBackground
        : {}),
      ...theme.style('padding').value,
      // 这里的局部配置没有实体 Provider；只桥接 Button 需要的一个变量，
      // 避免切到 SCSS 后重新继承外层 Provider 的默认图标尺寸。
      ...(isThemeStyleEnabled('button-size-icon-small', 'button.icon', 'font-size', '.wd-button__appearance--size-icon-small')
        ? { '--wot-button-size-icon-small': tokens.value['pagination-icon-size'] }
        : {})
    }) + props.customStyle
  )
})
/** 旧版用 deep 选择器设置按钮最小宽度；这里改为 Button 根节点（带本组件类）的平坦落点。 */
const navStyle = computed(() => styleToString(theme.style('nav-width').value))
const sizeTextStyle = computed(() =>
  styleToString({
    ...theme.style('size-color-total').value,
    ...theme.style('size-font-size-total').value,
    ...theme.style('size-line-height-total').value
  })
)
const currentTextStyle = computed(() =>
  styleToString({
    ...theme.style('size-current-color').value,
    ...theme.style('size-font-size-current').value,
    ...theme.style('size-line-height-current').value
  })
)
/** 分隔符多值外边距走 shorthand；未启用平台由兼容入口输出同一整串具体值。 */
const separatorMarginStyle = computed(() => theme.style('size-separator-margin').value)
const separatorTextStyle = computed(() =>
  styleToString({
    ...theme.style('size-color-separator').value,
    ...theme.style('size-font-size-separator').value,
    ...theme.style('size-line-height-separator').value,
    ...separatorMarginStyle.value
  })
)
const messageStyle = computed(() => styleToString(theme.style('message-margin-top').value))
const messageTextStyle = computed(() =>
  styleToString({
    ...theme.style('message-color').value,
    ...theme.style('message-font-size').value,
    ...theme.style('message-line-height').value
  })
)

/**
 * 上一页：先守边界再派发。受控组件不内部改页码，父级不回写时继续显示原值。
 * 先 change 后 update:modelValue，保持旧版事件顺序。
 */
function sub() {
  const next = props.modelValue - 1
  if (!Number.isFinite(next) || next < 1) return
  emit('change', { value: next })
  emit('update:modelValue', next)
}

/** 下一页：上界为当前总页数，总页数为 0 时不产生任何事件。 */
function add() {
  const next = props.modelValue + 1
  if (!Number.isFinite(next) || next > totalPageNum.value) return
  emit('change', { value: next })
  emit('update:modelValue', next)
}
</script>

<style lang="scss">
@use './index.scss';
</style>
