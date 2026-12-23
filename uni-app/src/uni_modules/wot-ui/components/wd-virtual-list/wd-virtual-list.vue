<template>
  <view :class="['wd-virtual-list', customClass]" :style="rootStyle">
    <view v-if="isEmpty" class="wd-virtual-list__empty">
      <slot name="empty" />
    </view>
    <scroll-view
      v-else
      ref="scrollRef"
      class="wd-virtual-list__scroll"
      :scroll-y="true"
      :scroll-top="scrollTopTarget"
      :scroll-with-animation="effectiveAnimated"
      :upper-threshold="upperThreshold"
      :lower-threshold="lowerThreshold"
      :show-scrollbar="showScrollbar"
      :bounces="bounces"
      @scroll="handleScroll"
      @scrolltoupper="handleScrollToUpper"
      @scrolltolower="handleScrollToLower"
    >
      <view class="wd-virtual-list__phantom" :style="phantomStyle">
        <view
          v-for="slot in renderedSlots"
          :key="slot.renderKey"
          :class="['wd-virtual-list__item', customItemClass]"
          :style="getItemStyle(slot)"
          :data-index="slot.active ? slot.index : undefined"
          :data-key="slot.active ? String(slot.key) : undefined"
          @click="handleItemClick(slot)"
        >
          <slot v-if="slot.active" :item="slot.item" :index="slot.index" :item-key="slot.key" />
        </view>
      </view>
    </scroll-view>
  </view>
</template>

<script lang="ts">
export default {
  name: 'wd-virtual-list',
  options: {
    addGlobalClass: true,
    // #ifndef MP-TOUTIAO
    virtualHost: true,
    // #endif
    styleIsolation: 'shared'
  }
}
</script>

<script lang="ts" setup>
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { addUnit, objToStyle } from '../../common/util'
import {
  buildCircularSlots,
  buildVisibleItems,
  clampScrollTop,
  computeScrollTargetForIndex,
  computeVirtualWindow,
  DEFAULT_VIEWPORT_HEIGHT,
  parseLengthPx,
  resolveBuffer,
  resolveItemHeight
} from './engine'
import {
  virtualListProps,
  type VirtualListExpose,
  type VirtualListItemClickPayload,
  type VirtualListRenderSlot,
  type VirtualListScrollOptions,
  type VirtualListScrollPayload,
  type VirtualListScrollToIndexOptions,
  type VirtualListVisibleRange
} from './types'

const props = defineProps(virtualListProps)

const emit = defineEmits<{
  (e: 'scroll', payload: VirtualListScrollPayload): void
  (e: 'scrolltoupper', event: any): void
  (e: 'scrolltolower', event: any): void
  (e: 'visible-change', payload: VirtualListVisibleRange): void
  (e: 'item-click', payload: VirtualListItemClickPayload): void
}>()

const instance = getCurrentInstance()
const proxy = instance?.proxy

const scrollRef = ref<any>(null)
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
let programmaticResetTimer: ReturnType<typeof setTimeout> | null = null
let resizeObserver: ResizeObserver | null = null

function readWindowWidth(): number {
  try {
    if (typeof uni !== 'undefined' && typeof uni.getWindowInfo === 'function') {
      const width = uni.getWindowInfo().windowWidth
      if (typeof width === 'number' && Number.isFinite(width) && width > 0) return width
    }
    if (typeof uni !== 'undefined' && typeof uni.getSystemInfoSync === 'function') {
      const width = uni.getSystemInfoSync().windowWidth
      if (typeof width === 'number' && Number.isFinite(width) && width > 0) return width
    }
  } catch {
    // 测试环境或非 uni 运行时使用默认宽度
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

// 将窗口边界拆分为原始值 computed，滚动在同一行内时不会重建 visibleItems 数组
const startIndex = computed(() => windowState.value.startIndex)
const endIndex = computed(() => windowState.value.endIndex)
const visibleStartIndex = computed(() => windowState.value.visibleStartIndex)
const visibleEndIndex = computed(() => windowState.value.visibleEndIndex)
const slotCount = computed(() => windowState.value.slotCount)
const totalHeight = computed(() => windowState.value.totalHeight)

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

const rootStyle = computed(() => {
  const style: Record<string, string> = {
    height: addUnit(props.height)
  }
  return `${objToStyle(style)}${props.customStyle}`
})

const phantomStyle = computed(() =>
  objToStyle({
    height: `${totalHeight.value}px`
  })
)

function getItemStyle(slot: VirtualListRenderSlot): string {
  if (!slot.active) {
    return 'display:none;'
  }
  return objToStyle({
    height: `${itemHeightPx.value}px`,
    transform: `translateY(${slot.offset}px)`
  })
}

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

function resolveScrollContainerElement(): HTMLElement | null {
  const raw = scrollRef.value
  if (!raw) return null
  if (typeof raw.$getMain === 'function') {
    const mainEl = raw.$getMain()
    if (mainEl instanceof HTMLElement) return mainEl
  }
  const rootEl: HTMLElement | null = raw instanceof HTMLElement ? raw : raw.$el instanceof HTMLElement ? raw.$el : null
  if (!rootEl) return null
  if (typeof rootEl.querySelector === 'function') {
    const inner = rootEl.querySelector('.uni-scroll-view .uni-scroll-view') ?? rootEl.querySelector('.uni-scroll-view')
    if (inner instanceof HTMLElement) return inner
  }
  return rootEl
}

function clearProgrammaticGuard() {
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
    // 使用至少 1px 偏移作为中间值，避免整数像素滚动引擎（如 WebKit/小程序/原生）把 0.01 截断为 0 导致重复跳转失效
    const fallbackDelta = maxScrollTop >= 1 ? (clamped === 0 ? 1 : clamped - 1) : clamped
    const intermediate = Math.abs(previous - clamped) >= 1 ? previous : fallbackDelta
    if (intermediate !== clamped) {
      pendingProgrammaticPrevious = intermediate
      pendingProgrammaticTarget = clamped
      effectiveAnimated.value = false
      scrollTopTarget.value = intermediate
      nextTick(() => {
        if (syncId !== programmaticSyncId) return
        effectiveAnimated.value = animated
        scrollTopTarget.value = clamped
        programmaticResetTimer = setTimeout(() => {
          if (syncId === programmaticSyncId) clearProgrammaticGuard()
        }, 60)
      })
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
  // 忽略二段归位中间态产生的异步陈旧回写，避免把逻辑视口拉回旧位置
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

function handleItemClick(slot: VirtualListRenderSlot) {
  if (!slot.active) return
  emit('item-click', {
    item: slot.item,
    index: slot.index,
    itemKey: slot.key
  })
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

    // #ifdef H5
    const domEl = resolveScrollContainerElement()
    if (domEl && typeof domEl.getBoundingClientRect === 'function') {
      const rectHeight = domEl.getBoundingClientRect().height
      if (Number.isFinite(rectHeight) && rectHeight > 0) {
        finish(rectHeight)
        return
      }
    }
    // #endif

    if (typeof uni === 'undefined' || typeof uni.createSelectorQuery !== 'function' || !proxy) {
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
        .in(proxy)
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
  // #ifdef H5
  if (typeof ResizeObserver === 'undefined') return
  const target = resolveScrollContainerElement()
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

function handleWindowResize() {
  if (!mounted) return
  void resize()
}

onMounted(() => {
  mounted = true
  void resize()
  nextTick(() => {
    setupResizeObserver()
  })
  if (typeof uni !== 'undefined' && typeof uni.onWindowResize === 'function') {
    uni.onWindowResize(handleWindowResize)
  }
})

onBeforeUnmount(() => {
  mounted = false
  resizeRequest++
  programmaticSyncId++
  clearProgrammaticGuard()
  disconnectResizeObserver()
  if (typeof uni !== 'undefined' && typeof uni.offWindowResize === 'function') {
    uni.offWindowResize(handleWindowResize)
  }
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
