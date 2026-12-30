<template>
  <!--
    关闭态也保留稳定锚点，供父级读取 App 元素树 / Web VNode 顺序；面板层通过 Fragment
    与锚点并列，rootPortal=false 时和父级遮罩同属 body 的直接子节点。
  -->
  <view :id="itemId" :class="['wd-drop-item__anchor', props.customClass]" :style="anchorStyle" />
  <panel-shell
    v-if="everOpened"
    :show="showPop"
    :direction="panelDirection"
    :offset="panelOffset"
    :z-index="zIndex"
    :duration="duration"
    :root-portal="props.rootPortal"
    :max-height="maxHeight"
    :custom-class="props.customPopupClass"
    :custom-style="props.customPopupStyle"
    @before-enter="handleBeforeEnter"
    @after-enter="handleAfterEnter"
    @before-leave="handleBeforeLeave"
    @after-leave="handleAfterLeave"
  >
    <scroll-view
      v-if="!hasSlot"
      direction="vertical"
      :show-scrollbar="true"
      :scroll-with-animation="true"
      class="wd-drop-item__scroll"
      :style="scrollStyle"
    >
      <view :id="contentId" class="wd-drop-item__content">
        <view
          v-for="(item, index) in props.options"
          :key="index"
          class="wd-drop-item__option wd-drop-menu-item__option"
          :class="optionClass()"
          :style="optionStyle()"
          @click="choose(index)"
        >
          <view class="wd-drop-item__title">
            <text class="wd-drop-item__title-text wd-drop-menu-item__title-text" :class="titleTextClass(item)" :style="titleStyle(item)">
              {{ readOptionLabel(item, props.labelKey, props.valueKey) }}
            </text>
            <text
              v-if="readOptionTip(item, props.tipKey)"
              class="wd-drop-item__tip wd-drop-menu-item__tip"
              :class="tipClass(item)"
              :style="tipStyle(item)"
            >
              {{ readOptionTip(item, props.tipKey) }}
            </text>
          </view>
          <wd-icon
            v-if="isActive(item)"
            :name="props.iconName"
            :size="themeTokens['drop-item-icon-size']"
            :color="themeTokens['drop-item-icon-color']"
          />
        </view>
      </view>
    </scroll-view>
    <view v-else :id="contentId" class="wd-drop-item__content"><slot /></view>
  </panel-shell>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, useSlots, watch } from 'vue'
import WdIcon from '../wd-icon/wd-icon.vue'
import PanelShell from './panel-shell.vue'
import { dropMenuItemProps, type DropMenuItemBeforeToggle, type DropMenuItemChange, type DropMenuItemExpose, type DropMenuItemOption } from './types'
import { readOptionLabel, readOptionTip, readOptionValue, resolveOptionTitle } from './option'
import { createItemRectReader, readItemRect } from './measure'
import { createDropMenuItemId } from './id'
import { dropMenuKey, type DropMenuBox, type DropMenuItemData, type DropMenuItemEntry } from '../wd-drop-menu/types'
import { useParent } from '../../composables/use-parent'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebDropMenuItemTheme } from '../../styles/generated/theme-web-drop-menu-item.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import { styleToString } from '../../common/props'
import { useThemeRoles } from '../../styles/theme-role-core'
import { dropMenuItemTheme } from './theme.generated'
import type { DropDirection } from '../wd-drop-menu/types'

defineOptions({ name: 'wd-drop-menu-item', styleIsolation: 'isolated', externalClasses: ['custom-class'], options: { virtualHost: true } })

const props = defineProps(dropMenuItemProps)
const emit = defineEmits<{
  (e: 'update:modelValue', value: string | number): void
  (e: 'change', event: DropMenuItemChange): void
  (e: 'open'): void
  (e: 'opened'): void
  (e: 'close'): void
  (e: 'closed'): void
}>()
const instance = getCurrentInstance()
const slots = useSlots()
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebDropMenuItemTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebDropMenuItemTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const theme = useThemeRoles(dropMenuItemTheme, themeTokens)

const itemId = createDropMenuItemId()
const contentId = `${itemId}-content`

const showPop = ref(false)
const everOpened = ref(false)
const contentHeight = ref(0)
const hasSlot = computed(() => typeof slots.default === 'function')

let alive = true
let running = false
let desired = false
let intentVersion = 0
let contentToken = 0
let lastMissing = ''
const waiters: { target: boolean; resolve: (value: boolean) => void }[] = []

const title = computed(() => {
  const result = resolveOptionTitle({
    title: props.title,
    modelValue: props.modelValue,
    options: props.options,
    valueKey: props.valueKey,
    labelKey: props.labelKey
  })
  if (!result.matched) {
    const signature = `${String(props.modelValue)}|${props.options.length}|${props.valueKey}`
    if (lastMissing !== signature) {
      lastMissing = signature
      console.error('[wot-ui-x] warning(wd-drop-menu-item): no value is matched in the options option.')
    }
  } else {
    lastMissing = ''
  }
  return result
})

watch(
  () => props.modelValue,
  (value) => {
    if (value != null && typeof value !== 'number' && typeof value !== 'string') {
      console.error('[wot-ui-x] warning(wd-drop-menu-item): the type of value should be a number or a string.')
    }
  },
  { immediate: true }
)

/** 只注册显式方法与开关，不传递组件实例；标题快照由下方 watch 主动推送。 */
const entry: DropMenuItemEntry = {
  id: itemId,
  disabled: () => props.disabled,
  open: () => request(true),
  close: () => request(false)
}
const parent = useParent(dropMenuKey, entry)

/** 父级只消费快照；内容不变时不触发父级渲染，避免“父读子 props”形成更新环。 */
function notifyData() {
  if (!parent) return
  const data: DropMenuItemData = {
    title: title.value.text,
    icon: props.icon,
    iconSize: props.iconSize,
    disabled: props.disabled
  }
  parent.update(itemId, data)
}

// rootPortal 在展开期间变化时同步父级遮罩，避免遮罩留在页内而面板已外移。
watch(
  () => props.rootPortal,
  (rootPortal) => {
    if (showPop.value) parent?.setOpen(itemId, true, rootPortal)
  }
)

// 选项数组变化后重新量内容高度，保持长列表滚动边界。
watch(
  () => props.options,
  () => {
    if (showPop.value) void nextTick(measureContent)
  }
)

watch(
  [
    () => props.title,
    () => props.modelValue,
    () => props.options,
    () => props.valueKey,
    () => props.labelKey,
    () => props.icon,
    () => props.iconSize,
    () => props.disabled
  ],
  notifyData,
  { immediate: true }
)

/**
 * 展开瞬间固定方向、offset 与可用高度。切到其他菜单时父级 offset 会更新，
 * 但正在离场的旧面板不能跟着跳到新位置；重新展开时再取新快照。
 */
const panelDirection = ref<DropDirection>('down')
const panelOffset = ref(0)
const panelAvailable = ref<number | null>(null)
const zIndex = computed(() => parent?.props.zIndex ?? 12)
const duration = computed(() => parent?.props.duration ?? 0)

/** 空字符串和 0 都是有效值；选中判断与 choose 使用同一个 valueKey 读取结果。 */
function isActive(item: DropMenuItemOption | string | number) {
  return readOptionValue(item, props.valueKey) === props.modelValue
}

function choose(index: number) {
  if (props.disabled) return
  const item = props.options[index]
  if (item === undefined) return
  const value = readOptionValue(item, props.valueKey)
  if (value === undefined) {
    console.error('[wot-ui-x] warning(wd-drop-menu-item): options 项缺少有效的 value。')
    return
  }
  // 旧版即使选择同值也先提交 modelValue/change，再尝试关闭；关闭被拒绝也不回滚已提交值。
  emit('update:modelValue', value)
  emit('change', { value, selectedItem: item })
  void request(false)
}

/**
 * beforeToggle 串行状态机：false、reject、同步抛错都阻止本次切换；
 * 连续 toggle 只保留最新意图，旧 Promise 结果不覆盖新请求；卸载后不再提交状态。
 */
async function runHook(target: boolean): Promise<boolean> {
  const hook: DropMenuItemBeforeToggle | undefined = props.beforeToggle
  if (typeof hook !== 'function') return true
  try {
    const result = hook({ status: target })
    if (result && typeof (result as Promise<boolean>).then === 'function') {
      const value = await (result as Promise<boolean>)
      return value !== false
    }
    return result !== false
  } catch {
    return false
  }
}

function apply(target: boolean) {
  if (target) {
    everOpened.value = true
    showPop.value = true
    contentHeight.value = 0
    contentToken++
    parent?.setOpen(itemId, true, props.rootPortal)
    void nextTick(() => measureContent())
    return
  }
  showPop.value = false
  parent?.setOpen(itemId, false, props.rootPortal)
}

/** 每次展开前重新测量菜单位置；查询失败/超时明确取消本次展开，不使用旧 offset 猜测。 */
async function measureOpen(): Promise<DropMenuBox | null> {
  if (!parent) return { offset: 0, available: null }
  const box = await parent.measure()
  if (!box) {
    console.error('[wot-ui-x] warning(wd-drop-menu-item): 无法测量菜单位置，已取消本次展开。')
    return null
  }
  return box
}

async function drive() {
  running = true
  try {
    while (alive && desired !== showPop.value) {
      const target = desired
      const ticket = intentVersion
      if (target) {
        const box = await measureOpen()
        if (!alive) break
        if (ticket !== intentVersion) continue
        if (!box) {
          desired = showPop.value
          break
        }
        panelDirection.value = parent?.direction.value ?? 'down'
        panelOffset.value = box.offset
        panelAvailable.value = box.available
      }
      const allowed = await runHook(target)
      if (!alive) break
      // 等待期间出现更新的意图时丢弃旧结果，继续处理最新状态，不丢关闭意图。
      if (ticket !== intentVersion) continue
      if (!allowed) {
        desired = showPop.value
        break
      }
      apply(target)
    }
  } finally {
    running = false
    const pending = waiters.splice(0)
    for (const waiter of pending) waiter.resolve(alive && showPop.value === waiter.target)
  }
}

function request(target: boolean): Promise<boolean> {
  if (!alive) return Promise.resolve(false)
  if (desired !== target) intentVersion++
  desired = target
  if (!running && showPop.value === target) return Promise.resolve(true)
  const promise = new Promise<boolean>((resolve) => waiters.push({ target, resolve }))
  if (!running) void drive()
  return promise
}

const contentReader = createItemRectReader((done) => readItemRect(contentId, done, instance?.proxy ?? undefined))

/** 选项内容高度决定滚动区域；测量失败时长选项回退到可用高度，保证仍可滚动。 */
async function measureContent() {
  const token = ++contentToken
  const rect = await contentReader.measure()
  if (!alive || !showPop.value || token !== contentToken) return
  if (rect) {
    contentHeight.value = rect.height
    return
  }
  if (contentHeight.value === 0 && props.options.length > 0) {
    const max = maxPx.value
    contentHeight.value = max !== null && max > 0 ? max : Math.max(0, panelAvailable.value ?? 0)
  }
}

function resolveLength(raw: string): string {
  const value = raw.trim()
  if (!value) return ''
  const percent = /^(\d+(?:\.\d+)?)%$/.exec(value)
  if (percent) {
    if (panelAvailable.value === null) return value
    return `${Math.min((panelAvailable.value * Number(percent[1])) / 100, maxPx.value ?? Number.POSITIVE_INFINITY)}px`
  }
  const px = /^(\d+(?:\.\d+)?)(?:px)?$/.exec(value)
  if (px) {
    const number = Number(px[1])
    return `${maxPx.value === null ? number : Math.min(number, maxPx.value)}px`
  }
  return value
}

/** 默认按可用高度 80% 限制；显式 popupHeight 仍受当前方向有效高度约束。 */
const maxPx = computed(() => {
  if (panelAvailable.value === null) return null
  const raw = props.popupHeight || '80%'
  const percent = /^(\d+(?:\.\d+)?)%$/.exec(raw.trim())
  if (percent) return Math.max(0, (panelAvailable.value * Number(percent[1])) / 100)
  const px = /^(\d+(?:\.\d+)?)(?:px)?$/.exec(raw.trim())
  if (px) return Math.max(0, Math.min(Number(px[1]), panelAvailable.value))
  return null
})

const maxHeight = computed(() => {
  if (maxPx.value !== null) return `${maxPx.value}px`
  return props.popupHeight || '80%'
})

const explicitHeight = computed(() => (props.popupHeight ? resolveLength(props.popupHeight) : ''))

const scrollStyle = computed(() => {
  const max = maxHeight.value
  if (explicitHeight.value) return `height:${explicitHeight.value};max-height:${max};`
  if (contentHeight.value > 0) {
    const height = maxPx.value === null ? contentHeight.value : Math.min(contentHeight.value, maxPx.value)
    return `height:${height}px;max-height:${max};`
  }
  return `max-height:${max};`
})

const anchorStyle = computed(() => `${styleToString({ width: '100%', height: '0px' })}${props.customStyle}`)

function optionStyle() {
  return styleToString(theme.style('option-padding').value)
}

function optionClass() {
  return theme.class('option-padding').value
}

function titleStyle(item: DropMenuItemOption | string | number) {
  const active = isActive(item)
  return styleToString({
    ...(active ? theme.style('text-color-active').value : theme.style('text-color').value),
    ...theme.style('text-font-size').value,
    ...theme.style('text-line-height').value
  })
}

function titleTextClass(item: DropMenuItemOption | string | number) {
  return [
    isActive(item) ? theme.class('text-color-active').value : theme.class('text-color').value,
    theme.class('text-font-size').value,
    theme.class('text-line-height').value
  ]
}

function tipStyle(item: DropMenuItemOption | string | number) {
  const active = isActive(item)
  return styleToString({
    ...(active ? theme.style('tip-color-active').value : theme.style('tip-color').value),
    ...theme.style('tip-font-size').value,
    ...theme.style('tip-line-height').value,
    ...theme.style('tip-spacing').value
  })
}

function tipClass(item: DropMenuItemOption | string | number) {
  return [
    isActive(item) ? theme.class('tip-color-active').value : theme.class('tip-color').value,
    theme.class('tip-font-size').value,
    theme.class('tip-line-height').value,
    theme.class('tip-spacing').value
  ]
}

function handleBeforeEnter() {
  emit('open')
}
function handleAfterEnter() {
  emit('opened')
  void measureContent()
}
function handleBeforeLeave() {
  emit('close')
}
function handleAfterLeave() {
  // 快速反向时旧离场完成不能隐藏新面板。
  if (showPop.value) return
  everOpened.value = false
  contentHeight.value = 0
  contentReader.cancel()
  emit('closed')
}

/** 旧版公开方法；open 不检查 disabled，保留与选项选择/标题点击的区分。 */
function getShowPop() {
  return showPop.value
}
function open() {
  void request(true)
}
function close() {
  void request(false)
}
function toggle() {
  void request(!desired)
}

defineExpose<DropMenuItemExpose>({ getShowPop, open, close, toggle })

onBeforeUnmount(() => {
  alive = false
  contentReader.dispose()
  const pending = waiters.splice(0)
  for (const waiter of pending) waiter.resolve(false)
  parent?.setOpen(itemId, false, props.rootPortal)
})
</script>

<style lang="scss">
@use './index.scss';
</style>
