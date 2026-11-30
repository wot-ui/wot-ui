import { onUnmounted, ref, type Ref } from 'vue'
import type { LoadMoreState } from '../../uni_modules/wot-ui-x/components/wd-loadmore/types'

/** 每次请求增加的条数。 */
export const LOADMORE_STEP = 15
/** 页面允许加载的最大条数。 */
export const LOADMORE_MAX = 60
/** 单次模拟请求的耗时。 */
export const LOADMORE_DELAY = 200

const TEXT_PREFIX = '这是一条测试'

export interface LoadmoreDemo {
  state: Ref<LoadMoreState>
  num: Ref<number>
  max: number
  start: () => void
  reload: () => void
  reachBottom: () => void
  dispose: () => void
}

/**
 * 复刻旧 Demo 的文案表达式：`'这是一条测试' + index + 1`。
 * 后一个 1 是字符串拼接而非加法，首行得到“这是一条测试11”；迁移保留该实际结果。
 */
export function formatLoadmoreItem(index: number): string {
  return TEXT_PREFIX + index + 1
}

/**
 * 页面级请求锁与状态机，不进入组件契约。
 * 200ms 内的重复触发合并为一次请求，保证不超过 60 条；dispose 后不再写状态。
 */
export function createLoadmoreDemo(): LoadmoreDemo {
  const state = ref<LoadMoreState>('loading')
  const num = ref(0)
  const max = LOADMORE_MAX
  let timer: ReturnType<typeof setTimeout> | null = null
  let pending = false
  let disposed = false

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    pending = false
  }

  function request() {
    if (pending || disposed) return
    pending = true
    timer = setTimeout(() => {
      timer = null
      pending = false
      if (disposed) return
      num.value = Math.min(num.value + LOADMORE_STEP, max)
      state.value = 'loading'
    }, LOADMORE_DELAY)
  }

  function start() {
    request()
  }

  function reload() {
    // 与组件一致：只有 error 的 reload 才发起请求；pending 期间重复点击合并。
    if (state.value !== 'error') return
    request()
  }

  function reachBottom() {
    if (pending) return
    if (num.value === max - LOADMORE_STEP) {
      state.value = 'error'
      return
    }
    if (num.value < max) {
      request()
      return
    }
    if (num.value === max) state.value = 'finished'
  }

  function dispose() {
    disposed = true
    clearTimer()
  }

  return { state, num, max, start, reload, reachBottom, dispose }
}

/** 页面组合式入口：卸载时取消计时器，避免晚回调写已销毁页面的状态。 */
export function useLoadmoreDemo(): LoadmoreDemo {
  const demo = createLoadmoreDemo()
  onUnmounted(demo.dispose)
  return demo
}
