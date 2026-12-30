<template>
  <view :id="menuId" :class="['wd-drop-menu', props.customClass]" :style="props.customStyle">
    <view class="wd-drop-menu__list" :class="listClass" :style="listStyle">
      <view
        v-for="item in orderedItems"
        :id="item.id + '-title'"
        :key="item.id"
        class="wd-drop-menu__option"
        :class="optionClass(item)"
        @click="handleTitleClick(item.id)"
      >
        <view class="wd-drop-menu__option-title">
          <text class="wd-drop-menu__option-title-text" :class="titleTextClass(item.id)" :style="titleTextStyle(item.id)">{{ item.title }}</text>
          <wd-icon
            class="wd-drop-menu__option-title-icon"
            :class="arrowIconClass"
            :name="item.icon"
            :size="item.iconSize === undefined ? themeTokens['drop-menu-arrow-size'] : item.iconSize"
            :color="isOpen(item.id) ? themeTokens['drop-menu-arrow-color-active'] : themeTokens['drop-menu-arrow-color']"
            :custom-style="arrowStyle(item.id)"
          />
        </view>
      </view>
    </view>
    <!--
      遮罩与子项面板都渲染在 body 内：遮罩是 body 的第一个直接子节点，子项以 Fragment
      把面板层放到同一父级，App 的 z-index 直接兄弟比较才能命中 12/13 两层。
      视觉标题栏留在 body 外，遮罩从标题栏下沿/上沿开始，不盖标题。
    -->
    <view ref="body" class="wd-drop-menu__body">
      <wd-root-portal v-if="overlayMounted" :root-portal="overlayRootPortal" :z-index="props.zIndex" :custom-style="overlayLayerStyle">
        <wd-overlay
          :show="overlayVisible"
          :duration="props.duration"
          :z-index="0"
          :custom-style="`position:absolute;left:0;top:0;right:0;bottom:0;background-color:${themeTokens['drop-item-modal-bg']};`"
          @click="handleOverlayClick"
          @after-leave="handleOverlayAfterLeave"
        />
      </wd-root-portal>
      <slot />
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import WdOverlay from '../wd-overlay/wd-overlay.vue'
import WdRootPortal from '../wd-root-portal/wd-root-portal.vue'
import {
  dropMenuKey,
  dropMenuProps,
  type DropDirection,
  type DropMenuBox,
  type DropMenuItemData,
  type DropMenuItemEntry,
  type DropMenuProvide
} from './types'
import { createRectReader, readElementRect, readWindowHeight, resolveMenuBox, readFixedInset } from './measure'
import { alignOrder, type DropMenuElement, type DropMenuOrderFailure, type DropMenuOrderResult } from './order'
import { createDropMenuId } from './id'
import { closeOtherMenus, registerMenuCloser, runMenuOperation } from './group'
import { useChildren } from '../../composables/use-children'
import { createChildCollection } from '../../common/child-collection'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebDropMenuTheme } from '../../styles/generated/theme-web-drop-menu.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { componentBackground } from '../../styles/theme-value'
import { useThemeRoles } from '../../styles/theme-role-core'
import { dropMenuTheme } from './theme.generated'
import { themeStyleClass, themeStyleFallback } from '../../styles/theme-style'
import { styleToString } from '../../common/props'
// #ifdef APP
import { readElementOrder as readAppElementOrder } from './order'
// #endif
// #ifndef APP
// #ifndef MP-WEIXIN || MP-ALIPAY
import { readVNodeOrder } from './order-vnode'
// #endif
// #endif
// #ifdef WEB
import { observeVNodeOrder } from './order-vnode'
// #endif

defineOptions({ name: 'wd-drop-menu', styleIsolation: 'isolated', externalClasses: ['custom-class'] })

const props = defineProps(dropMenuProps)
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebDropMenuTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebDropMenuTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(dropMenuTheme, themeTokens)

/** 主题类是 SCSS 消费入口；未验收的平台与落点仍由调用处输出当前主题的具体值。 */
type StyleTokenName = Parameters<typeof themeStyleFallback>[1]
function tokenClass(name: StyleTokenName, consumer: string, property: string, selector: string) {
  return themeStyleClass(() => themeTokens.value, name, consumer, property, selector)
}
function tokenFallback(name: StyleTokenName, consumer: string, property: string, selector: string, concrete: string) {
  return themeStyleFallback(() => themeTokens.value, name, consumer, property, selector, concrete)
}
const instance = getCurrentInstance()
const body = shallowRef<DropMenuElement | null>(null)

const menuId = createDropMenuId()

const offset = ref(0)
const available = ref<number | null>(null)
const openItemId = ref('')
const overlayRootPortal = ref(false)
const overlayMounted = ref(false)
const overlayVisible = computed(() => props.modal && openItemId.value !== '')

/** 旧版对非法方向只报错，实际走“非 down 即 up”的分支；目标版保留该实际行为。 */
const direction = computed<DropDirection>(() => (props.direction === 'down' ? 'down' : 'up'))
watch(
  () => props.direction,
  (value) => {
    if (value !== 'up' && value !== 'down') console.error('[wot-ui-x] warning(wd-drop-menu): direction must be up or down')
  },
  { immediate: true }
)

const collection = createChildCollection<DropMenuItemEntry>()
const { members } = useChildren<DropMenuProvide, DropMenuItemEntry>(
  dropMenuKey,
  {
    props: props as Readonly<typeof props>,
    direction,
    offset,
    available,
    measure,
    setOpen,
    closeOpen,
    update
  },
  collection
)

const entryById = computed(() => new Map(members.value.map((entry) => [entry.id, entry] as const)))
const dataById = ref<Record<string, DropMenuItemData>>({})
const orderedIds = shallowRef<readonly string[]>([])

interface DropMenuItemView extends DropMenuItemData {
  id: string
}

/**
 * 标题栏只消费子项显式推送的快照。父级渲染不直接读取子项 props：
 * 否则父级每次重建插槽对象都会让子项计算失效，再通知父级，形成更新环。
 */
const orderedItems = computed<DropMenuItemView[]>(() =>
  orderedIds.value.map((id) => {
    const data = dataById.value[id]
    return {
      id,
      title: data?.title ?? '',
      icon: data?.icon ?? 'caret-down',
      iconSize: data?.iconSize,
      disabled: data?.disabled ?? false
    }
  })
)

/** 只在快照内容变化时替换记录；相同标题/图标不会触发父级重新渲染。 */
function update(id: string, data: DropMenuItemData) {
  const current = dataById.value[id]
  if (
    current &&
    current.title === data.title &&
    current.icon === data.icon &&
    current.iconSize === data.iconSize &&
    current.disabled === data.disabled
  ) {
    return
  }
  dataById.value = { ...dataById.value, [id]: data }
}

/** 平台顺序依据：App 读公开元素树，Web 读隔离的只读 VNode，微信明确使用注册顺序。 */
let strategy: 'element-tree' | 'vnode-tree' | 'registration' = 'element-tree'
// #ifndef APP
strategy = 'vnode-tree'
// #endif
// #ifdef MP-WEIXIN || MP-ALIPAY
strategy = 'registration'
// #endif

const failureText: Record<DropMenuOrderFailure, string> = {
  'query-failed': '查询没有返回已渲染顺序',
  'duplicate-id': '顺序中出现重复 id',
  incomplete: '只返回部分已注册成员'
}

const MAX_ORDER_ATTEMPTS = 3
let mounted = false
let scheduled = false
let generation = 0
let attempts = 0
let lastError = ''
let stopOrderObserver: (() => void) | undefined
let unregisterCloser: (() => void) | undefined

function registeredIds(): string[] {
  return collection.snapshot().map((entry) => entry.id)
}

/**
 * 读取平台顺序。微信的注册顺序是选定基线，不属于失败回退；
 * App/Web 必须给出完整、唯一且属于本菜单的成员顺序，否则返回失败原因。
 */
function readOrder(registered: readonly string[]): DropMenuOrderResult {
  if (strategy === 'registration') return { ids: registered }
  let ids: string[] | null = null
  // #ifdef APP
  ids = readAppElementOrder(body.value)
  // #endif
  // #ifndef APP
  // #ifndef MP-WEIXIN || MP-ALIPAY
  ids = readVNodeOrder(instance)
  // #endif
  // #endif
  return alignOrder(ids, registered)
}

function sameIds(left: readonly string[], right: readonly string[]) {
  return left.length === right.length && left.every((id, index) => id === right[index])
}

function publish(ids: readonly string[]) {
  if (!sameIds(orderedIds.value, ids)) orderedIds.value = ids
}

/**
 * 顺序读取失败时明确报错并清空标题区，不以注册顺序或上次成功快照伪装成功。
 * 子项锚点仍保留，恢复完整查询后自动重新渲染标题。
 */
function fail(failure: DropMenuOrderFailure, registered: number) {
  publish([])
  const message = `[wot-ui-x] wd-drop-menu 顺序不可用（${failureText[failure]}，已注册 ${registered} 个成员）：标题区已停止渲染；恢复完整查询后自动恢复。该状态不代表平台排序验证通过`
  if (lastError !== failure) console.error(message)
  lastError = failure
}

function refresh() {
  if (!mounted) return
  const registered = registeredIds()
  const result = readOrder(registered)
  if (result.ids) {
    attempts = 0
    lastError = ''
    publish(result.ids)
    return
  }
  if (strategy !== 'registration' && attempts + 1 < MAX_ORDER_ATTEMPTS) {
    attempts++
    const ticket = generation
    nextTick(() => {
      if (!mounted || ticket !== generation) return
      refresh()
    })
    return
  }
  attempts = 0
  fail(result.failure || 'query-failed', registered.length)
}

function schedule() {
  if (!mounted || scheduled) return
  scheduled = true
  const ticket = ++generation
  nextTick(() => {
    scheduled = false
    // 过期任务和卸载期间返回的响应都不写回顺序。
    if (!mounted || ticket !== generation) return
    refresh()
  })
}

const stopMembership = collection.subscribe(() => {
  // 成员变化必须重查顺序；旧快照不能继续代表当前有效成员。
  // 不在这里递增额外 revision：members 已驱动渲染，额外信号会与子项 onUpdated 形成更新环。
  // 也不在这里清理 dataById：子项快照可能先于注册到达，提前删除会让标题永久为空。
  schedule()
})

/** 已展开项变化时同步遮罩；关闭态保留 rootPortal 快照，避免离场时遮罩跳回页内。 */
function setOpen(id: string, open: boolean, rootPortal: boolean) {
  if (open) {
    openItemId.value = id
    overlayRootPortal.value = rootPortal
    overlayMounted.value = props.modal
    return
  }
  if (openItemId.value === id) openItemId.value = ''
}

watch(overlayVisible, (value) => {
  if (value) overlayMounted.value = true
})

function handleOverlayAfterLeave() {
  if (!overlayVisible.value) overlayMounted.value = false
}

const menuReader = createRectReader((done) => readElementRect(menuId, done, instance?.proxy ?? undefined))

/** 每次展开前测菜单真实 rect，并按方向只换算一次 bottom 或窗口底部距离。 */
async function measure(): Promise<DropMenuBox | null> {
  const rect = await menuReader.measure()
  if (!rect) return null
  const box = resolveMenuBox(rect, readWindowHeight(), direction.value)
  if (!box) return null
  box.offset += readFixedInset(direction.value)
  offset.value = box.offset
  available.value = box.available
  return box
}

/** 关闭当前展开项；没有展开项或子项已卸载时按成功处理。 */
async function closeOpen(): Promise<boolean> {
  const id = openItemId.value
  if (!id) return true
  const entry = entryById.value.get(id)
  if (!entry) {
    openItemId.value = ''
    return true
  }
  return entry.close()
}

/**
 * 标题点击：先按页关闭其他展开项（含本菜单当前项），全部同意后再打开目标项。
 * 任一关闭钩子拒绝时放弃本次展开，保持最多一个展开项的可解释状态。
 */
async function handleTitleClick(id: string) {
  await runMenuOperation(async () => {
    if (!mounted) return
    const entry = entryById.value.get(id)
    if (!entry || entry.disabled()) return
    if (openItemId.value === id) {
      await entry.close()
      return
    }
    const closed = await closeOtherMenus()
    if (!closed) return
    await entry.open()
  })
}

function handleOverlayClick() {
  if (!props.closeOnClickModal) return
  void closeOpen()
}

function isOpen(id: string) {
  return openItemId.value === id
}

/**
 * 标题项的视觉属性全部走 SCSS 消费入口：已验收平台由主题类承载，
 * 未验收平台在这里回填当前主题的具体值，禁用项的透明度同理。
 */
function optionStyle(item: DropMenuItemView) {
  return styleToString({
    ...theme.style('height').value,
    ...theme.style('option-padding').value,
    ...(item.disabled
      ? tokenFallback(
          'drop-menu-option-opacity-disabled',
          'drop-menu.option-disabled',
          'opacity',
          '.wd-drop-menu__option--opacity-disabled',
          themeTokens.value['drop-menu-option-opacity-disabled']
        )
      : { opacity: '1' })
  })
}

function optionClass(item: DropMenuItemView) {
  return [
    theme.class('height').value,
    theme.class('option-padding').value,
    item.disabled
      ? tokenClass('drop-menu-option-opacity-disabled', 'drop-menu.option-disabled', 'opacity', '.wd-drop-menu__option--opacity-disabled')
      : ''
  ]
}

function titleTextStyle(id: string) {
  const active = isOpen(id)
  return styleToString({
    ...(active
      ? tokenFallback(
          'drop-menu-text-color-active',
          'drop-menu.option-title-text-active',
          'color',
          '.wd-drop-menu__option-title-text--color-active',
          themeTokens.value['drop-menu-text-color-active']
        )
      : theme.style('text-color').value),
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value,
    ...(active
      ? tokenFallback(
          'drop-menu-text-font-weight-active',
          'drop-menu.option-title-text-weight',
          'font-weight',
          '.wd-drop-menu__option-title-text--font-weight-active',
          themeTokens.value['drop-menu-text-font-weight-active']
        )
      : { 'font-weight': '400' }),
    'white-space': 'nowrap',
    overflow: 'hidden',
    'text-overflow': 'ellipsis',
    'flex-shrink': '1'
  })
}

function titleTextClass(id: string) {
  const active = isOpen(id)
  return [
    active
      ? tokenClass('drop-menu-text-color-active', 'drop-menu.option-title-text-active', 'color', '.wd-drop-menu__option-title-text--color-active')
      : theme.class('text-color').value,
    theme.class('text-font-size').value,
    theme.class('text-line-height').value,
    active
      ? tokenClass(
          'drop-menu-text-font-weight-active',
          'drop-menu.option-title-text-weight',
          'font-weight',
          '.wd-drop-menu__option-title-text--font-weight-active'
        )
      : ''
  ]
}

/** 箭头左边距落在图标根的平坦修饰类上；旋转仍由这里按展开态输出。 */
const arrowIconClass = tokenClass(
  'drop-menu-arrow-spacing',
  'drop-menu.option-title-icon-spacing',
  'margin-left',
  '.wd-drop-menu__option-title-icon--spacing'
)

function arrowStyle(id: string) {
  return styleToString({
    ...tokenFallback(
      'drop-menu-arrow-spacing',
      'drop-menu.option-title-icon-spacing',
      'margin-left',
      '.wd-drop-menu__option-title-icon--spacing',
      themeTokens.value['drop-menu-arrow-spacing']
    ),
    transform: isOpen(id) ? 'rotate(180deg)' : 'rotate(0deg)',
    'transform-origin': 'center center'
  })
}

// 背景保留旧 componentBackground 入口：未验收平台继续输出具体值或既有 var 回退。
const listClass = computed(() => theme.class('list-bg').value)
const listStyle = computed(() => {
  const background = theme.style('list-bg').value
  if (!theme.enabled('list-bg').value) background['background-color'] = componentBackground(themeTokens.value, 'drop-menu-list-bg')
  return styleToString(background)
})
const overlayLayerStyle = computed(() =>
  direction.value === 'down'
    ? `position:fixed;left:0;right:0;top:${offset.value}px;bottom:0;`
    : `position:fixed;left:0;right:0;top:0;bottom:${offset.value}px;`
)

onMounted(() => {
  mounted = true
  unregisterCloser = registerMenuCloser(closeOpen)
  // #ifdef WEB
  stopOrderObserver = observeVNodeOrder(instance, schedule)
  // #endif
  schedule()
})
onUpdated(schedule)
onBeforeUnmount(() => {
  mounted = false
  generation++
  stopMembership()
  stopOrderObserver?.()
  stopOrderObserver = undefined
  unregisterCloser?.()
  unregisterCloser = undefined
  menuReader.dispose()
  dataById.value = {}
  openItemId.value = ''
})
</script>

<style lang="scss">
@use './index.scss';
</style>
