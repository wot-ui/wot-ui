import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { usePageLifecycleRelay } from '../../composables/use-page-lifecycle-relay'
import { resolveStickyPosition } from '../wd-sticky/position'
import { createStickyId, createStickyMeasure } from '../wd-sticky-box/measure'

/** 导航、展开列表和定位参照均属于 Tabs 自身，查询无需穿过滚动容器或组件插槽。 */
export function useTabsHeader(scope: unknown, props: { sticky: boolean; offsetTop: number }, mapOpen: () => boolean, mapLayout: () => unknown) {
  const boxId = createStickyId('tabs-box')
  const targetId = createStickyId('tabs-sticky-target')
  const headerId = createStickyId('tabs-header')
  const barId = createStickyId('tabs-bar')
  const mapId = createStickyId('tabs-map')
  const measurement = createStickyMeasure(scope)
  const position = ref('')
  const spacerHeight = ref('')
  const mapMinHeight = ref('')
  const windowTop = ref(0)
  const windowWidth = ref(0)
  const windowHeight = ref(0)
  const mapScrollStyle = computed(() => (windowHeight.value > 0 ? 'max-height:' + windowHeight.value / 2 + 'px;' : ''))
  const targetTop = computed(() => windowTop.value + props.offsetTop)
  const targetStyle = computed(() => 'top:' + targetTop.value + 'px;')
  let mounted = false
  let visible = true
  let generation = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  function stop() {
    generation++
    clearTimeout(timer)
    measurement.cancel()
  }
  async function measure(ticket: number) {
    const sticky = props.sticky
    const open = mapOpen()
    const [bar, map, box, target] = await Promise.all([
      measurement.read('#' + barId),
      open ? measurement.read('#' + mapId) : null,
      sticky ? measurement.read('#' + boxId) : null,
      sticky ? measurement.read('#' + targetId) : null
    ])
    if (generation !== ticket) return
    if (bar && bar.height > 0) {
      // 选择器坐标和 fixed 的 top 在部分 Web 导航栏下有原点差，参照节点与 box 在同一查询坐标系。
      // 地图覆盖内容，展开时只用导航条高度计算吸顶位置。
      const next = box && target ? resolveStickyPosition(box.top, bar.height, target.top, box) : null
      let placement = ''
      if (next?.state === 'sticky' && box && target) {
        // 退出吸顶且仍在视口内时保留固定层，开合地图不触发原生视图重新挂载。
        const fixedTop = next.position === 'fixed' ? targetTop.value : targetTop.value + box.bottom - bar.height - target.top
        placement =
          next.position === 'fixed' || fixedTop + bar.height > windowTop.value
            ? 'position:fixed;top:' + fixedTop + 'px;left:' + (box.left - target.left) + 'px;'
            : 'position:absolute;top:' + next.top + 'px;left:0;'
      }
      position.value = placement + (box && box.width > 0 ? 'max-width:' + box.width + 'px;' : '')
      spacerHeight.value = placement ? 'height:' + bar.height + 'px;flex-shrink:0;' : ''
      // 小面板也给展开列表留下完整命中区域；较高面板保持自身高度。
      mapMinHeight.value = open && map && map.height > 0 ? 'min-height:' + (bar.height + map.height) + 'px;' : ''
    }
    // 非吸顶实例只在地图内容或窗口改变时测量一次。
    if (sticky) timer = setTimeout(() => void measure(ticket), 50)
  }
  function update() {
    stop()
    if (!mapOpen()) mapMinHeight.value = ''
    if (!props.sticky && !mapOpen()) {
      position.value = spacerHeight.value = ''
      return
    }
    if (!mounted || !visible) return
    const info = typeof uni !== 'undefined' ? uni.getWindowInfo?.() : undefined
    if (info) {
      windowWidth.value = info.windowWidth
      windowHeight.value = info.windowHeight
      // #ifdef WEB
      windowTop.value = info.windowTop ?? 0
      // #endif
    }
    const ticket = generation
    void nextTick(() => {
      if (generation === ticket) void measure(ticket)
    })
  }
  watch([() => props.sticky, () => props.offsetTop, mapOpen, mapLayout], update, { flush: 'post' })
  onMounted(() => {
    mounted = true
    update()
  })
  usePageLifecycleRelay(
    () => {
      visible = true
      update()
    },
    () => {
      visible = false
      stop()
    },
    update
  )
  onBeforeUnmount(() => {
    mounted = false
    stop()
    measurement.dispose()
  })
  return { boxId, targetId, headerId, barId, mapId, targetStyle, position, spacerHeight, mapMinHeight, mapScrollStyle, windowWidth }
}
