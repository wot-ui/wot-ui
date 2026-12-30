<template>
  <view :class="['wd-swiper', props.customClass]" :style="props.customStyle">
    <!-- 直接使用原生 swiper 的 direction/vertical，不复制旧微信端的双向 scroll-view 包装。 -->
    <!-- #ifndef APP-IOS || APP-HARMONY || APP-ANDROID -->
    <!-- #ifdef MP-WEIXIN -->
    <view class="wd-swiper__touch-host" :style="swiperStyle" @touchstart="prepareNativeTouchMedia">
      <!-- #endif -->
      <swiper
        class="wd-swiper__track"
        :style="swiperStyle"
        :autoplay="swiperAutoplay"
        :current="nativeCurrent"
        :interval="props.interval"
        :duration="props.duration"
        :circular="props.loop"
        :vertical="props.direction === 'vertical'"
        :easing-function="props.easingFunction"
        :previous-margin="addUnit(props.previousMargin)"
        :next-margin="addUnit(props.nextMargin)"
        :display-multiple-items="props.displayMultipleItems"
        @change="handleChange"
        @animationfinish="handleAnimationfinish"
      >
        <swiper-item v-for="(entry, index) in mediaEntries" :key="entry.key" :class="itemSlotClass()" :style="itemStyle">
          <slot :item="entry.item" :index="index" :loaded="loadedMedia.has(entry.key)">
            <template v-if="loadedMedia.has(entry.key)">
              <template v-if="mediaType(entry.item) === 'video'">
                <video
                  :id="videoElementId(index)"
                  :style="mediaStyle"
                  :src="itemValue(entry.item)"
                  :poster="itemPoster(entry.item)"
                  :class="videoClass(index)"
                  :enable-progress-gesture="false"
                  :loop="props.videoLoop"
                  :muted="props.muted"
                  :autoplay="false"
                  object-fit="cover"
                  @play="handleVideoPlay(index, entry.key)"
                  @pause="handleVideoPause(index, entry.key)"
                  @ended="handleVideoEnded(index, entry.key)"
                  @error="handleVideoError(index, entry.key, $event)"
                  @click="handleClick(index, entry.item)"
                />
              </template>
              <template v-else>
                <!-- #ifdef MP-WEIXIN -->
                <image
                  :src="itemValue(entry.item)"
                  :class="imageClass(index)"
                  :style="mediaStyle"
                  :mode="props.imageMode"
                  :show-menu-by-longpress="props.showMenuByLongpress"
                  @click="handleClick(index, entry.item)"
                />
                <!-- #endif -->
                <!-- #ifndef MP-WEIXIN -->
                <image
                  :src="itemValue(entry.item)"
                  :class="imageClass(index)"
                  :style="mediaStyle"
                  :mode="props.imageMode"
                  @click="handleClick(index, entry.item)"
                />
                <!-- #endif -->
              </template>
              <text v-if="itemText(entry.item)" :class="['wd-swiper__text', props.customTextClass]" :style="textStyle">
                {{ itemText(entry.item) }}
              </text>
            </template>
          </slot>
        </swiper-item>
      </swiper>
      <!-- #ifdef MP-WEIXIN -->
    </view>
    <!-- #endif -->
    <!-- #endif -->
    <!-- #ifdef APP-IOS || APP-HARMONY || APP-ANDROID -->
    <view
      :id="trackId"
      ref="trackElement"
      class="wd-swiper__track"
      :style="swiperStyle + 'position:relative;overflow:hidden;'"
      @touchstart="track.touchStart"
      @touchmove="track.touchMove"
      @touchend="track.touchEnd"
      @touchcancel="track.touchCancel"
    >
      <view :style="track.laneStyle.value">
        <view v-for="(entry, index) in mediaEntries" :key="entry.key" :class="itemSlotClass()" :style="itemStyle + track.itemStyle(index)">
          <slot :item="entry.item" :index="index" :loaded="loadedMedia.has(entry.key)">
            <template v-if="loadedMedia.has(entry.key)">
              <template v-if="mediaType(entry.item) === 'video'">
                <video
                  :id="videoElementId(index)"
                  :style="mediaStyle"
                  :src="itemValue(entry.item)"
                  :poster="itemPoster(entry.item)"
                  :class="videoClass(index)"
                  :enable-progress-gesture="false"
                  :loop="props.videoLoop"
                  :muted="props.muted"
                  :autoplay="false"
                  object-fit="cover"
                  @play="handleVideoPlay(index, entry.key)"
                  @pause="handleVideoPause(index, entry.key)"
                  @ended="handleVideoEnded(index, entry.key)"
                  @error="handleVideoError(index, entry.key, $event)"
                  @click="handleClick(index, entry.item)"
                />
              </template>
              <template v-else>
                <!-- #ifdef MP-WEIXIN -->
                <image
                  :src="itemValue(entry.item)"
                  :class="imageClass(index)"
                  :style="mediaStyle"
                  :mode="props.imageMode"
                  :show-menu-by-longpress="props.showMenuByLongpress"
                  @click="handleClick(index, entry.item)"
                />
                <!-- #endif -->
                <!-- #ifndef MP-WEIXIN -->
                <image
                  :src="itemValue(entry.item)"
                  :class="imageClass(index)"
                  :style="mediaStyle"
                  :mode="props.imageMode"
                  @click="handleClick(index, entry.item)"
                />
                <!-- #endif -->
              </template>
              <text v-if="itemText(entry.item)" :class="['wd-swiper__text', props.customTextClass]" :style="textStyle">
                {{ itemText(entry.item) }}
              </text>
            </template>
          </slot>
        </view>
      </view>
    </view>
    <!-- #endif -->

    <template v-if="props.indicator">
      <slot name="indicator" :current="currentValue" :total="props.list.length"></slot>
      <wd-swiper-nav
        v-if="!hasIndicatorSlot()"
        :custom-class="props.customIndicatorClass"
        :type="swiperIndicator.type"
        :current="swiperIndicator.current"
        :total="swiperIndicator.total"
        :direction="swiperIndicator.direction"
        :indicator-position="swiperIndicator.indicatorPosition"
        :min-show-num="swiperIndicator.minShowNum"
        :show-controls="swiperIndicator.showControls"
        @change="handleIndicatorChange"
      />
    </template>
  </view>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useSlots, watch } from 'vue'
import { useSwiperPageLifecycle } from './page-lifecycle'
import WdSwiperNav from '../wd-swiper-nav/wd-swiper-nav.vue'
import type { SwiperIndicatorType } from '../wd-swiper-nav/types'
import { swiperProps, type DirectionType, type IndicatorPositionType, type SwiperIndicatorProps, type SwiperItem } from './types'
import { resolveItemPoster, resolveItemText, resolveItemValue, resolveMediaSignature, resolveMediaType } from './media'
import { createSwiperId, createVideoElementId } from './id'
import { createVideoContextCache, type SwiperVideoContext } from './video-contexts'
import { addUnit, styleToString } from '../../common/props'
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
import { useWebThemeScope } from '../../composables/use-web-theme-scope'
import { resolveWebSwiperTheme } from '../../styles/generated/theme-web-swiper.generated'
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
import { useGlobalConfig } from '../../composables/use-global-config'
// #endif
import type { ThemeToken } from '../../styles/theme'
import { readThemeToken } from '../../styles/theme-value'
// #ifdef APP-HARMONY
import { useMediaMembership } from './media-membership'
// #endif
import { useMediaWindow } from '../../composables/use-media-window'
// #ifdef WEB
import { useWebMediaGesture } from './web-media-gesture'
// #endif
// #ifdef APP-IOS || APP-HARMONY || APP-ANDROID
import { useSwiperTrack } from './track'
import type { PublicResizeObserver } from '../wd-resize/observer'
import { createTrackResizeObserver } from './track-observer'
import { createResizeMonitor, readResizeRect } from '../wd-resize/measure'
// #endif

defineOptions({
  name: 'wd-swiper',
  styleIsolation: 'isolated',
  externalClasses: [
    'custom-class',
    'custom-indicator-class',
    'custom-image-class',
    'custom-prev-image-class',
    'custom-next-image-class',
    'custom-item-class',
    'custom-prev-class',
    'custom-next-class',
    'custom-text-class'
  ]
})

type VideoState = 'idle' | 'playing' | 'paused' | 'ended' | 'error'

interface SwiperChangeDetail {
  current: number
  source: string
}

interface SwiperChangeEvent {
  detail: SwiperChangeDetail
}

interface ResolvedIndicator {
  current: number
  total: number
  direction: DirectionType
  indicatorPosition: IndicatorPositionType
  type: SwiperIndicatorType
  minShowNum: number
  showControls: boolean
}

const props = defineProps(swiperProps)
const emit = defineEmits<{
  click: [payload: { index: number; item: string | SwiperItem }]
  change: [payload: { current: number; source: string }]
  animationfinish: [payload: { current: number; source: string }]
  'update:current': [current: number]
}>()

const slots = useSlots()
const instance = getCurrentInstance()
/** 公开组件作用域；video 上下文只在这里查询，不能退化成页面栈顶作用域。 */
const scope = instance?.proxy ?? undefined
let themeConfigContext: ReturnType<typeof useWebThemeScope<keyof ReturnType<typeof resolveWebSwiperTheme>>> | ReturnType<typeof useGlobalConfig>
// #ifdef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useWebThemeScope(resolveWebSwiperTheme)
// #endif
// #ifndef WEB || MP-WEIXIN || MP-ALIPAY
themeConfigContext = useGlobalConfig()
// #endif
const { tokens: themeTokens } = themeConfigContext
const token = (name: ThemeToken) => readThemeToken(themeTokens.value, name)

const swiperId = createSwiperId()
interface MediaEntry {
  item: string | SwiperItem
  signature: string
  key: number
}
let mediaRevision = 0
let previousEntries: MediaEntry[] = []
/** 换源时创建新的原生节点身份；旧节点迟到事件不能污染同索引的新视频。 */
const mediaEntries = computed(() => {
  const signatures = resolveMediaSignature(props.list, props.valueKey)
  previousEntries = props.list.map((item, index) => ({
    item,
    signature: signatures[index],
    key: previousEntries[index]?.signature === signatures[index] ? previousEntries[index].key : ++mediaRevision
  }))
  return previousEntries
})
const videoContexts = createVideoContextCache({
  scope: () => scope,
  warn: (message) => console.warn(message)
})

/** 受控值、原生值、导航显示值分离：三者只在各自需要时同步，避免 feedback 循环。 */
const nativeCurrent = ref(0)
const currentValue = ref(0)
// #ifdef WEB || MP-WEIXIN
const webMediaRange = ref<readonly [number, number]>()
// #endif
const mediaKeys = computed(() => mediaEntries.value.map((entry) => entry.key))
const loadedMedia =
  // #ifdef APP-HARMONY
  useMediaMembership(
    () => mediaKeys.value,
    () => props.lazyLoad && mediaKeys.value.length > 3,
    // #endif
    useMediaWindow(
      () => mediaKeys.value,
      () => currentValue.value,
      () => props.displayMultipleItems,
      () => props.loop,
      () => props.lazyLoad,
      // #ifdef WEB || MP-WEIXIN || APP-IOS || APP-HARMONY || APP-ANDROID
      () => {
        let range: readonly [number, number] | undefined
        // #ifdef WEB || MP-WEIXIN
        range = webMediaRange.value
        // #endif
        // #ifdef APP-IOS || APP-HARMONY || APP-ANDROID
        range = track.mediaRange.value
        // #endif
        return range
      }
      // #endif
    )
    // #ifdef APP-HARMONY
  )
// #endif
const videoStates = ref<Record<number, VideoState>>({})

// #ifdef WEB
useWebMediaGesture(
  () => scope?.$el,
  () => props.lazyLoad,
  () => props.direction === 'vertical',
  () => props.displayMultipleItems,
  (start, end) => {
    const range = webMediaRange.value
    if (!range || range[0] !== start || range[1] !== end) webMediaRange.value = [start, end]
  }
)
// #endif

let disposed = false
let pageVisible = true
let videoWarned = false
let adjustWarned = false
let playRequest = 0

/** 空列表没有合法下标；越界时 loop 环绕、非 loop 收敛到边界。 */
function normalizeIndex(value: number): number {
  const total = props.list.length
  if (total <= 0) return 0
  if (!Number.isFinite(value)) return 0
  const index = Math.trunc(value)
  // #ifdef WEB
  const visible = Number.isFinite(props.displayMultipleItems) ? Math.max(1, Math.round(props.displayMultipleItems)) : 1
  if (total <= visible) return 0
  // Web 原生 swiper 的受控 current 不会限制多项窗口末端，组件需避免越过最后完整窗口。
  if (!props.loop) return Math.max(0, Math.min(index, total - visible))
  // #endif
  if (index < 0) return props.loop ? total - 1 : 0
  if (index >= total) return props.loop ? 0 : total - 1
  return index
}

nativeCurrent.value = normalizeIndex(props.current)
currentValue.value = nativeCurrent.value

const isPlainObject = (value: unknown): value is SwiperIndicatorProps => typeof value === 'object' && value !== null && !Array.isArray(value)

const isVideoIndex = (index: number): boolean => {
  if (index < 0 || index >= props.list.length) return false
  return !hasDefaultSlot() && mediaType(props.list[index]) === 'video'
}

const hasDefaultSlot = () => !!slots.default
const hasIndicatorSlot = () => !!slots.indicator

/** 旧版把 customItemClass 与上一项/下一项类名都拼在媒体节点上，这里保持同一落点。 */
function siblingClass(index: number): string {
  const total = props.list.length
  if (total <= 0) return ''
  const current = currentValue.value
  const isPrev = (current - 1 + total) % total === index
  const isNext = (current + 1 + total) % total === index
  if (isNext) return props.customNextClass || props.customNextImageClass
  if (isPrev) return props.customPrevClass || props.customPrevImageClass
  return ''
}

function itemSlotClass() {
  return ['wd-swiper__item', hasDefaultSlot() ? 'wd-swiper__item--slot' : ''].filter(Boolean).join(' ')
}

function imageClass(index: number) {
  return ['wd-swiper__image', props.customImageClass, props.customItemClass, siblingClass(index)].filter(Boolean).join(' ')
}

function videoClass(index: number) {
  return ['wd-swiper__video', props.customItemClass, siblingClass(index)].filter(Boolean).join(' ')
}

function mediaType(item: string | SwiperItem) {
  return resolveMediaType(item, props.valueKey)
}

function itemValue(item: string | SwiperItem) {
  return resolveItemValue(item, props.valueKey)
}

function itemPoster(item: string | SwiperItem) {
  return resolveItemPoster(item)
}

function itemText(item: string | SwiperItem) {
  return resolveItemText(item, props.textKey)
}

function videoElementId(index: number) {
  return `${createVideoElementId(swiperId, index)}-${mediaEntries.value[index]?.key ?? 0}`
}

const swiperStyle = computed(() => {
  const radius = props.radius !== undefined && props.radius !== null ? addUnit(props.radius) : token('swiper-border-radius')
  return styleToString({ height: addUnit(props.height), 'border-radius': radius })
})

const mediaStyle = computed(() => {
  let height = addUnit(props.height)
  // #ifdef MP-WEIXIN || APP-ANDROID
  // 媒体随子项高度布局，兼容纵向同时显示多项。
  height = '100%'
  // #endif
  return styleToString({ height })
})

const itemStyle = computed(() => styleToString({ padding: token('swiper-item-padding') }))

const textStyle = computed(
  () =>
    styleToString({
      position: 'absolute',
      right: token('swiper-item-text-spacing'),
      top: token('swiper-item-text-spacing'),
      color: token('swiper-item-text-color'),
      'font-size': token('swiper-item-text-font-size')
    }) + props.customTextStyle
)

const hasPlayingVideo = computed(() => Object.values(videoStates.value).some((state) => state === 'playing'))

/** stopAutoplayWhenVideoPlay 只在确有视频进入播放态后暂停轮播，事件恢复后自动继续。 */
const swiperAutoplay = computed(() => {
  if (!props.autoplay) return false
  if (props.stopAutoplayWhenVideoPlay && hasPlayingVideo.value) return false
  return true
})

// #ifdef APP-IOS || APP-HARMONY || APP-ANDROID
const trackId = `wd-swiper-track-${swiperId}`
const trackElement = ref<unknown>(null)
const trackWidth = ref(0),
  trackHeight = ref(0),
  trackVisible = ref(true)
let trackObserver: PublicResizeObserver | null = null
let trackObserverRetry: ReturnType<typeof setTimeout> | undefined
let trackObserverAttempts = 0
function trackMargin(value: string | number): number {
  if (typeof value === 'number') return Number.isFinite(value) ? Math.max(0, value) : 0
  const text = value.trim(),
    number = parseFloat(text)
  if (!Number.isFinite(number)) return 0
  if (text.endsWith('rpx')) return Math.max(0, uni.upx2px(number))
  return Math.max(0, number)
}
const track = useSwiperTrack(
  {
    get total() {
      return props.list.length
    },
    get multiple() {
      return props.displayMultipleItems
    },
    get current() {
      return nativeCurrent.value
    },
    get vertical() {
      return props.direction === 'vertical'
    },
    get loop() {
      return props.loop
    },
    get width() {
      return trackWidth.value
    },
    get height() {
      return trackHeight.value
    },
    get before() {
      return trackMargin(props.previousMargin)
    },
    get after() {
      return trackMargin(props.nextMargin)
    },
    get duration() {
      return props.duration
    },
    get autoplay() {
      return swiperAutoplay.value
    },
    get interval() {
      return props.interval
    },
    get easing() {
      return props.easingFunction
    },
    get active() {
      return trackVisible.value && trackWidth.value > 0 && trackHeight.value > 0
    }
  },
  (type, detail) => {
    if (type === 'change') {
      handleChange({ detail })
      nativeCurrent.value = currentValue.value
    } else handleAnimationfinish({ detail })
  }
)
const trackMonitor = createResizeMonitor({
  read: (done) => readResizeRect(scope, trackId, done),
  onMeasure: (rect) => {
    trackWidth.value = rect.width
    trackHeight.value = rect.height
  }
})
function requestTrackMeasure() {
  if (!disposed && trackVisible.value) void trackMonitor.request()
}
function observeTrack() {
  if (disposed || !trackVisible.value || trackObserver) return
  trackObserver = createTrackResizeObserver(trackElement.value, requestTrackMeasure, trackId)
  if (!trackObserver && trackObserverAttempts++ < 5) trackObserverRetry = setTimeout(observeTrack, 80)
}
onMounted(() => {
  requestTrackMeasure()
  observeTrack()
})
useSwiperPageLifecycle(
  () => {
    trackVisible.value = true
    requestTrackMeasure()
    observeTrack()
  },
  () => {
    trackVisible.value = false
    trackMonitor.cancel()
    trackObserver?.disconnect()
    trackObserver = null
    if (trackObserverRetry !== undefined) clearTimeout(trackObserverRetry)
  }
)
watch(
  () => [props.height, props.customStyle],
  () => {
    void nextTick(requestTrackMeasure)
  }
)
onBeforeUnmount(() => {
  trackMonitor.dispose()
  trackObserver?.disconnect()
  trackObserver = null
  if (trackObserverRetry !== undefined) clearTimeout(trackObserverRetry)
})
// #endif

const swiperIndicator = computed<ResolvedIndicator>(() => {
  const total = props.list.length
  const indicator: ResolvedIndicator = {
    current: Number.isFinite(currentValue.value) ? currentValue.value : 0,
    total: Number.isFinite(total) ? total : 0,
    direction: props.direction || 'horizontal',
    indicatorPosition: props.indicatorPosition || 'bottom',
    type: 'dots',
    minShowNum: 2,
    showControls: false
  }
  if (isPlainObject(props.indicator)) {
    // 旧版只消费这三个字段，且 minShowNum=0 会被 ||2 覆盖成 2；本轮保留该行为并记录。
    indicator.type = props.indicator.type || 'dots'
    indicator.minShowNum = props.indicator.minShowNum || 2
    indicator.showControls = props.indicator.showControls || false
  }
  return indicator
})

function setVideoState(index: number, state: VideoState) {
  const next = { ...videoStates.value }
  if (state === 'idle') delete next[index]
  else next[index] = state
  videoStates.value = next
}

function pruneVideoStates(total: number) {
  const next: Record<number, VideoState> = {}
  for (const [key, state] of Object.entries(videoStates.value)) {
    const index = Number(key)
    if (index < total && state !== 'idle') next[index] = state
  }
  videoStates.value = next
}

function pauseContext(index: number, context: SwiperVideoContext) {
  try {
    context.pause()
  } catch (error) {
    console.warn(`wd-swiper: 暂停第 ${index} 项视频失败：${String(error)}`)
  }
  setVideoState(index, 'paused')
}

/** 只对已持有上下文的索引调用 pause，避免为“停止”额外创建从未播放过的上下文。 */
function pauseVideo(index: number) {
  const context = videoContexts.has(index) ? videoContexts.get(index, videoElementId(index)) : null
  if (context) pauseContext(index, context)
  else if (videoStates.value[index] === 'playing') setVideoState(index, 'paused')
}

function stopAllVideos() {
  videoContexts.clear((index, context) => pauseContext(index, context))
  videoStates.value = {}
}

/**
 * 仅活动项收到播放请求：原生 autoplay 固定为 false，避免旧版把 autoplay 绑到每个 video，
 * 造成后台多项同时自动播放。play() 只是请求，是否成功以 play 事件为准。
 */
function startVideo(index: number) {
  if (disposed || !pageVisible || !props.autoplayVideo || !isVideoIndex(index)) return
  const context = videoContexts.get(index, videoElementId(index))
  if (!context) return
  try {
    context.play()
  } catch (error) {
    console.warn(`wd-swiper: 请求播放第 ${index} 项视频失败：${String(error)}`)
  }
}

/** 切换、动态列表、挂载与页面恢复共用同一套起始逻辑。 */
function syncActiveVideo() {
  const request = ++playRequest
  void nextTick().then(() => {
    if (disposed || !pageVisible || request !== playRequest) return
    const index = currentValue.value
    if (!props.autoplayVideo || !isVideoIndex(index)) return
    // #ifdef APP
    // nextTick 不保证原生 video 已进入布局；首次创建上下文前等节点查询完成，避免初次 play 被忽略。
    if (!videoContexts.has(index)) {
      const key = mediaEntries.value[index].key
      uni
        .createSelectorQuery()
        .in(scope)
        .select('#' + videoElementId(index))
        .boundingClientRect()
        .exec((result) => {
          if (disposed || !pageVisible || request !== playRequest || currentValue.value !== index || !isCurrentMedia(index, key)) return
          // 等待期间手动播放会建立上下文，不再用迟到的自动请求覆盖用户的播放/暂停选择。
          if (result[0] != null && !videoContexts.has(index)) startVideo(index)
        })
      return
    }
    // #endif
    startVideo(index)
  })
}

// #ifdef MP-WEIXIN
// 微信多项拖动可能一次越过邻近窗口；首次触摸后优先保证所有途经媒体可见。
function prepareNativeTouchMedia() {
  if (!disposed && props.lazyLoad && props.list.length > 0) webMediaRange.value = [0, props.list.length - 1]
}
// #endif

function updateCurrent(current: number, force: boolean) {
  // #ifdef WEB
  current = normalizeIndex(current)
  // #endif
  const previous = currentValue.value
  // #ifdef WEB || MP-WEIXIN
  if (props.lazyLoad && props.duration > 0 && previous !== current) {
    const total = props.list.length
    let target = current
    if (props.loop && Math.abs(current - previous) > total / 2) target += current < previous ? total : -total
    // 原生轨道会经过中间项；中断动画时公开 API 不提供当前位置，覆盖两条可能路径。
    webMediaRange.value = webMediaRange.value ? [0, total - 1] : [previous, target]
  } else webMediaRange.value = undefined
  // #endif
  currentValue.value = current
  if (force) nativeCurrent.value = current
  emit('update:current', current)
  if (previous !== current) handleVideoChange(previous, current)
}

function navTo(index: number) {
  if (disposed || props.list.length <= 0) return
  // #ifdef WEB
  index = normalizeIndex(index)
  // #endif
  if (index === currentValue.value) {
    // 显示值已到位但原生值落后时只同步原生绑定，不重复发 update。
    if (index !== nativeCurrent.value) nativeCurrent.value = index
    return
  }
  updateCurrent(index, true)
}

function goToStart() {
  navTo(0)
}

function goToEnd() {
  navTo(props.list.length - 1)
}

/** 原生 change：先 change，再仅在值不同时 update:current，最后处理视频切换。 */
function handleChange(event: SwiperChangeEvent) {
  if (disposed) return
  const { current: rawCurrent, source } = event.detail
  const current = normalizeIndex(rawCurrent)
  emit('change', { current: rawCurrent, source })
  if (current !== currentValue.value) {
    // #ifdef WEB || MP-WEIXIN
    // 手势途经媒体已加载；结束时按旧值到新值补齐，避免把手势范围当成被打断的程序动画。
    if (source === 'touch') webMediaRange.value = undefined
    // #endif
    const force = source === 'autoplay' || source === 'touch'
    updateCurrent(current, force)
  }
}

function handleVideoChange(previous: number, current: number) {
  if (props.stopPreviousVideo) pauseVideo(previous)
  syncActiveVideo()
}

/** animationfinish：先补必要的 update:current，再发事件。 */
function handleAnimationfinish(event: SwiperChangeEvent) {
  if (disposed) return
  const { current: rawCurrent, source } = event.detail
  const current = normalizeIndex(rawCurrent)
  if (current !== currentValue.value) {
    const force = source === 'autoplay' || source === 'touch'
    updateCurrent(current, force)
  }
  // #ifdef WEB || MP-WEIXIN
  webMediaRange.value = undefined
  // #endif
  emit('animationfinish', { current: rawCurrent, source })
}

/** 导航按钮只在 loop 时环绕，非 loop 保持原位；空列表与模 0 直接忽略。 */
function handleIndicatorChange({ dir }: { dir: 'prev' | 'next' }) {
  if (disposed) return
  const total = props.list.length
  if (total <= 0) return
  let next = dir === 'next' ? currentValue.value + 1 : currentValue.value - 1
  if (props.loop) next = ((next % total) + total) % total
  else if (next < 0 || next >= total) return
  navTo(next)
}

function handleClick(index: number, item: string | SwiperItem) {
  emit('click', { index, item })
}

function isCurrentMedia(index: number, key: number) {
  return !disposed && isVideoIndex(index) && mediaEntries.value[index]?.key === key
}

function handleVideoPlay(index: number, key: number) {
  if (!isCurrentMedia(index, key)) return
  // 手动播放也必须持有上下文，否则隐藏/卸载时没有可暂停的播放器。
  const context = videoContexts.get(index, videoElementId(index))
  if (!pageVisible || (props.stopPreviousVideo && index !== currentValue.value)) {
    if (context) pauseContext(index, context)
    return
  }
  setVideoState(index, 'playing')
}

/** 迟到 pause 只影响它自己的索引，不能覆盖新活动项的播放态。 */
function handleVideoPause(index: number, key: number) {
  if (!isCurrentMedia(index, key) || !pageVisible) return
  if (videoStates.value[index] === 'playing') setVideoState(index, 'paused')
}

function handleVideoEnded(index: number, key: number) {
  if (!isCurrentMedia(index, key) || !pageVisible) return
  setVideoState(index, 'ended')
}

function handleVideoError(index: number, key: number, event: unknown) {
  if (!isCurrentMedia(index, key) || !pageVisible) return
  setVideoState(index, 'error')
  if (!videoWarned) {
    videoWarned = true
    const detail = typeof event === 'object' && event !== null ? (event as { detail?: { errMsg?: string } }).detail : undefined
    const message = detail && typeof detail.errMsg === 'string' ? `：${detail.errMsg}` : ''
    console.warn(`wd-swiper: 第 ${index} 项视频播放出错，请检查远端地址与平台编解码支持${message}`)
  }
}

watch(
  () => props.current,
  (value) => {
    if (disposed) return
    if (props.list.length <= 0) {
      currentValue.value = 0
      nativeCurrent.value = 0
      return
    }
    if (!Number.isFinite(value)) {
      navTo(0)
      return
    }
    if (value < 0) props.loop ? goToEnd() : goToStart()
    else if (value >= props.list.length) props.loop ? goToStart() : goToEnd()
    else navTo(normalizeIndex(value))
  }
)

const mediaSignature = computed(() => resolveMediaSignature(props.list, props.valueKey))

/**
 * 动态列表：删除活动项或缩短列表时收敛到合法下标并同步父级；
 * 被删除/改为图片的索引先停播再释放上下文，避免持有失效引用。
 */
watch(mediaSignature, (next, previous) => {
  if (disposed) return
  // #ifdef WEB || MP-WEIXIN
  webMediaRange.value = undefined
  // #endif
  const total = props.list.length
  videoContexts.releaseFrom(total, (index, context) => pauseContext(index, context))
  pruneVideoStates(total)

  const previousSignature = previous || []
  let activeBecameVideo = false
  for (let index = 0; index < next.length; index++) {
    if (next[index] === previousSignature[index]) continue
    const isVideo = next[index].split(':')[1] === 'video'
    const context = videoContexts.has(index) ? videoContexts.get(index, videoElementId(index)) : null
    // 旧媒体被替换/移除前先停播，避免状态已重置但后台仍在播放。
    if (context) pauseContext(index, context)
    videoContexts.release(index)
    if (!isVideo) {
      // 媒体从视频改为图片：先停播再释放上下文，不能留下无人持有的播放器。
      videoContexts.release(index)
      setVideoState(index, 'idle')
    } else if (index === currentValue.value) {
      setVideoState(index, 'idle')
      activeBecameVideo = true
    } else {
      setVideoState(index, 'idle')
    }
  }

  if (total <= 0) {
    if (currentValue.value !== 0) updateCurrent(0, true)
    else nativeCurrent.value = 0
    return
  }

  if (currentValue.value >= total || currentValue.value < 0) {
    const target = props.loop ? 0 : total - 1
    updateCurrent(target, true)
  } else if (activeBecameVideo) {
    syncActiveVideo()
  }
})

// #ifdef WEB
// 先处理换源和被删除的视频上下文，再调整窗口，避免对同一被移除视频重复 pause。
watch(
  () => [props.list.length, props.displayMultipleItems, props.loop],
  () => {
    const current = normalizeIndex(currentValue.value)
    if (current !== currentValue.value) navTo(current)
  }
)
// #endif

/** 旧版仅支付宝支持 adjust-height / adjust-vertical-height；x 无对应原生属性，显式使用时告警而非静默假装。 */
watch(
  () => [props.adjustHeight, props.adjustVerticalHeight, props.snapToEdge],
  () => {
    if (adjustWarned) return
    if (props.adjustHeight !== 'highest' || props.adjustVerticalHeight || props.snapToEdge) {
      adjustWarned = true
      console.warn(
        'wd-swiper: adjustHeight / adjustVerticalHeight / snapToEdge 在 uni-app x 目标端没有对应原生能力，当前不生效；详见 03-handoff.md 的平台矩阵。'
      )
    }
  },
  { immediate: true }
)

/** 打开 autoplay-video 时立即给当前活动视频一次播放请求；关闭只影响后续自动请求，不打断已播放的视频。 */
watch(
  () => props.autoplayVideo,
  (value) => {
    if (value) syncActiveVideo()
  }
)

onMounted(() => {
  syncActiveVideo()
})

useSwiperPageLifecycle(
  () => {
    const wasHidden = !pageVisible
    pageVisible = true
    if (wasHidden && props.autoplayVideo) syncActiveVideo()
  },
  () => {
    pageVisible = false
    stopAllVideos()
  }
)

onBeforeUnmount(() => {
  disposed = true
  stopAllVideos()
  // 原生回调释放可能晚于组件卸载，先清空本实例持有的媒体快照。
  previousEntries.length = 0
  mediaKeys.value.length = 0
})
</script>

<style lang="scss">
@use './index.scss';
</style>
