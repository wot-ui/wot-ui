<template>
  <view ref="rootRef" :class="['wd-virtual-list', props.customClass]" :style="rootStyle">
    <view v-if="isEmpty" class="wd-virtual-list__empty" :style="emptyStyle">
      <slot name="empty" />
    </view>
    <!-- #ifdef APP -->
    <list-view
      v-if="!isEmpty"
      ref="scrollRef"
      class="wd-virtual-list__scroll"
      :scroll-top="scrollTopTarget"
      :scroll-with-animation="effectiveAnimated"
      :upper-threshold="props.upperThreshold"
      :lower-threshold="props.lowerThreshold"
      :show-scrollbar="props.showScrollbar"
      :bounces="props.bounces"
      @scroll="handleScroll"
      @scrolltoupper="handleScrollToUpper"
      @scrolltolower="handleScrollToLower"
    >
      <list-item
        v-for="(item, index) in normalizedData"
        :key="getNativeKey(item, index)"
        :type="getNativeType(item, index)"
        :class="['wd-virtual-list__native-item', props.customItemClass]"
        :style="nativeItemStyle"
        @click="handleNativeItemClick(item, index)"
      >
        <slot :item="item" :index="index" :item-key="getNativeKey(item, index)" />
      </list-item>
    </list-view>
    <!-- #endif -->
    <!-- #ifndef APP -->
    <scroll-view
      v-if="!isEmpty"
      ref="scrollRef"
      class="wd-virtual-list__scroll"
      direction="vertical"
      :scroll-top="scrollTopTarget"
      :scroll-with-animation="effectiveAnimated"
      :upper-threshold="props.upperThreshold"
      :lower-threshold="props.lowerThreshold"
      :show-scrollbar="props.showScrollbar"
      :bounces="props.bounces"
      @scroll="handleScroll"
      @scrolltoupper="handleScrollToUpper"
      @scrolltolower="handleScrollToLower"
    >
      <view class="wd-virtual-list__phantom" :style="phantomStyle">
        <view
          v-for="slot in renderedSlots"
          :key="slot.renderKey"
          :class="['wd-virtual-list__item', props.customItemClass]"
          :style="getItemStyle(slot)"
          :data-index="slot.active ? slot.index : undefined"
          :data-key="slot.active ? String(slot.key) : undefined"
          @click="handleItemClick(slot)"
        >
          <slot v-if="slot.active" :item="slot.item" :index="slot.index" :item-key="slot.key" />
        </view>
      </view>
    </scroll-view>
    <!-- #endif -->
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { onResize } from '@dcloudio/uni-app'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebBaseTheme } from '../../composables/use-web-theme-scope'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import {
  buildCircularSlots,
  buildVisibleItems,
  clampScrollTop,
  computeScrollTargetForIndex,
  computeVirtualWindow,
  DEFAULT_VIEWPORT_HEIGHT,
  parseLengthPx,
  resolveBuffer,
  resolveItemHeight,
  resolveItemKey,
  resolveItemType
} from './engine'
import {
  virtualListProps,
  type VirtualListExpose,
  type VirtualListItemClickPayload,
  type VirtualListKey,
  type VirtualListRenderSlot,
  type VirtualListScrollOptions,
  type VirtualListScrollPayload,
  type VirtualListScrollToIndexOptions,
  type VirtualListVisibleRange
} from './types'

defineOptions({
  name: 'wd-virtual-list',
  styleIsolation: 'isolated',
  externalClasses: ['custom-class', 'custom-item-class']
})

const props = defineProps(virtualListProps)

const emit = defineEmits<{
  scroll: [payload: VirtualListScrollPayload]
  scrolltoupper: [event: any]
  scrolltolower: [event: any]
  'visible-change': [payload: VirtualListVisibleRange]
  'item-click': [payload: VirtualListItemClickPayload]
}>()

const instance = getCurrentInstance()
const scope = instance?.proxy
let themeConfigContext: ReturnType<typeof useWebBaseTheme> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebBaseTheme()
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens } = themeConfigContext

const rootRef = ref<unknown>(null)
const scrollRef = ref<unknown>(null)
const windowWidth = ref<number>(readWindowWidth())
const measuredHeight = ref<number>(0)
const scrollTop = ref<number>(0)
const scrollTopTarget = ref<number>(0)
const effectiveAnimated = ref<boolean>(props.scrollWithAnimation)

let mounted = false
let resizeRequest = 0
let programmaticSyncId = 0
let pendingProgrammaticPrevious: number | null = null
let pendingProgrammaticTarget: number | null = null
let programmaticCommitTimer: ReturnType<typeof setTimeout> | null = null
let programmaticResetTimer: ReturnType<typeof setTimeout> | null = null
let resizeObserver: ResizeObserver | null = null

function readWindowWidth(): number {
  try {
    if (typeof uni !== 'undefined' && typeof uni.getWindowInfo === 'function') {
      const width = uni.getWindowInfo().windowWidth
      if (typeof width === 'number' && Number.isFinite(width) && width > 0) return width
    }
  } catch {
    // 非目标端或测试环境无 uni 时使用默认宽度
  }
  return 375
}

const normalizedData = computed<any[]>(() => (Array.isArray(props.data) ? props.data : []))
const isEmpty = computed<boolean>(() => normalizedData.value.length === 0)
const itemHeightPx = computed<number>(() => resolveItemHeight(props.itemHeight, windowWidth.value))
const explicitHeightPx = computed<number | null>(() => parseLengthPx(props.height, windowWidth.value))
const viewportHeightPx = computed<number>(() => {
  if (explicitHeightPx.value !== null && explicitHeightPx.value > 0) return explicitHeightPx.value
  if (measuredHeight.value > 0) return measuredHeight.value
  return DEFAULT_VIEWPORT_HEIGHT
})
const bufferCount = computed<number>(() => resolveBuffer(props.buffer, normalizedData.value.length))

const windowState = computed(() =>
  computeVirtualWindow({
    total: normalizedData.value.length,
    scrollTop: scrollTop.value,
    viewportHeight: viewportHeightPx.value,
    itemHeight: itemHeightPx.value,
    buffer: bufferCount.value
  })
)

const startIndex = computed(() => windowState.value.startIndex)
const endIndex = computed(() => windowState.value.endIndex)
const visibleStartIndex = computed(() => windowState.value.visibleStartIndex)
const visibleEndIndex = computed(() => windowState.value.visibleEndIndex)
const slotCount = computed(() => windowState.value.slotCount)
const totalHeight = computed(() => windowState.value.totalHeight)

// #ifndef APP
const visibleItems = computed<VirtualListRenderSlot[]>(() =>
  buildVisibleItems(normalizedData.value, startIndex.value, endIndex.value, itemHeightPx.value, props.itemKey)
)

const renderedSlots = computed<VirtualListRenderSlot[]>(() => {
  const items = visibleItems.value
  // #ifdef MP-WEIXIN
  if (items.length > 0 && slotCount.value > 0) {
    return buildCircularSlots(items, slotCount.value)
  }
  // #endif
  return items
})

const phantomStyle = computed(() =>
  styleToString({
    height: `${totalHeight.value}px`
  })
)

function getItemStyle(slot: VirtualListRenderSlot): string {
  if (!slot.active) {
    return 'display:none;'
  }
  return styleToString({
    height: `${itemHeightPx.value}px`,
    transform: `translateY(${slot.offset}px)`
  })
}

function handleItemClick(slot: VirtualListRenderSlot) {
  if (!slot.active) return
  emit('item-click', {
    item: slot.item,
    index: slot.index,
    itemKey: slot.key
  })
}
// #endif

// #ifdef APP
const nativeItemStyle = computed(() =>
  styleToString({
    height: `${itemHeightPx.value}px`
  })
)

function getNativeKey(item: any, index: number): VirtualListKey {
  return resolveItemKey(item, index, props.itemKey)
}

function getNativeType(item: any, index: number): number | string {
  return resolveItemType(item, index, props.itemType)
}

function handleNativeItemClick(item: any, index: number) {
  emit('item-click', {
    item,
    index,
    itemKey: getNativeKey(item, index)
  })
}
// #endif

const rootStyle = computed(() => {
  const base = styleToString({
    height: addUnit(props.height)
  })
  return `${base}${props.customStyle}`
})

const emptyStyle = computed(() =>
  styleToString({
    padding: tokens.value['padding-extra-loose'],
    color: tokens.value['text-secondary'],
    'font-size': tokens.value['typography-body-size-main']
  })
)

function getVisibleRange(): VirtualListVisibleRange {
  return {
    startIndex: startIndex.value,
    endIndex: endIndex.value,
    visibleStartIndex: visibleStartIndex.value,
    visibleEndIndex: visibleEndIndex.value,
    total: normalizedData.value.length,
    renderedCount: windowState.value.renderedCount
  }
}

function getScrollOffset(): number {
  return scrollTop.value
}

function clearProgrammaticGuard() {
  if (programmaticCommitTimer !== null) {
    clearTimeout(programmaticCommitTimer)
    programmaticCommitTimer = null
  }
  if (programmaticResetTimer !== null) {
    clearTimeout(programmaticResetTimer)
    programmaticResetTimer = null
  }
  pendingProgrammaticPrevious = null
  pendingProgrammaticTarget = null
}

function driveScrollTop(target: number, animated: boolean): number {
  const maxScrollTop = Math.max(0, totalHeight.value - viewportHeightPx.value)
  const clamped = clampScrollTop(target, totalHeight.value, viewportHeightPx.value)
  const previous = scrollTop.value
  effectiveAnimated.value = animated
  scrollTop.value = clamped

  const syncId = ++programmaticSyncId
  clearProgrammaticGuard()
  if (scrollTopTarget.value === clamped) {
    // 使用至少 1px 偏移作为中间值，避免整数像素滚动引擎把 0.01 截断为 0 导致重复跳转同一索引失效
    const fallbackDelta = maxScrollTop >= 1 ? (clamped === 0 ? 1 : clamped - 1) : clamped
    const intermediate = Math.abs(previous - clamped) >= 1 ? previous : fallbackDelta
    if (intermediate !== clamped) {
      pendingProgrammaticPrevious = intermediate
      pendingProgrammaticTarget = clamped
      effectiveAnimated.value = false
      scrollTopTarget.value = intermediate
      const commitTarget = () => {
        if (syncId !== programmaticSyncId) return
        effectiveAnimated.value = animated
        scrollTopTarget.value = clamped
        programmaticResetTimer = setTimeout(() => {
          if (syncId === programmaticSyncId) clearProgrammaticGuard()
        }, 60)
      }
      // #ifdef MP-WEIXIN
      // 微信 enhanced scroll-view 在同一 microtask 内会被合并为单次 setData，需跨帧提交以触发原生滚动复位
      programmaticCommitTimer = setTimeout(() => {
        programmaticCommitTimer = null
        commitTarget()
      }, 32)
      // #endif
      // #ifndef MP-WEIXIN
      nextTick(commitTarget)
      // #endif
    }
  } else {
    scrollTopTarget.value = clamped
  }

  return clamped
}

function scrollTo(offset: number, options?: VirtualListScrollOptions): number {
  const animated = options?.animated ?? props.scrollWithAnimation
  return driveScrollTop(offset, animated)
}

function scrollToIndex(index: number, options?: VirtualListScrollToIndexOptions): number {
  const target = computeScrollTargetForIndex({
    index,
    total: normalizedData.value.length,
    itemHeight: itemHeightPx.value,
    viewportHeight: viewportHeightPx.value,
    currentScrollTop: scrollTop.value,
    align: options?.align ?? 'start'
  })
  const animated = options?.animated ?? props.scrollWithAnimation
  return driveScrollTop(target, animated)
}

function scrollToTop(options?: VirtualListScrollOptions): number {
  return scrollTo(0, options)
}

function scrollToBottom(options?: VirtualListScrollOptions): number {
  return scrollTo(windowState.value.maxScrollTop, options)
}

function clampCurrentScrollIfNeeded() {
  if (isEmpty.value) {
    scrollTop.value = 0
    scrollTopTarget.value = 0
    return
  }
  const maxScrollTop = Math.max(0, totalHeight.value - viewportHeightPx.value)
  if (scrollTop.value > maxScrollTop) {
    driveScrollTop(maxScrollTop, false)
  }
}

function handleScroll(event: any) {
  const rawTop = Number(event?.detail?.scrollTop)
  if (!Number.isFinite(rawTop)) return
  if (pendingProgrammaticPrevious !== null) {
    if (pendingProgrammaticTarget !== null && Math.abs(rawTop - pendingProgrammaticTarget) <= 2) {
      clearProgrammaticGuard()
    } else if (Math.abs(rawTop - pendingProgrammaticPrevious) <= 1.5) {
      return
    }
  }
  const clamped = clampScrollTop(rawTop, totalHeight.value, viewportHeightPx.value)
  scrollTop.value = clamped
  emit('scroll', {
    scrollTop: clamped,
    scrollHeight: totalHeight.value,
    viewportHeight: viewportHeightPx.value,
    startIndex: startIndex.value,
    endIndex: endIndex.value,
    visibleStartIndex: visibleStartIndex.value,
    visibleEndIndex: visibleEndIndex.value
  })
}

function handleScrollToUpper(event: any) {
  emit('scrolltoupper', event)
}

function handleScrollToLower(event: any) {
  emit('scrolltolower', event)
}

function resolveWebContainerElement(): HTMLElement | null {
  if (typeof HTMLElement === 'undefined') return null
  const raw = scrollRef.value ?? rootRef.value
  if (!raw) return null
  if (raw instanceof HTMLElement) return raw
  const maybeEl = (raw as { $el?: unknown }).$el
  return maybeEl instanceof HTMLElement ? maybeEl : null
}

function resize(): Promise<number> {
  windowWidth.value = readWindowWidth()
  const request = ++resizeRequest

  if (explicitHeightPx.value !== null && explicitHeightPx.value > 0) {
    measuredHeight.value = explicitHeightPx.value
    clampCurrentScrollIfNeeded()
    return Promise.resolve(explicitHeightPx.value)
  }

  return new Promise((resolve) => {
    const finish = (height: number) => {
      if (request !== resizeRequest) {
        resolve(viewportHeightPx.value)
        return
      }
      if (Number.isFinite(height) && height > 0) {
        if (Math.abs(height - measuredHeight.value) > 0.5) {
          measuredHeight.value = height
        }
        clampCurrentScrollIfNeeded()
        resolve(height)
        return
      }
      if (explicitHeightPx.value !== null && explicitHeightPx.value > 0) {
        measuredHeight.value = 0
        clampCurrentScrollIfNeeded()
        resolve(explicitHeightPx.value)
        return
      }
      resolve(viewportHeightPx.value)
    }

    // #ifdef APP
    try {
      const element = (scrollRef.value ?? rootRef.value) as { getBoundingClientRect?: () => { height?: number } } | null
      const rectHeight = Number(element?.getBoundingClientRect?.()?.height)
      if (Number.isFinite(rectHeight) && rectHeight > 0) {
        finish(rectHeight)
        return
      }
    } catch {
      // 原生测量失败时回退到 createSelectorQuery 或显式高度
    }
    // #endif

    // #ifdef WEB || H5
    const domEl = resolveWebContainerElement()
    if (domEl && typeof domEl.getBoundingClientRect === 'function') {
      const rectHeight = domEl.getBoundingClientRect().height
      if (Number.isFinite(rectHeight) && rectHeight > 0) {
        finish(rectHeight)
        return
      }
    }
    // #endif

    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function' || !scope) {
      finish(explicitHeightPx.value ?? viewportHeightPx.value)
      return
    }

    let settled = false
    const timer = setTimeout(() => {
      if (settled) return
      settled = true
      finish(explicitHeightPx.value ?? viewportHeightPx.value)
    }, 300)

    try {
      uni
        .createSelectorQuery()
        .in(scope)
        .select('.wd-virtual-list')
        .boundingClientRect((rect: any) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          const info = Array.isArray(rect) ? rect[0] : rect
          const h = Number(info?.height)
          finish(Number.isFinite(h) && h > 0 ? h : explicitHeightPx.value ?? 0)
        })
        .exec()
    } catch {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        finish(explicitHeightPx.value ?? viewportHeightPx.value)
      }
    }
  })
}

function setupResizeObserver() {
  disconnectResizeObserver()
  // #ifdef WEB || H5
  if (typeof ResizeObserver === 'undefined') return
  const target = resolveWebContainerElement()
  if (!target) return
  resizeObserver = new ResizeObserver((entries) => {
    const entry = entries[0]
    const h = entry?.contentRect?.height ?? target.getBoundingClientRect().height
    if (Number.isFinite(h) && h > 0 && Math.abs(h - measuredHeight.value) > 0.5) {
      measuredHeight.value = h
      clampCurrentScrollIfNeeded()
    }
  })
  resizeObserver.observe(target)
  // #endif
}

function disconnectResizeObserver() {
  if (resizeObserver) {
    resizeObserver.disconnect()
    resizeObserver = null
  }
}

watch(
  () => props.scrollWithAnimation,
  (val) => {
    effectiveAnimated.value = val
  }
)

watch(
  () => [normalizedData.value.length, itemHeightPx.value, viewportHeightPx.value],
  () => {
    clampCurrentScrollIfNeeded()
  }
)

watch(
  () => props.height,
  () => {
    if (explicitHeightPx.value !== null && explicitHeightPx.value > 0) {
      measuredHeight.value = explicitHeightPx.value
    }
    if (mounted) {
      nextTick(() => {
        void resize()
        setupResizeObserver()
      })
    }
  }
)

watch(isEmpty, (empty) => {
  if (empty) {
    disconnectResizeObserver()
  } else if (mounted) {
    nextTick(() => {
      void resize()
      setupResizeObserver()
    })
  }
})

watch(
  () => [startIndex.value, endIndex.value, visibleStartIndex.value, visibleEndIndex.value, normalizedData.value.length] as const,
  () => {
    emit('visible-change', getVisibleRange())
  }
)

onMounted(() => {
  mounted = true
  void resize()
  nextTick(() => {
    setupResizeObserver()
  })
})

onResize(() => {
  if (!mounted) return
  void resize()
})

onBeforeUnmount(() => {
  mounted = false
  resizeRequest++
  programmaticSyncId++
  clearProgrammaticGuard()
  disconnectResizeObserver()
})

defineExpose<VirtualListExpose>({
  scrollTo,
  scrollToIndex,
  scrollToTop,
  scrollToBottom,
  getScrollOffset,
  getVisibleRange,
  resize
})
</script>

<style lang="scss">
@use './index.scss';
</style>
