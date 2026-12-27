<template>
  <view :class="`wd-tabbar-item ${customClass}`" :style="customStyle" @click="handleClick">
    <slot>
      <wd-badge v-bind="customBadgeProps">
        <view class="wd-tabbar-item__body" :class="active ? 'is-active' : 'is-inactive'">
          <slot name="icon" :active="active"></slot>
          <template v-if="!$slots.icon && hasIcon">
            <wd-icon
              :name="iconName"
              :class-prefix="iconPrefix"
              :css-icon="resolvedCssIcon"
              :custom-style="textStyle"
              custom-class="wd-tabbar-item__body-icon"
            ></wd-icon>
          </template>
          <text v-if="title" :style="textStyle" class="wd-tabbar-item__body-title">
            {{ title }}
          </text>
        </view>
      </wd-badge>
    </slot>
  </view>
</template>
<script lang="ts">
export default {
  name: 'wd-tabbar-item',
  options: {
    addGlobalClass: true,
    virtualHost: true,
    styleIsolation: 'shared'
  }
}
</script>
<script lang="ts" setup>
import wdBadge from '../wd-badge/wd-badge.vue'
import wdIcon from '../wd-icon/wd-icon.vue'
import { type CSSProperties, computed } from 'vue'
import { deepAssign, isDef, isString, isUndefined, objToStyle, omitBy } from '../../common/util'
import { useParent } from '../../composables/useParent'
import { TABBAR_KEY } from '../wd-tabbar/types'
import { tabbarItemProps } from './types'
import type { BadgeProps } from '../wd-badge/types'

const props = defineProps(tabbarItemProps)

const { parent: tabbar, index } = useParent(TABBAR_KEY)

const customBadgeProps = computed(() => {
  const badgeProps: Partial<BadgeProps> = deepAssign(
    isDef(props.badgeProps) ? omitBy(props.badgeProps, isUndefined) : {},
    omitBy(
      {
        max: props.max,
        isDot: props.isDot,
        value: props.value
      },
      isUndefined
    )
  )
  if (!isDef(badgeProps.max)) {
    badgeProps.max = 99
  }
  return badgeProps
})

const textStyle = computed(() => {
  const style: CSSProperties = {}
  if (tabbar.value) {
    if (active.value && tabbar.value.props.activeColor) {
      style['color'] = tabbar.value.props.activeColor
    }
    if (!active.value && tabbar.value.props.inactiveColor) {
      style['color'] = tabbar.value.props.inactiveColor
    }
  }

  return `${objToStyle(style)}`
})

const active = computed(() => {
  const name = isDef(props.name) ? props.name : index.value
  if (tabbar.value) {
    if (tabbar.value.props.modelValue === name) {
      return true
    } else {
      return false
    }
  } else {
    return false
  }
})

const showActiveIcon = computed(() => active.value && !!props.activeIcon)
const iconName = computed(() => (showActiveIcon.value ? props.activeIcon : props.icon))
// 字符串 cssIcon 会覆盖 Icon 的 name，选中时改为以 activeIcon 作为 CSS 类名。
const resolvedCssIcon = computed(() => (showActiveIcon.value ? Boolean(props.cssIcon) : props.cssIcon))
const hasIcon = computed(() => Boolean(iconName.value || (isString(props.cssIcon) && props.cssIcon)))

/**
 * 点击tabbar选项
 */
function handleClick() {
  const name: string | number = isDef(props.name) ? props.name : index.value
  tabbar.value && tabbar.value.setChange({ name })
}
</script>
<style lang="scss">
@use './index.scss';
</style>
