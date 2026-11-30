import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import WdCollapse from '../uni_modules/wot-ui-x/components/wd-collapse/wd-collapse.vue'
import WdCollapseItem from '../uni_modules/wot-ui-x/components/wd-collapse-item/wd-collapse-item.vue'
import type { CollapseItemExpose } from '../uni_modules/wot-ui-x/components/wd-collapse-item/types'

enableAutoUnmount(afterEach)

async function flush() {
  await nextTick()
  await nextTick()
  await nextTick()
}

function header(wrapper: VueWrapper, index = 0) {
  return wrapper.findAll('.wd-collapse-item__header')[index]
}

function mountItem(props: Record<string, unknown> = {}) {
  return mount(WdCollapse, {
    slots: { default: () => [h(WdCollapseItem, { name: 'a', title: 'A', ...props })] }
  })
}

describe('CollapseItem 展开前钩子', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('返回 false 阻止展开，且不发 update:modelValue / change', async () => {
    const hook = vi.fn(() => false)
    const wrapper = mountItem({ beforeExpend: hook })
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(hook).toHaveBeenCalledTimes(1)
    expect(hook).toHaveBeenCalledWith('a')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
    expect(header(wrapper).classes()).not.toContain('is-expanded')
  })

  it('返回 undefined 视为放行：只有显式 false 才阻止', async () => {
    const wrapper = mountItem({ beforeExpend: () => undefined })
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['a']]])
  })

  it('同步抛错阻止展开', async () => {
    const wrapper = mountItem({
      beforeExpend: () => {
        throw new Error('boom')
      }
    })
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('拒绝的 Promise 阻止展开', async () => {
    const wrapper = mountItem({ beforeExpend: () => Promise.reject(new Error('denied')) })
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(header(wrapper).classes()).not.toContain('is-expanded')
  })

  it('异步放行：500ms 内不展开不发事件，放行后只写一次', async () => {
    vi.useFakeTimers()
    const hook = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          setTimeout(() => resolve(true), 500)
        })
    )
    const wrapper = mountItem({ beforeExpend: hook })
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(header(wrapper).classes()).not.toContain('is-expanded')

    await vi.advanceTimersByTimeAsync(500)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['a']]])
    expect(wrapper.emitted('change')).toEqual([[{ value: ['a'] }]])
    expect(header(wrapper).classes()).toContain('is-expanded')
  })

  it('点击后受控回写不重复执行同一次钩子', async () => {
    const hook = vi.fn(() => true)
    const model = ref<string[]>([])
    const wrapper = mount({
      setup() {
        return () =>
          h(
            WdCollapse,
            { modelValue: model.value, 'onUpdate:modelValue': (value: unknown) => (model.value = value as string[]) },
            { default: () => [h(WdCollapseItem, { name: 'a', title: 'A', beforeExpend: hook })] }
          )
      }
    })
    await flush()
    await wrapper.findAll('.wd-collapse-item__header')[0].trigger('click')
    await flush()
    expect(hook).toHaveBeenCalledTimes(1)
    expect(model.value).toEqual(['a'])
  })

  it('外部绑定更新不执行展开前钩子，显示直接跟随绑定值', async () => {
    const hook = vi.fn(() => false)
    const wrapper = mount(WdCollapse, {
      props: { modelValue: [] as string[] },
      slots: { default: () => [h(WdCollapseItem, { name: 'a', title: 'A', beforeExpend: hook })] }
    })
    await flush()
    await wrapper.setProps({ modelValue: ['a'] })
    await flush()
    expect(hook).not.toHaveBeenCalled()
    expect(header(wrapper).classes()).toContain('is-expanded')
    await wrapper.setProps({ modelValue: [] })
    await flush()
    expect(hook).not.toHaveBeenCalled()
    expect(header(wrapper).classes()).not.toContain('is-expanded')
  })

  it('收起不执行钩子', async () => {
    const hook = vi.fn(() => true)
    const wrapper = mount(WdCollapse, {
      props: { modelValue: ['a'] },
      slots: { default: () => [h(WdCollapseItem, { name: 'a', title: 'A', beforeExpend: hook })] }
    })
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(hook).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toEqual([[[]]])
  })

  it('禁用项不执行钩子也不发事件', async () => {
    const hook = vi.fn(() => true)
    const wrapper = mountItem({ disabled: true, beforeExpend: hook })
    await flush()
    await header(wrapper).trigger('click')
    await flush()
    expect(hook).not.toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.find('.wd-collapse-item').classes()).toContain('wd-collapse-item--disabled')
  })

  it('卸载后才完成的钩子不回写', async () => {
    let resolveHook: ((value: boolean) => void) | undefined
    const hook = () =>
      new Promise<boolean>((resolve) => {
        resolveHook = resolve
      })
    const wrapper = mountItem({ beforeExpend: hook })
    await flush()
    await header(wrapper).trigger('click')
    wrapper.unmount()
    resolveHook?.(true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('重复点击时只有最后一次请求写值', async () => {
    const resolvers: Array<(value: boolean) => void> = []
    const hook = () =>
      new Promise<boolean>((resolve) => {
        resolvers.push(resolve)
      })
    const wrapper = mountItem({ beforeExpend: hook })
    await flush()
    await header(wrapper).trigger('click')
    await header(wrapper).trigger('click')
    await flush()
    expect(resolvers).toHaveLength(2)
    resolvers[0](true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    resolvers[1](true)
    await flush()
    expect(wrapper.emitted('update:modelValue')).toEqual([[['a']]])
  })
})

describe('CollapseItem 标题、边框与公开方法', () => {
  it('title 插槽收到 expanded / disabled / isFirst', async () => {
    let slotProps: Record<string, unknown> | undefined
    const wrapper = mount(WdCollapse, {
      slots: {
        default: () => [
          h(
            WdCollapseItem,
            { name: 'a', title: 'A', disabled: true },
            {
              title: (payload: Record<string, unknown>) => {
                slotProps = { ...payload }
                return h('text', '自定义标题')
              }
            }
          )
        ]
      }
    })
    await flush()
    expect(wrapper.find('.wd-collapse-item__header').classes()).toContain('wd-collapse-item__header--custom')
    expect(slotProps).toMatchObject({ expanded: false, disabled: true, isFirst: true })
    expect(wrapper.find('.wd-collapse-item__title').exists()).toBe(false)
  })

  it('border 控制上边框节点，标题下边框只在展开时出现', async () => {
    const wrapper = mount(WdCollapse, {
      slots: {
        default: () => [h(WdCollapseItem, { key: 'a', name: 'a', title: 'A', border: false }), h(WdCollapseItem, { key: 'b', name: 'b', title: 'B' })]
      }
    })
    await flush()
    const renders = wrapper.findAll('.wd-collapse-item')
    expect(renders[0].find('.wd-collapse-item__border').exists()).toBe(false)
    expect(renders[1].find('.wd-collapse-item__border').exists()).toBe(true)
    expect(renders[1].find('.wd-collapse-item__header-border').exists()).toBe(false)
    await renders[1].find('.wd-collapse-item__header').trigger('click')
    await flush()
    expect(wrapper.findAll('.wd-collapse-item')[1].find('.wd-collapse-item__header-border').exists()).toBe(true)
  })

  it('expose getExpanded / updateExpand：外部同步不执行钩子', async () => {
    const hook = vi.fn(() => false)
    const wrapper = mount(WdCollapse, {
      props: { modelValue: ['a'] },
      slots: { default: () => [h(WdCollapseItem, { name: 'a', title: 'A', beforeExpend: hook })] }
    })
    await flush()
    const item = wrapper.findComponent(WdCollapseItem)
    const vm = item.vm as unknown as CollapseItemExpose
    expect(vm.getExpanded()).toBe(true)
    await wrapper.setProps({ modelValue: [] })
    await flush()
    expect(vm.getExpanded()).toBe(false)
    await vm.updateExpand(false)
    expect(vm.getExpanded()).toBe(false)
    expect(hook).not.toHaveBeenCalled()
  })

  it('箭头随展开状态旋转', async () => {
    const wrapper = mountItem()
    await flush()
    expect(wrapper.find('.wd-collapse-item__arrow').classes()).not.toContain('wd-collapse-item__arrow--retract')
    await header(wrapper).trigger('click')
    await flush()
    expect(wrapper.find('.wd-collapse-item__arrow').classes()).toContain('wd-collapse-item__arrow--retract')
  })

  it('禁用项使用 disabled 透明度且标题/内容显式继承主题令牌', async () => {
    const wrapper = mountItem({ disabled: true })
    await flush()
    const root = wrapper.find('.wd-collapse-item').element as HTMLElement
    expect(root.style.opacity).toBe('0.4')
    const body = wrapper.find('.wd-collapse-item__body').element as HTMLElement
    expect(body.style.paddingTop).toBe('12px')
    expect(body.style.paddingLeft).toBe('16px')
    expect(body.style.color).toBe('rgb(134, 138, 156)')
    const title = wrapper.find('.wd-collapse-item__title').element as HTMLElement
    expect(title.style.fontSize).toBe('16px')
  })
})
