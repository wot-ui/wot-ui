import { computed, inject, onBeforeUnmount, provide, ref, type ComputedRef, type InjectionKey } from 'vue'
import { useGlobalConfig } from '../../composables/use-global-config'
import { resolveCalendarViewTokens, resolvePanelMetrics, type CalendarViewTokens, type CalendarPanelMetrics } from './local-tokens'

interface PanelContext {
  token: ComputedRef<CalendarViewTokens>
  metrics: ComputedRef<CalendarPanelMetrics>
}
const panelKey: InjectionKey<PanelContext> = Symbol('wd-calendar-panel')

/** 每个面板独立拥有上下文；月份只读取，避免逐月注册尺寸监听。 */
export function usePanelContext(owner = false): PanelContext {
  const inherited = inject(panelKey, null)
  if (!owner && inherited) return inherited
  const token = usePanelTokens()
  const metrics = computed(() => resolvePanelMetrics(token.value))
  const context = { token, metrics }
  if (owner) provide(panelKey, context)
  return context
}

function readWindowWidth() {
  if (typeof uni !== 'undefined' && typeof uni.getWindowInfo === 'function') {
    const width = uni.getWindowInfo().windowWidth
    if (Number.isFinite(width) && width > 0) return width
  }
  return 375
}

/** 窗口宽度变化后重算 rpx；键盘等只改变高度时不打断用户的滚动位置。 */
export function usePanelTokens() {
  const { tokens } = useGlobalConfig()
  const viewportWidth = ref(readWindowWidth())
  const resize = () => {
    viewportWidth.value = readWindowWidth()
  }
  if (typeof uni !== 'undefined' && typeof uni.onWindowResize === 'function') uni.onWindowResize(resize)
  onBeforeUnmount(() => {
    if (typeof uni !== 'undefined' && typeof uni.offWindowResize === 'function') uni.offWindowResize(resize)
  })
  return computed(() => {
    void viewportWidth.value
    return resolveCalendarViewTokens(tokens.value)
  })
}
