import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdIndexBar from '../uni_modules/wot-ui-x/components/wd-index-bar/wd-index-bar.vue'
import WdIndexAnchor from '../uni_modules/wot-ui-x/components/wd-index-anchor/wd-index-anchor.vue'

enableAutoUnmount(afterEach)

vi.mock('@dcloudio/uni-app', () => ({
  onShow: () => {},
  onHide: () => {},
  onResize: () => {}
}))

interface Selection {
  selector: string
  all: boolean
}

let anchorTop = 42

function rectFor(scope: unknown, selector: string) {
  const root = ((scope as { $el?: Element } | null)?.$el ?? document.body) as Element
  if (selector.startsWith('#')) {
    const id = selector.slice(1)
    if (root.id === id) {
      if (root.classList.contains('wd-index-anchor')) return { top: anchorTop, left: 0, width: 300, height: 18 }
      return { top: anchorTop, left: 0, width: 300, height: 400 }
    }
    const node = root.querySelector(selector)
    if (!node) return null
    if (node.classList.contains('wd-index-bar__body')) return { top: 0, left: 0, width: 300, height: 400 }
    if (node.classList.contains('wd-index-anchor')) return { top: anchorTop, left: 0, width: 300, height: 18 }
    return { top: 0, left: 0, width: 300, height: 18 }
  }
  if (selector === '.wd-index-bar__sidebar') return { top: 100, left: 0, width: 18, height: 18 }
  return null
}

beforeEach(() => {
  anchorTop = 42
  vi.stubGlobal('uni', {
    createSelectorQuery() {
      let scope: unknown = null
      const selections: Selection[] = []
      const query = {
        in(value: unknown) {
          scope = value
          return query
        },
        select(selector: string) {
          selections.push({ selector, all: false })
          return { boundingClientRect: () => query }
        },
        selectAll(selector: string) {
          selections.push({ selector, all: true })
          return { boundingClientRect: () => query }
        },
        exec(done: (result: unknown) => void) {
          done(
            selections.map((item) =>
              item.all && item.selector === '.wd-index-bar__index' ? [{ top: 100, left: 0, width: 18, height: 18 }] : rectFor(scope, item.selector)
            )
          )
        }
      }
      return query
    }
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 50) {
  for (let index = 0; index < times; index++) {
    await nextTick()
    await Promise.resolve()
  }
}

describe('IndexAnchor 渲染与公开 API', () => {
  it('默认插槽回退为 index 文本，支持字符串与数字', () => {
    const text = mount(WdIndexAnchor, { props: { index: 'A' } })
    expect(text.text()).toBe('A')
    expect(text.classes()).toContain('wd-index-anchor')

    const numeric = mount(WdIndexAnchor, { props: { index: 0 } })
    expect(numeric.text()).toBe('0')
  })

  it('自定义插槽覆盖默认文本', () => {
    const wrapper = mount(WdIndexAnchor, {
      props: { index: 'A' },
      slots: { default: () => h('view', { class: 'custom-anchor' }, '自定义内容') }
    })
    expect(wrapper.find('.custom-anchor').text()).toBe('自定义内容')
    expect(wrapper.text()).toBe('自定义内容')
  })

  it('custom-class 与 custom-style 追加到根节点，custom-style 最后覆盖', () => {
    const wrapper = mount(WdIndexAnchor, {
      props: { index: 'A', customClass: 'my-anchor', customStyle: 'color: red;' }
    })
    expect(wrapper.classes()).toContain('my-anchor')
    expect(wrapper.attributes('style')).toContain('color: red;')
  })

  it('没有父级时独立渲染，不产生吸顶位移', () => {
    const wrapper = mount(WdIndexAnchor, { props: { index: 'A' }, attrs: { sticky: true } })
    expect(wrapper.attributes('style')).not.toContain('translateY')
    expect(wrapper.classes()).not.toContain('is-sticky')
  })

  it('保留 expose top，父级测量后更新为视口 top', async () => {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            WdIndexBar,
            {},
            {
              default: () => h(WdIndexAnchor, { index: 'A' })
            }
          )
      }),
      { attachTo: document.body }
    )
    await settle()
    const anchor = wrapper.findComponent(WdIndexAnchor)
    expect((anchor.vm as unknown as { top: number }).top).toBe(anchorTop)
  })

  it('sticky 下由父级快照决定位移，取消 sticky 后回到自然位置', async () => {
    const sticky = ref(true)
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            WdIndexBar,
            { sticky: sticky.value },
            {
              default: () => h(WdIndexAnchor, { index: 'A' })
            }
          )
      }),
      { attachTo: document.body }
    )
    await settle()
    wrapper.find('.wd-index-bar__content').element.dispatchEvent(new CustomEvent('scroll', { detail: { scrollTop: 30 } }))
    await settle()
    expect(wrapper.find('.wd-index-anchor').attributes('style')).toContain('translateY(30px)')
    expect(wrapper.find('.wd-index-anchor').classes()).toContain('is-sticky')

    sticky.value = false
    await settle()
    expect(wrapper.find('.wd-index-anchor').attributes('style')).not.toContain('translateY')
    expect(wrapper.find('.wd-index-anchor').classes()).not.toContain('is-sticky')
  })
})
