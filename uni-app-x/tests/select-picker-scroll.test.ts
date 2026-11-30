import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, watch } from 'vue'
import WdSelectPicker from '../uni_modules/wot-ui-x/components/wd-select-picker/wd-select-picker.vue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import WdSearch from '../uni_modules/wot-ui-x/components/wd-search/wd-search.vue'
import type { SelectPickerExpose } from '../uni_modules/wot-ui-x/components/wd-select-picker/types'

enableAutoUnmount(afterEach)
let scrollCommands: number[] = []
const ScrollView = defineComponent({
  name: 'scroll-view',
  props: ['scrollTop', 'scrollWithAnimation'],
  setup(props, { slots }) {
    watch(
      () => props.scrollTop,
      (top) => scrollCommands.push(top)
    )
    return () => h('div', slots.default?.())
  }
})
const settle = async () => {
  for (let index = 0; index < 10; index++) await nextTick()
}
const columns = [
  { value: 0, label: '零' },
  { value: false, label: '否' }
]
let queries: Array<{ selectors: string[]; done: (rects: unknown) => void; scope: unknown }>
const rects = [
  { top: 100, height: 200 },
  { top: 100, height: 800 },
  { top: 600, height: 40 }
]
const mountPicker = (props: Record<string, unknown> = {}) =>
  mount(WdSelectPicker, {
    props: { modelValue: [false], columns, visible: true, ...props },
    global: { stubs: { 'scroll-view': ScrollView } },
    attachTo: document.body
  })

beforeEach(() => {
  vi.useFakeTimers()
  queries = []
  scrollCommands = []
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ safeAreaInsets: { bottom: 0 } }),
    createSelectorQuery: () => {
      const selectors: string[] = []
      let scope: unknown
      const query = {
        in(value: unknown) {
          scope = value
          return query
        },
        select(selector: string) {
          selectors.push(selector)
          return query
        },
        boundingClientRect() {
          return query
        },
        exec(done: (rects: unknown) => void) {
          queries.push({ selectors, scope, done })
        }
      }
      return query
    }
  })
})
afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('SelectPicker 入场滚动接线（模拟矩形，不证明实际原生滚动）', () => {
  it('微信程序定位关闭滚动动画', async () => {
    const wrapper = mountPicker()
    await settle()
    const isWeixin = (process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin'
    expect(wrapper.findComponent(ScrollView).props('scrollWithAnimation')).toBe(!isWeixin)
  })

  it
    .runIf(['h5', 'mp-weixin'].includes(process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') || process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android')
    .each([false, true])(
    'Web/微信/Android virtual=%s 在每次入场结束后只定位最新选中项',
    async (virtual) => {
      const wrapper = mountPicker({
        columns: Array.from({ length: 1000 }, (_, value) => ({ value, label: `选项${value}` })),
        modelValue: [0],
        virtual
      })
      await settle()
      await wrapper.setProps({ modelValue: [999] })
      await settle()
      await vi.advanceTimersByTimeAsync(100)
      expect(queries).toHaveLength(0)
      expect(scrollCommands).toEqual([])

      wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
      await settle()
      await vi.advanceTimersByTimeAsync(67)
      if (virtual) {
        expect(scrollCommands.length).toBeGreaterThan(0)
      } else {
        expect(queries).toHaveLength(1)
        expect(queries[0].selectors[2]).toMatch(/-item-999$/)
      }

      ;(wrapper.vm as unknown as SelectPickerExpose).close()
      await wrapper.setProps({ modelValue: [500] })
      ;(wrapper.vm as unknown as SelectPickerExpose).open()
      await settle()
      queries = []
      scrollCommands = []
      await vi.advanceTimersByTimeAsync(100)
      expect(queries).toHaveLength(0)
      expect(scrollCommands).toEqual([])
      wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
      await settle()
      await vi.advanceTimersByTimeAsync(67)
      if (virtual) {
        expect(scrollCommands.filter((top) => top >= 0)).toEqual([24000])
      } else {
        expect(queries).toHaveLength(1)
        expect(queries[0].selectors[2]).toMatch(/-item-500$/)
      }
    },
    20000
  )

  it.runIf(process.env.WOT_X_TEST_UTS_PLATFORM === 'app-android' || process.env.WOT_X_TEST_PLATFORM === 'mp-weixin')(
    'Android/微信 重新入场前提交旧滚动命令失效值，入场后恢复同一目标',
    async () => {
      const wrapper = mountPicker({
        columns: Array.from({ length: 50 }, (_, value) => ({ value, label: `选项${value}` })),
        modelValue: [49],
        virtual: true
      })
      await settle()
      wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
      await settle()
      const target = wrapper.findComponent(ScrollView).props('scrollTop')
      expect(target).toBeGreaterThan(0)
      ;(wrapper.vm as unknown as SelectPickerExpose).close()
      ;(wrapper.vm as unknown as SelectPickerExpose).open()
      await settle()
      expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(-1)

      wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
      await settle()
      expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(target)
    }
  )

  it('虚拟列表改变选中目标只下发目标位置，同目标在手动滚走后仍强制重新定位', async () => {
    const wrapper = mountPicker({
      columns: Array.from({ length: 1000 }, (_, value) => ({ value, label: `选项${value}` })),
      modelValue: [900],
      virtual: true
    })
    await settle()
    wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
    await settle()
    scrollCommands = []
    await wrapper.setProps({ modelValue: [700] })
    await settle()
    expect(scrollCommands).toEqual([33600])
    expect(queries).toHaveLength(0)

    wrapper.findComponent(ScrollView).vm.$emit('scroll', { detail: { scrollTop: 0 } })
    await settle()
    scrollCommands = []
    await wrapper.setProps({ modelValue: [700] })
    await settle()
    expect(scrollCommands).toEqual([-1, 33600])
    expect(wrapper.text()).toContain('选项700')
  })

  it('连续外部选择后关闭，待执行定位不能写回已关闭列表', async () => {
    const wrapper = mountPicker({
      columns: Array.from({ length: 1000 }, (_, value) => ({ value, label: `选项${value}` })),
      modelValue: [0],
      virtual: true
    })
    await settle()
    scrollCommands = []
    const update = wrapper.setProps({ modelValue: [900] })
    ;(wrapper.vm as unknown as SelectPickerExpose).close()
    await update
    await settle()
    expect(scrollCommands).not.toContain(43200)
    expect(wrapper.findComponent(WdActionSheet).props('modelValue')).toBe(false)
  })

  it('after-enter 在组件作用域查当前三个节点，false 选中项滚到旧公式目标', async () => {
    const wrapper = mountPicker()
    await settle()
    wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
    await settle()
    await vi.advanceTimersByTimeAsync(67)
    expect(queries).toHaveLength(1)
    expect(queries[0].scope).toBeTruthy()
    expect(queries[0].selectors[2]).toMatch(/-item-1$/)
    queries[0].done(rects)
    await settle()
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(400)
  })
  it('多个实例节点 id 隔离，零值不会当成未选中', async () => {
    const first = mountPicker({ modelValue: [0] })
    const second = mountPicker()
    await settle()
    first.findComponent(WdActionSheet).vm.$emit('after-enter')
    second.findComponent(WdActionSheet).vm.$emit('after-enter')
    await settle()
    await vi.advanceTimersByTimeAsync(67)
    expect(queries).toHaveLength(2)
    expect(queries[0].selectors[2]).toMatch(/-item-0$/)
    expect(queries[0].selectors[0]).not.toBe(queries[1].selectors[0])
  })
  it.each(['cancel', 'filter', 'columns', 'loading', 'off'])('%s 使正在等待的旧测量失效', async (action) => {
    const wrapper = mountPicker({ filterable: true })
    await settle()
    wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
    await settle()
    await vi.advanceTimersByTimeAsync(67)
    expect(queries).toHaveLength(1)
    if (action === 'cancel') (wrapper.vm as unknown as SelectPickerExpose).close()
    if (action === 'filter') wrapper.findComponent(WdSearch).vm.$emit('update:modelValue', '零')
    if (action === 'columns') await wrapper.setProps({ columns: [] })
    if (action === 'loading') await wrapper.setProps({ loading: true })
    if (action === 'off') await wrapper.setProps({ scrollIntoView: false })
    await settle()
    const scrollTopBefore = wrapper.findComponent(ScrollView).props('scrollTop')
    queries[0].done(rects)
    await settle()
    expect(wrapper.findComponent(ScrollView).props('scrollTop')).toBe(scrollTopBefore)
  })
  it('scrollIntoView=false 时完全不启动查询', async () => {
    const wrapper = mountPicker({ scrollIntoView: false })
    await settle()
    wrapper.findComponent(WdActionSheet).vm.$emit('after-enter')
    await settle()
    await vi.advanceTimersByTimeAsync(100)
    expect(queries).toHaveLength(0)
  })
})
