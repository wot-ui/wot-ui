<template>
  <view class="page-signature-landscape" :style="pageStyle">
    <view v-if="inited" class="page-signature-landscape__stage" :style="stageStyle">
      <view class="page-signature-landscape__toolbar">
        <wd-button size="small" variant="plain" custom-style="margin-right:12px;" text="返回" @click="goBack" />
        <text class="page-signature-landscape__title">横屏签名</text>
        <text class="page-signature-landscape__status">{{ status }}</text>
      </view>

      <view class="page-signature-landscape__board" :style="boardStyle">
        <wd-signature
          :width="canvasWidth"
          :height="canvasHeight"
          enable-history
          pressure
          background-color="#f5f5f5"
          :touch-rotation="touchRotation"
          @confirm="handleConfirm"
          @clear="handleClear"
        >
          <template #footer="{ clear, confirm, canUndo, canRedo, revoke, restore }">
            <view class="page-signature-landscape__actions">
              <wd-button size="small" variant="plain" custom-style="margin-right:12px;" :disabled="!canUndo" text="撤回" @click="revoke" />
              <wd-button size="small" variant="plain" custom-style="margin-right:12px;" :disabled="!canRedo" text="恢复" @click="restore" />
              <wd-button size="small" variant="plain" custom-style="margin-right:12px;" text="清除" @click="clear" />
              <wd-button size="small" custom-style="margin-right:12px;" text="完成" @click="confirm" />
            </view>
          </template>
        </wd-signature>
      </view>
    </view>
  </view>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import WdButton from '../../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdSignature from '../../uni_modules/wot-ui-x/components/wd-signature/wd-signature.vue'
import type { SignatureResult, SignatureTouchRotation } from '../../uni_modules/wot-ui-x/components/wd-signature/types'

/** 旧页尺寸常量：`$padding-ultra-spacious` 48px、`$padding-ultra-loose` 24px；x variable.scss 未生成前者。 */
const ACTION_WIDTH = 48
const TOOLBAR_HEIGHT = 44
const FOOTER_HEIGHT = 48
const GAP = 8
/** 组件内容区边框来自 `signature-border` 的 `stroke-main`（1px）；画布实际左上角因此内移 1px。 */
const BOARD_BORDER = 1

const props = defineProps<{ nativeViewport?: { width: number; height: number } }>()
const inited = ref<boolean>(false)
const windowWidth = ref<number>(0)
const windowHeight = ref<number>(0)
const safeTop = ref<number>(0)
const safeBottom = ref<number>(0)
const safeLeft = ref<number>(0)
const safeRight = ref<number>(0)
const status = ref<string>('在画布上书写，完成后点“完成”预览导出图片')

// 原生横屏路由使用页面尺寸。其余路由在竖屏视口内保留旋转布局。
const rotateStage = computed(() => props.nativeViewport === undefined && windowWidth.value < windowHeight.value)
const stageWidth = computed(() => {
  const width = rotateStage.value ? windowHeight.value - safeTop.value - safeBottom.value : windowWidth.value - safeLeft.value - safeRight.value
  return Math.max(1, width)
})
const stageHeight = computed(() => Math.max(1, rotateStage.value ? windowWidth.value : windowHeight.value - safeTop.value - safeBottom.value))
const boardLeft = computed(() => (rotateStage.value ? ACTION_WIDTH : GAP))
const boardRight = computed(() => (rotateStage.value ? 0 : GAP + BOARD_BORDER * 2))
const canvasWidth = computed(() => Math.max(1, stageWidth.value - boardLeft.value - boardRight.value))
const canvasHeight = computed(() => Math.max(1, stageHeight.value - TOOLBAR_HEIGHT - GAP - FOOTER_HEIGHT - GAP))

const pageStyle = computed(() => `width:${windowWidth.value}px;height:${windowHeight.value}px;`)
const boardStyle = computed(() => `width:${canvasWidth.value + BOARD_BORDER * 2}px;margin-left:${boardLeft.value}px;margin-top:${GAP}px;`)

const stageStyle = computed(() => {
  const size = `width:${stageWidth.value}px;height:${stageHeight.value}px;`
  if (!rotateStage.value) return `left:${safeLeft.value}px;top:${safeTop.value}px;${size}`
  return (
    `left:${(windowWidth.value - stageWidth.value) / 2}px;top:${safeTop.value + (stageWidth.value - stageHeight.value) / 2}px;` +
    `${size}transform:rotate(-90deg);transform-origin:center center;`
  )
})

/**
 * 触点反变换参数：
 * - pivot 是舞台中心（旋转不动点），即可用安全区中心；
 * - origin 是 pivot 在画布本地坐标系中的位置（画布左上角为原点）。
 * 画布实际左上角 = 左边距 48 + 内容区边框 1、工具条 44 + 间距 8 + 边框 1。
 */
const touchRotation = computed<SignatureTouchRotation | undefined>(() => {
  if (!rotateStage.value) return undefined
  return {
    angle: -90,
    pivotX: windowWidth.value / 2,
    pivotY: safeTop.value + stageWidth.value / 2,
    originX: stageWidth.value / 2 - boardLeft.value - BOARD_BORDER,
    originY: stageHeight.value / 2 - TOOLBAR_HEIGHT - GAP - BOARD_BORDER
  }
})

function readWindowSize(viewport?: { width: number; height: number }) {
  let width = 375
  let height = 812
  let top = 0
  let bottom = 0
  let left = 0
  let right = 0
  try {
    const info = typeof uni !== 'undefined' && typeof uni.getWindowInfo === 'function' ? uni.getWindowInfo() : null
    if (info && typeof info.windowWidth === 'number' && info.windowWidth > 0) width = info.windowWidth
    if (info && typeof info.windowHeight === 'number' && info.windowHeight > 0) height = info.windowHeight
    if (info?.safeAreaInsets) {
      top = Math.max(0, info.safeAreaInsets.top || 0)
      bottom = Math.max(0, info.safeAreaInsets.bottom || 0)
      left = Math.max(0, info.safeAreaInsets.left || 0)
      right = Math.max(0, info.safeAreaInsets.right || 0)
    }
    // 微信模拟器的窗口信息可能仍按竖屏报告刘海。横向两侧都预留安全距离。
    // #ifdef MP-WEIXIN
    if (viewport && viewport.width > viewport.height && width < height) {
      left = Math.max(left, top, bottom)
      right = Math.max(right, top, bottom)
    }
    // #endif
  } catch {
    // 窗口信息不可用时仍可按默认尺寸展示画布。
  }
  return { width: viewport?.width ?? width, height: viewport?.height ?? height, top, bottom, left, right }
}

function refreshWindowSize(viewport?: { width: number; height: number }) {
  const size = readWindowSize(viewport)
  windowWidth.value = size.width
  windowHeight.value = size.height
  safeTop.value = size.top
  safeBottom.value = size.bottom
  safeLeft.value = size.left
  safeRight.value = size.right
}

let resizeSubscribed = false

watch(
  () => props.nativeViewport,
  (viewport) => {
    if (!viewport || viewport.width <= 0 || viewport.height <= 0) return
    refreshWindowSize(viewport)
    inited.value = true
  },
  { immediate: true }
)

function handleWindowResize() {
  refreshWindowSize()
}

onMounted(() => {
  if (props.nativeViewport !== undefined) return
  refreshWindowSize()
  inited.value = true
  try {
    if (typeof uni !== 'undefined' && typeof uni.onWindowResize === 'function') {
      uni.onWindowResize(handleWindowResize)
      resizeSubscribed = true
    }
  } catch {
    resizeSubscribed = false
  }
})

onBeforeUnmount(() => {
  if (!resizeSubscribed) return
  resizeSubscribed = false
  try {
    if (typeof uni !== 'undefined' && typeof uni.offWindowResize === 'function') {
      uni.offWindowResize(handleWindowResize)
    }
  } catch {
    // 取消订阅失败不阻断页面卸载。
  }
})

function goBack() {
  uni.navigateBack({
    delta: 1,
    fail: () => {
      // 直接打开/刷新横屏页时没有历史栈；回到签名首页，保留可继续操作的入口。
      uni.redirectTo({ url: '/pages/signature/index' })
    }
  })
}

function handleConfirm(result: SignatureResult) {
  status.value = result.success ? `已导出 ${result.width}×${result.height}` : '导出失败（结果 success=false）'
  if (!result.success) return
  uni.previewImage({ urls: [result.tempFilePath] })
}

function handleClear() {
  status.value = '已清除，可重新签名'
}
</script>

<style lang="scss">
@use '../../uni_modules/wot-ui-x/styles/generated/variable.scss' as *;

.page-signature-landscape {
  position: relative;
  overflow: hidden;
  background-color: $filled-oppo;
}

.page-signature-landscape__stage {
  position: absolute;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background-color: $filled-oppo;
}

.page-signature-landscape__toolbar {
  display: flex;
  flex-direction: row;
  align-items: center;
  width: 100%;
  height: 44px;
  padding: $padding-zero $padding-loose;
  box-sizing: border-box;
}

.page-signature-landscape__title {
  display: flex;
  font-size: $typography-body-size-main;
  line-height: $typography-body-line-height-size-main;
  font-weight: $font-weight-medium;
  color: $text-main;
}

.page-signature-landscape__status {
  display: flex;
  flex: 1;
  margin-left: $spacing-loose;
  font-size: $typography-label-size-main;
  color: $text-secondary;
}

.page-signature-landscape__board {
  display: flex;
  flex-direction: column;
}

.page-signature-landscape__actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: flex-end;
  width: 100%;
  height: 40px;
}
</style>
