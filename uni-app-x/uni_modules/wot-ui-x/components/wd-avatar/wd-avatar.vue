<template>
  <view :id="rootId" class="wd-avatar" :class="rootClass" :style="rootStyle" @click="handleClick">
    <template v-if="!isHidden">
      <WotStyleResolver
        v-if="showBuiltInIcon && iconColorCssEnabled"
        :key="iconColorRevision"
        class="wd-avatar__icon-probe"
        :revision="iconColorRevision"
        :properties="['color']"
        @resolved="onIconColorResolved"
      />
      <!-- 默认插槽优先，其次图片、文本、图标。 -->
      <slot v-if="hasDefaultSlot" />
      <wd-img
        v-else-if="props.src"
        :src="props.src"
        :mode="props.mode"
        width="100%"
        height="100%"
        :radius="borderRadius"
        custom-class="wd-avatar__img"
        @error="handleError"
      />
      <text v-else-if="props.text" class="wd-avatar__text" :class="textClass" :style="textStyle">{{ props.text }}</text>
      <wd-icon v-else-if="hasIcon" class="wd-avatar__icon" :name="props.icon" :size="fontSize" :color="iconColor" custom-class="wd-avatar__icon" />
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdImg from '../wd-img/wd-img.vue'
import WotStyleResolver from '../../styles/style-resolver.vue'
import { avatarProps, type AvatarShape, type AvatarSize } from './types'
import { createAvatarMemberId } from './id'
import { avatarFontScale, avatarLength, isPresetSize, scaleAvatarLength } from './sizes'
import { styleToString } from '../../common/props'
import { useParent } from '../../composables/use-parent'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebAvatarTheme } from '../../styles/generated/theme-web-avatar.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { avatarGroupKey, type AvatarGroupContext, type AvatarGroupEntry } from '../wd-avatar-group/types'
import type { ComponentCssToken, ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { useResolvedStyleProperty } from '../../styles/use-resolved-style'
import { avatarTheme } from './theme.generated'

defineOptions({ name: 'wd-avatar', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(avatarProps)
const emit = defineEmits<{
  error: [event: unknown]
  click: []
}>()
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebAvatarTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebAvatarTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(avatarTheme, tokens)
const token = (name: ThemeToken) => readThemeToken(tokens.value, name)
type AvatarThemeRole = keyof typeof avatarTheme
const roleOf = (name: ComponentCssToken) => name.slice('avatar-'.length) as AvatarThemeRole

// 折叠头像带 _internal，不加入父级头像组；其余头像按最近父级注册稳定身份。
const memberId = props._internal ? '' : createAvatarMemberId()
const group = props._internal ? null : useParent<AvatarGroupContext, AvatarGroupEntry>(avatarGroupKey, { id: memberId })
const rootId = group ? memberId : undefined

const hasDefaultSlot = computed(() => !!slots.default)
const hasIcon = computed(() => !!props.icon)
const showBuiltInIcon = computed(() => hasIcon.value && !hasDefaultSlot.value && !props.src && !props.text)

/** 旧版尺寸解析用 truthy 合并，显式 0 会回退到组尺寸或 normal，与 Img 的 0 尺寸语义不同。 */
const sizeValue = computed<string | number | AvatarSize>(() => props.size || group?.props.size || 'normal')
const shapeValue = computed<AvatarShape>(() => props.shape || group?.props.shape || 'round')
const preset = computed(() => (isPresetSize(sizeValue.value) ? sizeValue.value : null))
const radiusToken = computed<ComponentCssToken>(() => (shapeValue.value === 'round' ? 'avatar-border-radius-full' : 'avatar-border-radius'))
const radiusRole = computed<AvatarThemeRole>(() => roleOf(radiusToken.value))
/** 图片圆角通过 props 传给 wd-img，仍是具体值。 */
const borderRadius = computed(() => readThemeToken(tokens.value, radiusToken.value))
const fontSizeToken = computed<ComponentCssToken | undefined>(() =>
  preset.value ? (`avatar-font-size${preset.value === 'normal' ? '' : `-${preset.value}`}` as ComponentCssToken) : undefined
)
const lineHeightToken = computed<ComponentCssToken>(
  () => `avatar-line-height${preset.value && preset.value !== 'normal' ? `-${preset.value}` : ''}` as ComponentCssToken
)
const fontSizeRole = computed<AvatarThemeRole | undefined>(() => (fontSizeToken.value ? roleOf(fontSizeToken.value) : undefined))
const lineHeightRole = computed<AvatarThemeRole>(() => roleOf(lineHeightToken.value))
const fontSize = computed(() =>
  fontSizeToken.value ? readThemeToken(tokens.value, fontSizeToken.value) : scaleAvatarLength(sizeValue.value, avatarFontScale)
)
const lineHeight = computed(() => readThemeToken(tokens.value, lineHeightToken.value))
const iconColorFallback = theme.use('icon-color')
const iconColorCssEnabled = theme.enabled('icon-color')
const iconColorRevision = computed(() => JSON.stringify(['avatar-icon-color', iconColorFallback.value, iconColorCssEnabled.value]))
const iconColorBridge = useResolvedStyleProperty('color', iconColorRevision, iconColorFallback, iconColorCssEnabled)
const iconColor = iconColorBridge.value
function onIconColorResolved(values: Record<string, string>, revision?: string) {
  iconColorBridge.onResolved(values, revision)
}
const customTextColor = computed(() => props.color || (props.bgColor ? '#fff' : undefined))
const textColor = computed(() => customTextColor.value || tokens.value['avatar-color'])
const textClass = computed(() => {
  const classes: string[] = []
  // 显式 color 或自定义背景对应的白色文本直接落内联，不挂竞争颜色类。
  if (!customTextColor.value) classes.push(theme.class('color').value)
  classes.push(theme.class('font-weight').value)
  if (fontSizeRole.value) classes.push(theme.class(fontSizeRole.value).value)
  classes.push(theme.class(lineHeightRole.value).value)
  return classes.filter(Boolean).join(' ')
})
const textStyle = computed(() =>
  styleToString({
    ...(customTextColor.value ? { color: customTextColor.value } : theme.style('color').value),
    ...(fontSizeRole.value ? theme.style(fontSizeRole.value).value : { 'font-size': fontSize.value }),
    ...theme.style(lineHeightRole.value).value,
    ...theme.style('font-weight').value
  })
)
const hasCustomBackground = computed(() => Boolean(props.bgColor))
const backgroundClass = computed(() => (hasCustomBackground.value ? '' : theme.class('bg').value))
const backgroundStyle = computed((): Record<string, string> => {
  if (hasCustomBackground.value) return { 'background-color': props.bgColor }
  return theme.enabled('bg').value ? {} : { 'background-color': componentBackground(tokens.value, 'avatar-bg') }
})

const position = computed(() => (group ? group.positionOf(memberId) : -1))
/** maxCount 只隐藏视觉内容，成员锚点保留在父级节点中，id 和注册身份不变。 */
const isHidden = computed(() => (group ? !group.isVisible(memberId) : false))

const zIndex = computed(() => {
  if (!group || isHidden.value) return 0
  if (group.props.cascading === 'right-up') return group.stackCount.value - position.value
  return position.value + 1
})
const overlap = computed(() =>
  group && !isHidden.value && position.value > 0 ? scaleAvatarLength(avatarLength(sizeValue.value, tokens.value), -0.25) : '0px'
)

const rootClass = computed(() => {
  const classes = [`is-${shapeValue.value}`, theme.class(radiusRole.value).value, backgroundClass.value]
  if (preset.value) classes.push(`wd-avatar--${sizeValue.value}`)
  if (group) {
    classes.push('wd-avatar__group-item')
    if (group.props.vertical) classes.push('wd-avatar__group-item--vertical')
  }
  if (isHidden.value) classes.push('is-hidden')
  return [...classes, props.customClass].join(' ')
})

const rootStyle = computed(() => {
  const style: Record<string, string> = { ...theme.style(radiusRole.value).value }
  if (isHidden.value) {
    // 零尺寸锚点：不占布局、不可见，但仍可被元素树/VNode 枚举，避免用可见节点集合冒充全部成员。
    style.width = '0px'
    style.height = '0px'
    style.opacity = '0'
  } else {
    style.width = avatarLength(sizeValue.value, tokens.value)
    style.height = avatarLength(sizeValue.value, tokens.value)
    style['font-size'] = fontSize.value
    style['line-height'] = lineHeight.value
  }
  Object.assign(style, backgroundStyle.value)
  style.color = textColor.value
  style['font-weight'] = theme.use('font-weight').value
  if (group) {
    style['z-index'] = `${zIndex.value}`
    if (!isHidden.value) style[group.props.vertical ? 'margin-top' : 'margin-left'] = overlap.value
  }
  // 折叠锚点不消费外部布局样式，避免 customStyle 重新撑开隐藏成员。
  if (isHidden.value)
    return styleToString({
      ...style,
      margin: '0px',
      padding: '0px',
      'border-width': '0px',
      'flex-basis': '0px',
      'min-width': '0px',
      'min-height': '0px'
    })
  return styleToString(style) + props.customStyle
})

function handleError(event: unknown) {
  emit('error', event)
}

function handleClick() {
  emit('click')
}
</script>

<style lang="scss">
@use './index.scss';
</style>
