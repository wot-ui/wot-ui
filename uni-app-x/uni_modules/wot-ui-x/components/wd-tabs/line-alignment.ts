import { readTabsRects } from './indicator'

/** Android Vapor 快切后复核同一批窗口坐标，只在终态线框确实偏离标题时重新落位。 */
export function createLineAlignmentCheck(scope: unknown) {
  let latest: { id: string; center: number; version: number } | undefined
  let timer: ReturnType<typeof setTimeout> | undefined

  function cancel() {
    clearTimeout(timer)
    latest = undefined
  }
  function check(id: string, center: number, version: number, duration: number, restore: (center: number) => void) {
    // onUpdated 可以重复提交同一目标；一次定位只核对、修正一次。
    if (latest?.id === id && latest.version === version && Math.abs(latest.center - center) < 1) return
    cancel()
    const request = { id, center, version }
    latest = request
    timer = setTimeout(() => {
      readTabsRects(scope, ['.wd-tabs__nav', '#' + id + '-nav', '.wd-tabs__line'], ([nav, item, line]) => {
        if (latest !== request) return
        if (!nav || !item || !line || !(nav.width > 0 && item.width > 0 && line.width > 0)) {
          latest = undefined
          return
        }
        const target = item.left + item.width / 2
        const actual = line.left + line.width / 2
        const localCenter = target - nav.left
        if (Number.isFinite(localCenter) && Number.isFinite(actual) && Math.abs(target - actual) > 1) restore(localCenter)
      })
    }, duration + 64)
  }
  return { check, cancel }
}
