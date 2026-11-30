import { beforeEach, vi } from 'vitest'
import { computed, ref } from 'vue'
import type { VueWrapper } from '@vue/test-utils'
import * as trackModule from '../../uni_modules/wot-ui-x/components/wd-swiper/track'
import type { TrackProps, TrackDetail } from '../../uni_modules/wot-ui-x/components/wd-swiper/track'
type Notify = (type: 'change' | 'animationfinish', detail: TrackDetail) => void
interface Capture {
  props: TrackProps
  notify: Notify
}
let records: Capture[] = []
const owners = new WeakMap<object, Capture>()
export const isViewTrack =
  process.env.WOT_X_TEST_PLATFORM === 'app-harmony' || ['app-ios', 'app-android'].includes(process.env.WOT_X_TEST_UTS_PLATFORM || '')
/** Owner/media unit tests isolate the explicit controller seam; separate controller and native tests verify real movement. */
beforeEach(() => {
  records = []
  vi.spyOn(trackModule, 'useSwiperTrack').mockImplementation((props, notify) => {
    records.push({ props, notify })
    return {
      laneStyle: computed(() => ''),
      laneTransform: computed(() => ''),
      mediaRange: ref<readonly [number, number]>(),
      itemStyle: () => '',
      touchStart: () => {},
      touchMove: () => {},
      touchEnd: () => {},
      touchCancel: () => {},
      move: () => {},
      read: () => ({ viewport: props.current, current: props.current, placements: [], moving: false, tracking: false })
    }
  })
})
export function rememberTrack(wrapper: object) {
  const capture = records.at(-1)
  if (capture) owners.set(wrapper, capture)
}
interface Binding {
  props: (name?: string) => any
  vm: { $emit: (type: 'change' | 'animationfinish', event: { detail: TrackDetail }) => void }
}
/** Owner/media tests feed the same public controller notification as the native stub; gestures are tested with the real controller separately. */
export function trackBinding(wrapper: VueWrapper, native: VueWrapper): Binding {
  if (!isViewTrack) return native as unknown as Binding
  const capture = owners.get(wrapper)
  if (!capture) throw Error('missing view-track capture')
  return {
    props: (name?: string) => {
      const p = capture.props
      const bound = {
        autoplay: p.autoplay,
        current: p.current,
        interval: p.interval,
        duration: p.duration,
        circular: p.loop,
        vertical: p.vertical,
        easingFunction: p.easing,
        previousMargin: p.before + 'px',
        nextMargin: p.after + 'px',
        displayMultipleItems: p.multiple
      }
      return name === undefined ? bound : bound[name as keyof typeof bound]
    },
    vm: { $emit: (type, event) => capture.notify(type, event.detail) }
  }
}
