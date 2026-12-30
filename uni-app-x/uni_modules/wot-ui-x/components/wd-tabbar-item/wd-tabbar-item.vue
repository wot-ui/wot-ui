<template>
  <view :id="itemId" class="wd-tabbar-item" :class="rootClass" :style="props.customStyle" @click="handleClick">
    <!-- default slot 完全替换 Badge + 图标 + 标题；旧版即以此支持凸起发布入口。 -->
    <slot>
      <wd-badge v-bind="customBadgeProps">
        <view class="wd-tabbar-item__body">
          <slot name="icon" :active="isActive" />
          <WotStyleResolver
            v-if="!slots.icon && hasIcon && iconSizeCssEnabled"
            :key="iconSizeRevision"
            class="wd-tabbar-item__icon-size-probe"
            :revision="iconSizeRevision"
            :properties="['font-size']"
            @resolved="onIconSizeResolved"
          />
          <wd-icon
            v-if="!slots.icon && hasIcon"
            class="wd-tabbar-item__body-icon"
            :name="props.icon"
            :size="iconSize"
            :color="iconColor"
            :custom-class="iconClass"
          />
          <text v-if="props.title" class="wd-tabbar-item__body-title" :style="textStyle" :class="titleClass">{{ props.title }}</text>
        </view>
      </wd-badge>
    </slot>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import WdBadge from '../wd-badge/wd-badge.vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { tabbarItemProps } from './types'
import { createTabbarItemId } from './id'
import { mergeTabbarBadgeProps } from './badge'
import { tabbarKey, type TabbarEntry, type TabbarProvide, type TabbarValue } from '../wd-tabbar/types'
import { useParent } from '../../composables/use-parent'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebTabbarItemTheme } from '../../styles/generated/theme-web-tabbar-item.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { useThemeRoles } from '../../styles/theme-role-core'
import { tabbarItemTheme } from './theme.generated'
import type { BadgeProps } from '../wd-badge/types'

defineOptions({
  name: 'wd-tabbar-item',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class'],
  options: { virtualHost: true }
})
const props = defineProps(tabbarItemProps)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebTabbarItemTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebTabbarItemTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(tabbarItemTheme, tokens)

const itemId = createTabbarItemId()
/** 只注册身份与直接读取 props 的 name；不传组件实例、VNode 或 $ 私有字段。 */
const tabbar = useParent<TabbarProvide, TabbarEntry>(tabbarKey, {
  id: itemId,
  get name() {
    return props.name
  }
})

/** 顺序索引只在 ready 时生效；显式 name（含 0、''）永不回落到索引。 */
const position = computed(() => {
  if (!tabbar || tabbar.orderState.value !== 'ready') return -1
  return tabbar.order.value.indexOf(itemId)
})
const currentValue = computed<TabbarValue | undefined>(() => {
  if (props.name !== undefined) return props.name
  return position.value >= 0 ? position.value : undefined
})
/** 没有父级时保持未激活；显式 name 不受顺序状态影响。 */
const isActive = computed(() => !!tabbar && currentValue.value !== undefined && tabbar.props.modelValue === currentValue.value)

/** 激活/未激活各有一条颜色令牌；后缀等于令牌名去掉 tabbar-item- 前缀。 */
const titleColorRole = computed<'title-color-active' | 'title-color-inactive'>(() => (isActive.value ? 'title-color-active' : 'title-color-inactive'))
const iconColorToken = computed(() => (isActive.value ? 'tabbar-item-color-active' : 'tabbar-item-color-inactive'))

/** 父级 activeColor/inactiveColor 仍优先：存在时按显式颜色处理，令牌 modifier 让位。 */
const parentColor = computed(() => (tabbar ? (isActive.value ? tabbar.props.activeColor : tabbar.props.inactiveColor) : ''))
const parentColorStyle = computed(() => (parentColor.value ? 'color:' + parentColor.value : ''))

/** 标题文本是状态色的真实接收节点。 */
const titleColorClass = computed(() => theme.class(titleColorRole.value, { explicit: parentColorStyle.value }).value)
const textStyle = computed(() =>
  styleToString({
    ...theme.style(titleColorRole.value).value,
    ...theme.style('title-font-size').value,
    ...theme.style('title-line-height').value,
    // 父级显式颜色排在内联样式最后，保持旧版优先级。
    ...(parentColor.value ? { color: parentColor.value } : {})
  })
)
// 图标颜色保留具体值；尺寸经真实落点读取最终 font-size 后回填 wd-icon。
const iconColor = computed(() => parentColor.value || tokens.value[iconColorToken.value])
const iconSizeCssEnabled = computed(() => theme.enabled('icon-size-font-size').value)
const iconSizeRevision = computed(() => JSON.stringify(['tabbar-item-icon-size', theme.use('icon-size-font-size').value, iconSizeCssEnabled.value]))
const iconSizeBridge = useResolvedStyleProperty('font-size', iconSizeRevision, theme.use('icon-size-font-size'), iconSizeCssEnabled)
const iconSize = iconSizeBridge.value
function onIconSizeResolved(values: Record<string, string>, revision?: string) {
  iconSizeBridge.onResolved(values, revision)
}
const iconClass = computed(() => 'wd-tabbar-item__body-icon ' + (isActive.value ? 'is-active' : 'is-inactive'))
const titleClass = computed(() =>
  ['wd-tabbar-item__body-title', isActive.value ? 'is-active' : 'is-inactive', titleColorClass.value].filter(Boolean).join(' ')
)
const hasIcon = computed(() => !!props.icon)
const rootClass = computed(() => {
  const classes = ['wd-tabbar-item']
  if (props.customClass) classes.push(props.customClass)
  return classes.join(' ')
})

/** 合并结果只含显式值；badgeProps 对象不被改写，isDot 默认 false 会覆盖 badgeProps.isDot。 */
const customBadgeProps = computed<Partial<BadgeProps>>(() =>
  mergeTabbarBadgeProps(props.badgeProps, {
    max: props.max,
    isDot: props.isDot,
    value: props.value
  })
)

/** 点击只上报身份；目标值、顺序有效性和 beforeChange 都由父级判定。 */
function handleClick() {
  tabbar?.setChange(itemId)
}
</script>

<style lang="scss">
@use './index.scss';
</style>
