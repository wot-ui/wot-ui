<template>
  <view :class="[rootClass, props.customClass]" :style="props.customStyle">
    <view ref="body" :class="['wd-avatar-group__body', props.vertical ? 'is-vertical' : '']">
      <slot />
      <!-- 折叠头像与成员同父同层：不注册为成员，也不会再次计入成员数量。 -->
      <wd-avatar
        v-if="showCollapse"
        _internal
        :text="collapseText"
        :shape="props.shape"
        :size="props.size"
        bg-color="#ebedf0"
        color="#969799"
        :custom-style="collapseStyle"
      />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, shallowRef } from 'vue'
import WdAvatar from '../wd-avatar/wd-avatar.vue'
import { avatarGroupKey, avatarGroupProps, parseMaxCount, type AvatarGroupContext, type AvatarGroupEntry } from './types'
import type { AvatarGroupElement } from './order'
import { alignOrder } from './order'
import { createChildCollection } from '../../common/child-collection'
import { useChildren } from '../../composables/use-children'
import { avatarLength, scaleAvatarLength } from '../wd-avatar/sizes'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebAvatarTheme } from '../../styles/generated/theme-web-avatar.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
// #ifdef APP
import { readElementOrder } from './order'
// #endif
// #ifndef APP
// #ifndef MP-WEIXIN
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif
// #ifdef WEB
import { observeVNodeOrder } from './order-vnode'
// #endif

defineOptions({ name: 'wd-avatar-group', styleIsolation: 'isolated', externalClasses: ['custom-class'] })
const props = defineProps(avatarGroupProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebAvatarTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebAvatarTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext

const body = shallowRef<AvatarGroupElement | null>(null)
const instance = getCurrentInstance()
const order = shallowRef<readonly string[]>([])

const members = shallowRef<readonly AvatarGroupEntry[]>([])
const collection = createChildCollection<AvatarGroupEntry>()

const limit = computed(() => parseMaxCount(props.maxCount))
const total = computed(() => members.value.length)
/** 旧版 right-up 与折叠头像的层叠参考数量：设置了有效 maxCount 就取 maxCount，否则取成员总数。 */
const stackCount = computed(() => (limit.value > 0 ? limit.value : total.value))

function positionOf(id: string) {
  return order.value.indexOf(id)
}
/** 尚未进入顺序快照的成员先保持可见，避免查询完成前整组消失。 */
function isVisible(id: string) {
  const position = order.value.indexOf(id)
  if (position < 0) return true
  return limit.value <= 0 || position < limit.value
}

const context: AvatarGroupContext = { props, order, limit, total, stackCount, positionOf, isVisible }
useChildren<AvatarGroupContext, AvatarGroupEntry>(avatarGroupKey, context, collection)

/** 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信明确使用注册顺序。 */
let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN
strategy = 'registration'
// #endif

let mounted = false
let scheduled = false
let stopped = false
let warned = false
let stopOrderObserver: (() => void) | undefined

function readOrder(): readonly string[] | null {
  let ids: readonly string[] | null = null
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

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

/**
 * 失败降级是明确标注的行为：App/Web 读取失败或不完整时仍按注册顺序渲染可用布局，
 * 但会告警且不把结果视为平台顺序成功；微信本来就用注册顺序，不属于失败回退。
 */
function warnOrderFallback() {
  if (warned) return
  warned = true
  console.warn('[wd-avatar-group] 平台顺序读取失败或不完整，已按注册顺序降级；该回退不代表 App/Web 排序验证通过')
}

function refresh() {
  if (!mounted || stopped) return
  const registered = registeredIds()
  const aligned = alignOrder(readOrder(), registered)
  if (aligned) {
    if (!sameIds(order.value, aligned)) order.value = aligned
    return
  }
  // 微信的注册顺序是选定基线；App/Web 走到这里才是失败降级。
  if (strategy !== 'registration') warnOrderFallback()
  if (!sameIds(order.value, registered)) order.value = registered
}

function sameIds(left: readonly string[], right: readonly string[]) {
  return left.length === right.length && left.every((id, index) => id === right[index])
}

function schedule() {
  if (!mounted || scheduled || stopped) return
  scheduled = true
  nextTick(() => {
    scheduled = false
    refresh()
  })
}

const stopSubscription = collection.subscribe(() => {
  const next = collection.snapshot()
  if (next.length !== members.value.length || next.some((entry, index) => entry !== members.value[index])) members.value = next
  schedule()
})

onMounted(() => {
  mounted = true
  // #ifdef WEB
  stopOrderObserver = observeVNodeOrder(instance, schedule)
  // #endif
  schedule()
})
onUpdated(schedule)
onBeforeUnmount(() => {
  stopped = true
  stopOrderObserver?.()
  stopSubscription()
  collection.dispose()
})

const rootClass = computed(() => {
  const classes = ['wd-avatar-group', 'wd-avatar-group--' + props.cascading]
  if (props.vertical) classes.push('is-vertical')
  return classes.join(' ')
})

const showCollapse = computed(() => limit.value > 0 && total.value > limit.value)
const restCount = computed(() => (limit.value <= 0 ? 0 : Math.max(0, total.value - limit.value)))
const collapseText = computed(() => props.collapseAvatar || `+${restCount.value}`)

/** 折叠头像跟随层叠方向与相邻成员重叠；不再改变成员计数。 */
const collapseStyle = computed(() => {
  const overlap = scaleAvatarLength(avatarLength(props.size || 'normal', tokens.value), -0.25)
  const zIndex = props.cascading === 'left-up' ? stackCount.value + 1 : 0
  const margin = total.value > 0 ? overlap : '0px'
  const axis = props.vertical ? 'margin-top' : 'margin-left'
  return `z-index:${zIndex};${axis}:${margin};`
})
</script>

<style lang="scss">
@use './index.scss';
</style>
