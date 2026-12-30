<template>
  <view class="wd-cell-group" :class="[rootClass, props.customClass]" :style="rootStyle">
    <view v-if="hasTitleArea" class="wd-cell-group__title" :style="titleStyle">
      <view class="wd-cell-group__left">
        <slot v-if="slots.title" name="title" />
        <text v-else class="wd-cell-group__title-text" :style="titleTextStyle">{{ props.title }}</text>
      </view>
      <view class="wd-cell-group__right">
        <slot v-if="slots.value" name="value" />
        <text v-else class="wd-cell-group__value-text" :style="valueTextStyle">{{ props.value }}</text>
      </view>
      <view v-if="props.border" class="wd-cell-group__title-border" :style="titleBorderStyle" />
    </view>
    <view ref="body" class="wd-cell-group__body"><slot /></view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, shallowRef, useSlots } from 'vue'
import { cellGroupKey, cellGroupProps, type CellGroupContext, type CellGroupEntry, type CellGroupProps } from './types'
import type { CellElement } from './order'
import { useChildren } from '../../composables/use-children'
import { createChildCollection } from '../../common/child-collection'
import { styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebCellGroupTheme } from '../../styles/generated/theme-web-cell-group.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ThemeToken } from '../../styles/theme'
import { componentBackground, readThemeToken } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { cellGroupTheme } from './theme.generated'
import { insetWidth } from './inset-width'
// #ifdef APP
import { readElementOrder } from './order'
// #endif
// #ifndef APP
// #ifndef MP-WEIXIN
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif

defineOptions({ name: 'wd-cell-group', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(cellGroupProps)
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebCellGroupTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebCellGroupTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext
const theme = useThemeRoles(cellGroupTheme, tokens)
const token = (name: string) => readThemeToken(tokens.value, name as ThemeToken)

const body = shallowRef<CellElement | null>(null)
const instance = getCurrentInstance()
const order = shallowRef<string[]>([])
const collection = createChildCollection<CellGroupEntry>()
const context: CellGroupContext = { props: props as Readonly<CellGroupProps>, order }
useChildren<CellGroupContext, CellGroupEntry>(cellGroupKey, context, collection)

let mounted = false
let scheduled = false
let stopped = false

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

/**
 * 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信回落到注册顺序。
 * 任一路径拿不全已注册项时回落到注册顺序，不把不完整结果当作成功顺序。
 */
function readOrder(): string[] | null {
  let ids: string[] | null = null
  // #ifdef APP
  ids = readElementOrder(body.value)
  // #endif
  // #ifndef APP
  // #ifndef MP-WEIXIN
  ids = readVNodeOrder(instance)
  // #endif
  // #endif
  return ids
}

function refresh() {
  if (!mounted || stopped) return
  const registered = registeredIds()
  const tree = readOrder()
  let next = registered
  if (tree) {
    const known = new Set(registered)
    const own = tree.filter((id) => known.has(id))
    if (own.length === registered.length && new Set(own).size === own.length) next = own
  }
  if (next.length !== order.value.length || next.some((id, index) => id !== order.value[index])) order.value = next
}

function schedule() {
  if (!mounted || scheduled || stopped) return
  scheduled = true
  nextTick(() => {
    scheduled = false
    refresh()
  })
}

const stopSubscription = collection.subscribe(schedule)

onMounted(() => {
  mounted = true
  schedule()
})
onUpdated(schedule)
onBeforeUnmount(() => {
  stopped = true
  stopSubscription()
})

const hasTitleArea = computed(() => !!(props.title || props.value || slots.title || slots.value))

const rootClass = computed(() => {
  const classes: string[] = []
  if (props.border) classes.push('is-border')
  if (props.insert) classes.push('wd-cell-group--insert')
  return classes.join(' ')
})

const rootStyle = computed(() => {
  const roleBackground = theme.style('bg').value
  const legacyBackground = componentBackground(tokens.value, 'cell-group-bg')
  const style: Record<string, string> = {
    ...(roleBackground['background-color'] ? (legacyBackground.startsWith('var(') ? { 'background-color': legacyBackground } : roleBackground) : {})
  }
  if (props.insert) {
    Object.assign(style, theme.style('insert-radius').value)
    // inset 宽度由 margin 简写解析成 calc，属于几何适配，保留具体值。
    style.margin = token('cell-group-insert-margin')
    style.width = insetWidth(style.margin)
  }
  return styleToString(style) + props.customStyle
})

const titleStyle = computed(() =>
  styleToString({
    ...theme.style('padding').value,
    ...theme.style('title-font-size').value,
    ...theme.style('title-color').value,
    ...theme.style('title-font-weight').value
  })
)
const titleTextStyle = computed(() =>
  styleToString({
    ...theme.style('title-text-font-size').value,
    ...theme.style('title-text-color').value,
    ...theme.style('title-text-font-weight').value
  })
)
const valueTextStyle = computed(() =>
  styleToString({
    ...theme.style('value-font-size').value,
    ...theme.style('value-color').value
  })
)
// 标题下边线读取的是基础令牌，未发布为组件变量，继续输出具体值。
const titleBorderStyle = computed(() => styleToString({ 'background-color': token('border-main') }))
</script>

<style lang="scss">
@use './index.scss';
</style>
