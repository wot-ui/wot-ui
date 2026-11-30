import { ref } from 'vue'

/** 旧 Demo 的 A-Z 列表，顺序与文案保持不变。 */
export const FLOATING_PANEL_CELLS = [
  'A',
  'B',
  'C',
  'D',
  'E',
  'F',
  'G',
  'H',
  'I',
  'J',
  'K',
  'L',
  'M',
  'N',
  'O',
  'P',
  'Q',
  'R',
  'S',
  'T',
  'U',
  'V',
  'W',
  'X',
  'Y',
  'Z'
]

/** 取不到窗口高度时的 Demo 回退，保证锚点与初值仍是有限正数。 */
export const FLOATING_PANEL_DEMO_FALLBACK_WINDOW_HEIGHT = 667

interface DemoWindowInfo {
  windowHeight?: unknown
  screenHeight?: unknown
}

interface DemoUniApi {
  getWindowInfo?: () => DemoWindowInfo | undefined
  getSystemInfoSync?: () => DemoWindowInfo | undefined
}

declare const uni: DemoUniApi

function toPositive(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value
  return 0
}

/** 与旧 Demo 的 `getSystemInfo().windowHeight` 对齐；优先公开 getWindowInfo。 */
export function readFloatingPanelDemoWindowHeight(): number {
  try {
    if (typeof uni === 'undefined') return FLOATING_PANEL_DEMO_FALLBACK_WINDOW_HEIGHT
    const raw =
      typeof uni.getWindowInfo === 'function'
        ? uni.getWindowInfo()
        : typeof uni.getSystemInfoSync === 'function'
        ? uni.getSystemInfoSync()
        : undefined
    return toPositive(raw?.windowHeight) || toPositive(raw?.screenHeight) || FLOATING_PANEL_DEMO_FALLBACK_WINDOW_HEIGHT
  } catch {
    return FLOATING_PANEL_DEMO_FALLBACK_WINDOW_HEIGHT
  }
}

/** 旧自定义锚点：`[100, 40% 窗口高, 70% 窗口高]`，初值取中间项。 */
export function createFloatingPanelDemoAnchors(windowHeight: number): number[] {
  const height = toPositive(windowHeight) || FLOATING_PANEL_DEMO_FALLBACK_WINDOW_HEIGHT
  return [100, Math.round(0.4 * height), Math.round(0.7 * height)]
}

export function formatFloatingPanelDemoText(anchors: readonly number[], height: number): string {
  const anchorText = anchors.map((item) => `${item}px`).join(', ')
  return `自定义锚点 [${anchorText}] - ${Math.round(height)}px`
}

/** 页面状态：锚点与高度沿用旧 Demo 的 onLoad 计算，首 Tab 高度保持默认 0。 */
export function createFloatingPanelDemo(windowHeight: number = readFloatingPanelDemoWindowHeight()) {
  const anchors = ref<number[]>(createFloatingPanelDemoAnchors(windowHeight))
  const height = ref<number>(anchors.value[1])
  return {
    cells: FLOATING_PANEL_CELLS,
    anchors,
    height
  }
}
