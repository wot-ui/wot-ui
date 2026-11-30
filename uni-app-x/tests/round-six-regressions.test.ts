import { afterEach, expect, it, vi } from 'vitest'
import { mount, enableAutoUnmount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive } from 'vue'
import Segmented from '../uni_modules/wot-ui-x/components/wd-segmented/wd-segmented.vue'
import Steps from '../uni_modules/wot-ui-x/components/wd-steps/wd-steps.vue'
import Step from '../uni_modules/wot-ui-x/components/wd-step/wd-step.vue'
import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
})
const settle = async () => {
  for (let i = 0; i < 12; i++) await nextTick()
}
const tokens = resolveTheme()
it.each([false, true])('centered connector retains width with dot=%s', async (dot) => {
  const wrapper = mount(Steps, {
    props: { active: 1, alignCenter: true, dot, space: '100px' },
    slots: { default: () => [h(Step), h(Step), h(Step)] }
  })
  await settle()
  const style = (wrapper.find('.wd-step__line').element as HTMLElement).style
  const extra = Number(style.left.match(/\+\s*([\d.]+)px/)?.[1])
  const rightExtra = Number(style.right.match(/\+\s*([\d.]+)px/)?.[1])
  const actualWidth = 100 - (50 + extra) - (-50 + rightExtra)
  const legacyWidth = 100 - 2 * parseFloat(tokens['spacing-tight']) - parseFloat(tokens[dot ? 'step-dot-size' : 'step-indicator-size'])
  expect(actualWidth).toBe(legacyWidth)
})
it('outline keeps the old outer radius while items use zero radius', async () => {
  const wrapper = mount(Segmented, { props: { value: 'a', options: ['a', 'b'], theme: 'outline' } })
  await settle()
  expect((wrapper.element as HTMLElement).style.borderRadius).toBe(tokens['radius-main'])
})
it('label slot remains reactive when an option payload changes', async () => {
  const options = reactive([{ value: 'a', payload: { label: 'before' } }])
  const Parent = defineComponent({
    setup: () => () => h(Segmented, { value: 'a', options, theme: 'outline' }, { label: ({ option }: any) => h('text', option.payload.label) })
  })
  const wrapper = mount(Parent)
  await settle()
  expect(wrapper.text()).toContain('before')
  options[0].payload.label = 'after'
  await settle()
  expect(wrapper.text()).toContain('after')
})
it('a stale callback cannot commit between selection change and the next query', async () => {
  const callbacks: Array<(rects: unknown) => void> = []
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      const query = {
        in() {
          return query
        },
        select() {
          return { boundingClientRect: () => query }
        },
        exec(done: (rects: unknown) => void) {
          callbacks.push(done)
        }
      }
      return query
    }
  })
  const wrapper = mount(Segmented, { props: { value: 'a', options: ['a', 'b'] } })
  await settle()
  expect(callbacks).toHaveLength(1)
  wrapper.findAll('.wd-segmented__item')[1].element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  queueMicrotask(() =>
    callbacks[0]([
      { left: 0, top: 0, width: 999, height: 40 },
      { left: 999, top: 0, width: 999, height: 40 }
    ])
  )
  await settle()
  expect(callbacks).toHaveLength(2)
  expect((wrapper.find('.wd-segmented__slider').element as HTMLElement).style.width).not.toBe('999px')
})
