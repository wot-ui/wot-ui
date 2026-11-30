import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import WdCollapse from '../uni_modules/wot-ui-x/components/wd-collapse/wd-collapse.vue'
import WdCollapseItem from '../uni_modules/wot-ui-x/components/wd-collapse-item/wd-collapse-item.vue'
import type { CollapseExpose } from '../uni_modules/wot-ui-x/components/wd-collapse/types'

enableAutoUnmount(afterEach)

/** 未设置时 vitest.config.ts 默认 mp-weixin；两种取值都对齐旧版注册顺序基线。 */
const registrationOrder = !process.env.WOT_X_TEST_PLATFORM || process.env.WOT_X_TEST_PLATFORM === 'mp-weixin'

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

/** title 插槽把 isFirst / expanded 渲染成文本，直接读页面结果，不依赖组件内部状态。 */
function titled(names: string[], props: Record<string, unknown> = {}) {
  return names.map((name) =>
    h(
      WdCollapseItem,
      { key: name, name, ...props },
      { title: (payload: Record<string, unknown>) => h('text', `${name}${payload.isFirst ? '#first' : ''}${payload.expanded ? '#open' : ''}`) }
    )
  )
}

/** 去掉内置箭头字体的私有区字形，只比较标题文本。 */
function clean(text: string) {
  return text.replace(/[\uE000-\uF8FF]/g, '')
}

function texts(wrapper: VueWrapper) {
  return wrapper.findAll('.wd-collapse-item').map((item) => clean(item.find('.wd-collapse-item__header').text()))
}

describe('Collapse 局部顺序：isFirst 与渲染位置', () => {
  it('初始声明顺序下首项获得 isFirst', async () => {
    const names = ref(['a', 'b', 'c'])
    const wrapper = mount({
      setup: () => () => h(WdCollapse, null, { default: () => titled(names.value) })
    })
    await flush()
    expect(texts(wrapper)).toEqual(['a#first', 'b', 'c'])
  })

  it('仅移动已有 key：App/Web 跟随渲染顺序，微信保持注册顺序', async () => {
    const names = ref(['a', 'b', 'c'])
    const wrapper = mount({
      setup: () => () => h(WdCollapse, null, { default: () => titled(names.value) })
    })
    await flush()
    const ids = wrapper.findAll('.wd-collapse-item').map((item) => item.attributes('id'))
    names.value = ['c', 'b', 'a']
    await flush()
    const after = wrapper.findAll('.wd-collapse-item')
    expect(after.map((item) => item.attributes('id'))).toEqual([...ids].reverse())
    expect(texts(wrapper)).toEqual(registrationOrder ? ['c', 'b', 'a#first'] : ['c#first', 'b', 'a'])
  })

  it('前插新项：新项只在渲染顺序策略下成为首项', async () => {
    const names = ref(['a', 'b'])
    const wrapper = mount({
      setup: () => () => h(WdCollapse, null, { default: () => titled(names.value) })
    })
    await flush()
    names.value = ['d', 'a', 'b']
    await flush()
    expect(texts(wrapper)).toEqual(registrationOrder ? ['d', 'a#first', 'b'] : ['d#first', 'a', 'b'])
  })

  it('删除首项后新首项接替 isFirst，其余项保留组件身份', async () => {
    const names = ref(['a', 'b', 'c'])
    const wrapper = mount({
      setup: () => () => h(WdCollapse, null, { default: () => titled(names.value) })
    })
    await flush()
    const ids = wrapper.findAll('.wd-collapse-item').map((item) => item.attributes('id'))
    names.value = ['b', 'c']
    await flush()
    expect(texts(wrapper)).toEqual(['b#first', 'c'])
    expect(wrapper.findAll('.wd-collapse-item').map((item) => item.attributes('id'))).toEqual(ids.slice(1))
  })
})

describe('Collapse 局部顺序：toggleAll 输出', () => {
  it('全部展开按策略顺序输出 name', async () => {
    const names = ref(['a', 'b', 'c'])
    const wrapper = mount({
      setup: () => () => h(WdCollapse, null, { default: () => titled(names.value) })
    })
    await flush()
    names.value = ['c', 'b', 'a']
    await flush()
    const collapse = wrapper.findComponent(WdCollapse)
    ;(collapse.vm as unknown as CollapseExpose).toggleAll(true)
    await flush()
    expect(collapse.emitted('update:modelValue')?.[0]).toEqual([registrationOrder ? ['a', 'b', 'c'] : ['c', 'b', 'a']])
  })

  it('空 name 回落到局部下标，不新增公共 index 属性', async () => {
    const wrapper = mount(WdCollapse, { slots: { default: () => titled(['', 'b']) } })
    await flush()
    ;(wrapper.vm as unknown as CollapseExpose).toggleAll(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([['0', 'b']])
  })
})

describe('Collapse 嵌套隔离', () => {
  function mountNested() {
    const wrapper = mount({
      setup() {
        return () =>
          h(WdCollapse, null, {
            default: () => [
              h(
                WdCollapseItem,
                { key: 'outer', name: 'outer', title: '外层' },
                { default: () => h(WdCollapse, null, { default: () => titled(['inner1', 'inner2']) }) }
              ),
              h(WdCollapseItem, { key: 'outer2', name: 'outer2', title: '外层2' })
            ]
          })
      }
    })
    return wrapper
  }

  it('内层首项独立计算，外层 toggleAll 不包含内层成员', async () => {
    const wrapper = mountNested()
    await flush()
    const collapses = wrapper.findAllComponents(WdCollapse)
    expect(collapses).toHaveLength(2)
    expect(texts(wrapper)).toEqual(['外层', 'inner1#first', 'inner2', '外层2'])
    ;(collapses[0].vm as unknown as CollapseExpose).toggleAll(true)
    await flush()
    expect(collapses[0].emitted('update:modelValue')?.[0]).toEqual([['outer', 'outer2']])
    ;(collapses[1].vm as unknown as CollapseExpose).toggleAll(true)
    await flush()
    expect(collapses[1].emitted('update:modelValue')?.[0]).toEqual([['inner1', 'inner2']])
  })

  it('内层展开不回写外层绑定值', async () => {
    const wrapper = mountNested()
    await flush()
    const collapses = wrapper.findAllComponents(WdCollapse)
    await collapses[1].findAll('.wd-collapse-item__header')[0].trigger('click')
    await flush()
    expect(collapses[1].emitted('update:modelValue')).toEqual([[['inner1']]])
    expect(collapses[0].emitted('update:modelValue')).toBeUndefined()
  })
})
