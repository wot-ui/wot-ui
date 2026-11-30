import { afterEach, describe, expect, it } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdDropMenu from '../uni_modules/wot-ui-x/components/wd-drop-menu/wd-drop-menu.vue'
import WdDropMenuItem from '../uni_modules/wot-ui-x/components/wd-drop-menu-item/wd-drop-menu-item.vue'
import { alignOrder, readElementOrder } from '../uni_modules/wot-ui-x/components/wd-drop-menu/order'
import { readVNodeOrder } from '../uni_modules/wot-ui-x/components/wd-drop-menu/order-vnode'

enableAutoUnmount(afterEach)

const ScrollView = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const globalOptions = { components: { 'scroll-view': ScrollView } }

const registrationOrder = !process.env.WOT_X_TEST_PLATFORM || process.env.WOT_X_TEST_PLATFORM === 'mp-weixin'

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

interface Item {
  key: string
  title: string
}

function titles(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.wd-drop-menu__option-title-text').map((node) => node.text())
}

function fixture(initial: Item[]) {
  const items = ref(initial)
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(
            WdDropMenu,
            {},
            {
              default: () =>
                items.value.map((item) =>
                  h(WdDropMenuItem, {
                    key: item.key,
                    title: item.title,
                    options: [{ label: item.title, value: item.key }],
                    modelValue: item.key
                  })
                )
            }
          )
      }
    }),
    { global: globalOptions }
  )
  return { wrapper, items }
}

describe('DropMenu 顺序适配器', () => {
  it('元素树深度优先读取 id，包含嵌套后代但由 alignOrder 过滤外层成员', () => {
    const tree = {
      id: 'menu',
      children: [
        { id: 'a', children: [{ id: 'nested', children: [] }] },
        { id: 'b', children: [] }
      ]
    }
    expect(readElementOrder(tree)).toEqual(['menu', 'a', 'nested', 'b'])
    expect(alignOrder(['menu', 'a', 'nested', 'b'], ['a', 'b'])).toEqual({ ids: ['a', 'b'] })
    expect(alignOrder(['a', 'nested'], ['a', 'b'])).toEqual({ ids: null, failure: 'incomplete' })
    expect(alignOrder(['a', 'a'], ['a', 'b'])).toEqual({ ids: null, failure: 'duplicate-id' })
    expect(alignOrder(null, ['a'])).toEqual({ ids: null, failure: 'query-failed' })
  })

  it('VNode 适配器穿过普通组件与 Fragment，只读取已渲染 props.id', () => {
    const leaf = (id: string) => ({ __v_isVNode: true, props: { id }, children: [] })
    const fragment = {
      __v_isVNode: true,
      props: null,
      children: [leaf('a'), { __v_isVNode: true, component: { subTree: leaf('b') } }]
    }
    const instance = { subTree: { __v_isVNode: true, props: null, children: [fragment] } }
    expect(readVNodeOrder(instance as never)).toEqual(['a', 'b'])
    expect(readVNodeOrder(null)).toBeNull()
  })

  it('VNode 适配器不把非 VNode 或没有 id 的节点计入顺序', () => {
    const instance = {
      subTree: {
        __v_isVNode: true,
        props: null,
        children: [
          { props: { id: 'not-vnode' } },
          { __v_isVNode: true, props: {}, children: [] },
          { __v_isVNode: true, props: { id: 'ok' }, children: [] }
        ]
      }
    }
    expect(readVNodeOrder(instance as never)).toEqual(['ok'])
  })
})

describe('DropMenu 父子注册与平台顺序', () => {
  it('初始按声明顺序渲染标题，并允许恢复注册的稳定锚点', async () => {
    const { wrapper } = fixture([
      { key: 'a', title: 'A' },
      { key: 'b', title: 'B' },
      { key: 'c', title: 'C' }
    ])
    await settle()
    expect(titles(wrapper)).toEqual(['A', 'B', 'C'])
  })

  it('插入新项追加，删除后移除；恢复项按平台策略追加或回到原位置', async () => {
    const { wrapper, items } = fixture([
      { key: 'a', title: 'A' },
      { key: 'b', title: 'B' },
      { key: 'c', title: 'C' }
    ])
    await settle()

    items.value = [...items.value, { key: 'd', title: 'D' }]
    await settle()
    expect(titles(wrapper)).toEqual(['A', 'B', 'C', 'D'])

    items.value = items.value.filter((item) => item.key !== 'b')
    await settle()
    expect(titles(wrapper)).toEqual(['A', 'C', 'D'])

    items.value = [...items.value, { key: 'b', title: 'B' }]
    await settle()
    expect(titles(wrapper)).toEqual(['A', 'C', 'D', 'B'])
  })

  it('纯 key 重排：微信保持注册顺序，Web/App 跟随已渲染顺序', async () => {
    const { wrapper, items } = fixture([
      { key: 'a', title: 'A' },
      { key: 'b', title: 'B' },
      { key: 'c', title: 'C' }
    ])
    await settle()

    items.value = [
      { key: 'b', title: 'B' },
      { key: 'a', title: 'A' },
      { key: 'c', title: 'C' }
    ]
    await settle()

    expect(titles(wrapper)).toEqual(registrationOrder ? ['A', 'B', 'C'] : ['B', 'A', 'C'])
  })

  it('嵌套菜单的后代不进入外层标题，按最近父级隔离', async () => {
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdDropMenu,
              {},
              {
                default: () => [
                  h(WdDropMenuItem, { key: 'outer', title: '外层', options: [{ label: '外层', value: 0 }], modelValue: 0 }),
                  h(
                    WdDropMenu,
                    { key: 'nested-menu' },
                    {
                      default: () =>
                        h(WdDropMenuItem, {
                          key: 'nested',
                          title: '内层',
                          options: [{ label: '内层', value: 0 }],
                          modelValue: 0
                        })
                    }
                  )
                ]
              }
            )
        }
      }),
      { global: globalOptions }
    )
    await settle()
    // 两套标题栏分别渲染自己的成员；外层不应出现“内层”。
    const bars = wrapper.findAll('.wd-drop-menu__list')
    expect(bars).toHaveLength(2)
    expect(bars[0].findAll('.wd-drop-menu__option-title-text').map((node) => node.text())).toEqual(['外层'])
    expect(bars[1].findAll('.wd-drop-menu__option-title-text').map((node) => node.text())).toEqual(['内层'])
  })
})
