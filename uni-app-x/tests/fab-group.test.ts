import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, provide } from 'vue'
import WdFab from '../uni_modules/wot-ui-x/components/wd-fab/wd-fab.vue'
import { createFabGroup, fabGroupKey, provideFabGroup, type FabGroup, type FabGroupHandle } from '../uni_modules/wot-ui-x/components/wd-fab/group'

enableAutoUnmount(afterEach)

let currentPage: object

function stubUni() {
  vi.stubGlobal('getCurrentPages', () => [currentPage])
  vi.stubGlobal('uni', {
    getWindowInfo: () => ({ windowWidth: 375, windowHeight: 667, windowTop: 0 }),
    createSelectorQuery() {
      const query: any = {
        in() {
          return query
        },
        select() {
          return query
        },
        boundingClientRect() {
          return query
        },
        exec(callback?: (rects: unknown) => void) {
          callback?.([{ width: 60, height: 60 }])
        }
      }
      return query
    },
    onWindowResize: vi.fn(),
    offWindowResize: vi.fn()
  })
}

beforeEach(() => {
  currentPage = { name: 'fab-group-page-' + Math.random() }
  stubUni()
})

afterEach(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

async function settle(times = 12) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountFab(props: Record<string, unknown> = {}) {
  return mount(WdFab, { props, attachTo: document.body })
}

function clickFab(wrapper: ReturnType<typeof mount>) {
  return wrapper.find('.wd-fab__trigger-wrap button').trigger('click')
}

function closeHandle(label: string, closed: string[]): FabGroupHandle {
  return { close: () => closed.push(label) }
}

describe('Fab 同页互斥与页面隔离', () => {
  it('同页两个 Fab 打开一个会 close 另一个', async () => {
    const a = mountFab({ position: 'left-center' })
    const b = mountFab({ position: 'right-center' })
    await settle()

    await clickFab(a)
    await settle()
    expect(a.emitted('update:active')).toEqual([[true]])
    expect(b.emitted('update:active')).toEqual([[false]])

    await clickFab(b)
    await settle()
    expect(b.emitted('update:active')).toEqual([[false], [true]])
    expect(a.emitted('update:active')).toEqual([[true], [false]])
  })

  it('不同页面对象使用不同组，互不关闭；回到原页面仍命中原组', async () => {
    const pageOne = { name: 'page-one' }
    const pageTwo = { name: 'page-two' }
    currentPage = pageOne
    const a = mountFab({ position: 'left-center' })

    currentPage = pageTwo
    const b = mountFab({ position: 'right-center' })
    await settle()

    await clickFab(b)
    await settle()
    expect(b.emitted('update:active')).toEqual([[true]])
    expect(a.emitted('update:active')).toBeFalsy()

    b.unmount()
    currentPage = pageOne
    const c = mountFab({ position: 'right-top' })
    await settle()
    await clickFab(c)
    await settle()
    expect(c.emitted('update:active')).toEqual([[true]])
    expect(a.emitted('update:active')).toEqual([[false]])
  })

  it('卸载最后成员后删除页面组，不把队列永久留在模块级', async () => {
    const page = { name: 'unmount-page' }
    currentPage = page
    const a = mountFab({ position: 'left-center' })
    await settle()
    a.unmount()

    // 重新挂载同一页面对象时是新的空组，不会复用上一个已卸载实例。
    const b = mountFab({ position: 'left-center' })
    await settle()
    await clickFab(b)
    await settle()
    expect(b.emitted('update:active')).toEqual([[true]])
    b.unmount()
  })
})

describe('Fab 组公开句柄', () => {
  it('closeOthers 只关闭其他句柄，closeAll 关闭全部', () => {
    const closed: string[] = []
    const group = createFabGroup()
    const a = closeHandle('a', closed)
    const b = closeHandle('b', closed)
    group.register(a)
    group.register(b)
    expect(group.size()).toBe(2)

    group.closeOthers(a)
    expect(closed).toEqual(['b'])
    group.closeAll()
    expect(closed).toEqual(['b', 'a', 'b'])
  })

  it('卸载注册、空组回调、dispose 与重复 dispose 都安全', () => {
    const closed: string[] = []
    let empty = 0
    const group = createFabGroup(() => empty++)
    const a = closeHandle('a', closed)
    const unregisterA = group.register(a)
    const unregisterAgain = group.register(a)
    expect(group.size()).toBe(1)

    unregisterA()
    expect(group.size()).toBe(0)
    expect(empty).toBe(1)
    unregisterAgain()
    expect(group.size()).toBe(0)
    expect(empty).toBe(1)

    group.dispose()
    group.dispose()
    expect(group.size()).toBe(0)
    const late = group.register(closeHandle('late', closed))
    late()
    expect(group.size()).toBe(0)
  })

  it('页面 provideFabGroup 在卸载时释放，子组件通过注入共享', async () => {
    const group = createFabGroup()
    const Host = defineComponent({
      setup() {
        provide(fabGroupKey, group)
        return () => h('view', { class: 'group-host' }, [h(WdFab, { position: 'left-center', active: true }), h(WdFab, { position: 'right-center' })])
      }
    })
    const wrapper = mount(Host, { attachTo: document.body })
    await settle()
    expect(group.size()).toBe(2)

    group.closeAll()
    await settle()
    const fabs = wrapper.findAllComponents(WdFab)
    expect(fabs[0].emitted('update:active')).toEqual([[false]])
    expect(fabs[1].emitted('update:active')).toEqual([[false]])

    wrapper.unmount()
    expect(group.size()).toBe(0)
  })

  it('provideFabGroup 返回页面句柄，页面卸载清空成员', async () => {
    let pageGroup!: FabGroup
    const Page = defineComponent({
      setup() {
        pageGroup = provideFabGroup()
        return () => h('view', { class: 'page-host' }, [h(WdFab, { position: 'left-center', active: true })])
      }
    })
    const wrapper = mount(Page, { attachTo: document.body })
    await settle()
    expect(pageGroup.size()).toBe(1)
    wrapper.unmount()
    expect(pageGroup.size()).toBe(0)
  })
})
