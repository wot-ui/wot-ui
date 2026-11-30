import { resolveTheme } from '../uni_modules/wot-ui-x/styles/theme'
import { expectThemeBackground, supportsCssPilot } from './theme-pilot/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdAvatarGroup from '../uni_modules/wot-ui-x/components/wd-avatar-group/wd-avatar-group.vue'
import WdAvatar from '../uni_modules/wot-ui-x/components/wd-avatar/wd-avatar.vue'
import { alignOrder, readElementOrder } from '../uni_modules/wot-ui-x/components/wd-avatar-group/order'

enableAutoUnmount(afterEach)

/** 默认条件分支为 mp-weixin；App/H5 由 WOT_X_TEST_PLATFORM 切换预处理。 */
const platform = process.env.WOT_X_TEST_PLATFORM || 'mp-weixin'
const usesRegistration = platform === 'mp-weixin'

interface GroupOptions {
  items?: string[]
  groupProps?: Record<string, unknown>
  avatarProps?: (item: string) => Record<string, unknown>
  extra?: Record<string, unknown>
}

function mountGroup(options: GroupOptions = {}) {
  const items = ref(options.items ?? ['A', 'B', 'C'])
  const groupProps = ref<Record<string, unknown>>({ ...(options.groupProps || {}), ...(options.extra || {}) })
  const Harness = defineComponent({
    setup() {
      return () =>
        h(
          WdAvatarGroup,
          { ...groupProps.value },
          {
            default: () =>
              items.value.map((item) =>
                h(WdAvatar, {
                  key: item,
                  text: item,
                  customClass: 'member-' + item,
                  ...(options.avatarProps?.(item) || {})
                })
              )
          }
        )
    }
  })
  const wrapper = mount(Harness, { attachTo: document.body })
  return { wrapper, items, groupProps }
}

/** 等待 group 的顺序查询、子项重渲染和再次查询全部落定。 */
async function flush(times = 4) {
  for (let i = 0; i < times; i++) await nextTick()
}

interface MemberView {
  item: string
  id: string
  element: HTMLElement
  width: number
  zIndex: number
}

function memberNodes(wrapper: VueWrapper): HTMLElement[] {
  return (Array.from(wrapper.element.querySelectorAll('.wd-avatar')) as HTMLElement[]).filter((node) => !!node.id)
}

function members(wrapper: VueWrapper): MemberView[] {
  return memberNodes(wrapper).map((element) => {
    const item = Array.from(element.classList)
      .find((name) => name.startsWith('member-'))!
      .slice('member-'.length)
    return {
      item,
      id: element.id,
      element,
      width: parseFloat(element.style.width || '0'),
      zIndex: Number(element.style.zIndex || '0')
    }
  })
}

function byItem(wrapper: VueWrapper) {
  return new Map(members(wrapper).map((member) => [member.item, member]))
}

function visibleItems(wrapper: VueWrapper) {
  return members(wrapper)
    .filter((member) => member.width > 0)
    .map((member) => member.item)
}

function zIndexMap(wrapper: VueWrapper) {
  return Object.fromEntries(members(wrapper).map((member) => [member.item, member.zIndex]))
}

function collapseNode(wrapper: VueWrapper): HTMLElement {
  const node = (Array.from(wrapper.element.querySelectorAll('.wd-avatar')) as HTMLElement[]).find((item) => !item.id)
  if (!node) throw new Error('折叠头像不存在')
  return node
}

describe('AvatarGroup 基础结构', () => {
  it('默认使用 left-up、round、normal，成员与折叠头像同父同层', async () => {
    const { wrapper } = mountGroup({ items: ['A', 'B'] })
    await flush()
    const group = wrapper.get('.wd-avatar-group')
    expect(group.classes()).toContain('wd-avatar-group--left-up')
    expect(group.classes()).not.toContain('is-vertical')

    const body = wrapper.get('.wd-avatar-group__body')
    for (const node of memberNodes(wrapper)) expect(node.parentElement).toBe(body.element)
    expect(byItem(wrapper).get('A')?.element.style.width).toBe('36px')
    expect(byItem(wrapper).get('A')?.element.style.borderRadius).toBe('9999px')
    for (const node of memberNodes(wrapper)) {
      expectThemeBackground(node.style.backgroundColor, 'avatar-bg', resolveTheme()['avatar-bg'])
      // 旧背景入口之外的几何与文字样式仍必须为具体值。
      const variableProperties = Array.from(node.style).filter((property) => node.style.getPropertyValue(property).includes('var('))
      expect(variableProperties).toEqual(supportsCssPilot ? ['background-color'] : [])
    }
    // 未设置 maxCount 时不渲染折叠头像。
    expect(wrapper.findAll('.wd-avatar')).toHaveLength(2)
  })

  it('cascading/vertical/customClass/customStyle 反映到根节点', async () => {
    const { wrapper } = mountGroup({
      items: ['A', 'B'],
      groupProps: { cascading: 'right-up', vertical: true, customClass: 'my-group', customStyle: 'margin: 8px;' }
    })
    await flush()
    const group = wrapper.get('.wd-avatar-group')
    expect(group.classes()).toContain('wd-avatar-group--right-up')
    expect(group.classes()).toContain('is-vertical')
    expect(group.classes()).toContain('my-group')
    expect((group.element as HTMLElement).style.margin).toBe('8px')
    expect(wrapper.get('.wd-avatar-group__body').classes()).toContain('is-vertical')
  })

  it('maxCount 未设置、0、负数、非法值都不限制；字符串按旧运行时 parseInt 解析', async () => {
    for (const value of [undefined, 0, -2, 'abc']) {
      const { wrapper, groupProps } = mountGroup({ items: ['A', 'B', 'C'] })
      groupProps.value = { maxCount: value }
      await flush()
      expect(visibleItems(wrapper)).toEqual(['A', 'B', 'C'])
      expect(wrapper.findAll('.wd-avatar')).toHaveLength(3)
    }

    const { wrapper, groupProps } = mountGroup({ items: ['A', 'B', 'C'], groupProps: { maxCount: 2 } })
    groupProps.value = { maxCount: '2' as unknown as number }
    await flush()
    expect(visibleItems(wrapper)).toEqual(['A', 'B'])
  })
})

describe('AvatarGroup 隐藏成员与身份', () => {
  it('maxCount 隐藏尾部队列但保留零尺寸锚点，id 与位置不变', async () => {
    const { wrapper, groupProps } = mountGroup({ items: ['A', 'B', 'C', 'D', 'E'], groupProps: { maxCount: 3 } })
    await flush()

    expect(memberNodes(wrapper)).toHaveLength(5)
    expect(visibleItems(wrapper)).toEqual(['A', 'B', 'C'])
    const before = byItem(wrapper)
    for (const item of ['D', 'E']) {
      const hidden = before.get(item)!
      expect(hidden.element.style.width).toBe('0px')
      expect(hidden.element.style.height).toBe('0px')
      expect(hidden.element.style.opacity).toBe('0')
      expect(hidden.element.style.marginLeft).toBe('0px')
      expect(hidden.element.classList.contains('is-hidden')).toBe(true)
    }
    // 隐藏项仍在 DOM 中，且保持原有顺序。
    expect(memberNodes(wrapper).map((node) => node.id)).toEqual(['A', 'B', 'C', 'D', 'E'].map((item) => before.get(item)!.id))

    groupProps.value = { maxCount: 5 }
    await flush()
    expect(visibleItems(wrapper)).toEqual(['A', 'B', 'C', 'D', 'E'])
    // 不再超出数量，折叠头像整体消失。
    expect(wrapper.findAll('.wd-avatar')).toHaveLength(5)
    const after = byItem(wrapper)
    for (const item of ['A', 'B', 'C', 'D', 'E']) expect(after.get(item)!.id).toBe(before.get(item)!.id)

    groupProps.value = { maxCount: 2 }
    await flush()
    expect(visibleItems(wrapper)).toEqual(['A', 'B'])
    expect(byItem(wrapper).get('C')!.id).toBe(before.get('C')!.id)
  })

  it('折叠头像不注册为成员，计数按全部注册成员计算', async () => {
    const { wrapper } = mountGroup({ items: ['A', 'B', 'C', 'D', 'E'], groupProps: { maxCount: 3 } })
    await flush()
    const collapse = collapseNode(wrapper)
    expect(collapse.textContent?.trim()).toBe('+2')
    expect(collapse.style.backgroundColor).toBe('rgb(235, 237, 240)')
    expect(collapse.style.color).toBe('rgb(150, 151, 153)')
    // 若折叠头像被计入成员，会得到 +1。
    expect(collapse.textContent?.trim()).not.toBe('+1')
    expect(memberNodes(wrapper)).toHaveLength(5)
  })

  it('删除隐藏成员后折叠计数同步，恢复项使用新身份', async () => {
    const { wrapper, items } = mountGroup({ items: ['A', 'B', 'C', 'D'], groupProps: { maxCount: 2 } })
    await flush()
    const before = byItem(wrapper)
    expect(collapseNode(wrapper).textContent?.trim()).toBe('+2')

    items.value = ['A', 'B', 'C']
    await flush()
    expect(collapseNode(wrapper).textContent?.trim()).toBe('+1')
    expect(memberNodes(wrapper)).toHaveLength(3)

    items.value = ['A', 'B', 'C', 'D']
    await flush()
    const readded = byItem(wrapper).get('D')!
    expect(readded.id).not.toBe(before.get('D')!.id)
    expect(visibleItems(wrapper)).toEqual(['A', 'B'])
    expect(collapseNode(wrapper).textContent?.trim()).toBe('+2')
    expect(readded.zIndex).toBe(0)
  })

  it('collapseAvatar 覆盖默认 +N 文案', async () => {
    const { wrapper } = mountGroup({ items: ['A', 'B', 'C'], groupProps: { maxCount: 2, collapseAvatar: '更多' } })
    await flush()
    expect(collapseNode(wrapper).textContent?.trim()).toBe('更多')
  })

  it('maxCount 动态变化不改变前面成员的层叠序号', async () => {
    const { wrapper, groupProps } = mountGroup({ items: ['A', 'B', 'C', 'D'], groupProps: { maxCount: 2 } })
    await flush()
    expect(zIndexMap(wrapper)).toEqual({ A: 1, B: 2, C: 0, D: 0 })

    groupProps.value = { maxCount: 4 }
    await flush()
    expect(zIndexMap(wrapper)).toEqual({ A: 1, B: 2, C: 3, D: 4 })

    groupProps.value = { maxCount: 1 }
    await flush()
    expect(zIndexMap(wrapper)).toEqual({ A: 1, B: 0, C: 0, D: 0 })
  })
})

describe('AvatarGroup 层叠方向与几何', () => {
  it('left-up 按顺序递增，right-up 反向；折叠头像位于最上层', async () => {
    const left = mountGroup({ items: ['A', 'B', 'C', 'D'], groupProps: { maxCount: 3 } })
    await flush()
    expect(zIndexMap(left.wrapper)).toEqual({ A: 1, B: 2, C: 3, D: 0 })
    expect(collapseNode(left.wrapper).style.zIndex).toBe('4')

    const right = mountGroup({ items: ['A', 'B', 'C', 'D'], groupProps: { maxCount: 3, cascading: 'right-up' } })
    await flush()
    expect(zIndexMap(right.wrapper)).toEqual({ A: 3, B: 2, C: 1, D: 0 })
    expect(collapseNode(right.wrapper).style.zIndex).toBe('0')
  })

  it('right-up 在 maxCount 大于成员数时仍按旧版取 maxCount 作为参考数量', async () => {
    const { wrapper } = mountGroup({ items: ['A', 'B', 'C'], groupProps: { maxCount: 5, cascading: 'right-up' } })
    await flush()
    expect(zIndexMap(wrapper)).toEqual({ A: 5, B: 4, C: 3 })
    expect(wrapper.findAll('.wd-avatar')).toHaveLength(3)
  })

  it('水平方向用负 margin-left 重叠，首项不重叠，隐藏项无外边距', async () => {
    const { wrapper } = mountGroup({ items: ['A', 'B', 'C'], groupProps: { maxCount: 2 } })
    await flush()
    const map = byItem(wrapper)
    expect(map.get('A')!.element.style.marginLeft).toBe('0px')
    expect(map.get('B')!.element.style.marginLeft).toBe('-9px')
    expect(map.get('C')!.element.style.marginLeft).toBe('0px')
    expect(collapseNode(wrapper).style.marginLeft).toBe('-9px')
  })

  it('vertical 改用 margin-top，折叠头像同样垂直重叠', async () => {
    const { wrapper } = mountGroup({ items: ['A', 'B', 'C'], groupProps: { maxCount: 2, vertical: true } })
    await flush()
    const map = byItem(wrapper)
    expect(map.get('A')!.element.style.marginTop).toBe('0px')
    expect(map.get('A')!.element.style.marginLeft).toBe('')
    expect(map.get('B')!.element.style.marginTop).toBe('-9px')
    expect(collapseNode(wrapper).style.marginTop).toBe('-9px')
    expect(collapseNode(wrapper).style.marginLeft).toBe('')
  })

  it('自定义尺寸按有效尺寸计算负间距', async () => {
    const { wrapper } = mountGroup({ items: ['A', 'B'], groupProps: { size: 80 } })
    await flush()
    const map = byItem(wrapper)
    expect(map.get('A')!.element.style.width).toBe('80px')
    expect(map.get('B')!.element.style.marginLeft).toBe('-20px')

    const own = mountGroup({ items: ['A', 'B'], groupProps: { size: 60 }, avatarProps: (item) => (item === 'B' ? { size: 80 } : {}) })
    await flush()
    expect(byItem(own.wrapper).get('B')!.element.style.marginLeft).toBe('-20px')
  })

  it('组 shape/size 可被子 Avatar 覆盖', async () => {
    const { wrapper } = mountGroup({
      items: ['A', 'B'],
      groupProps: { shape: 'square', size: 'large' },
      avatarProps: (item) => (item === 'B' ? { shape: 'round', size: 'small' } : {})
    })
    await flush()
    const map = byItem(wrapper)
    expect(map.get('A')!.element.style.width).toBe('56px')
    expect(map.get('A')!.element.style.borderRadius).toBe('4px')
    expect(map.get('B')!.element.style.width).toBe('24px')
    expect(map.get('B')!.element.style.borderRadius).toBe('9999px')
  })
})

describe('AvatarGroup 平台顺序', () => {
  it('纯 key 重排后 App/Web 跟随渲染顺序，微信保持注册顺序（不作为渲染顺序）', async () => {
    const { wrapper, items } = mountGroup({ items: ['A', 'B', 'C'] })
    await flush()
    expect(memberNodes(wrapper).map((node) => node.id)).toHaveLength(3)

    items.value = ['C', 'B', 'A']
    await flush()
    // DOM 顺序总是按声明重排。
    expect(
      memberNodes(wrapper).map((node) =>
        Array.from(node.classList)
          .find((name) => name.startsWith('member-'))!
          .slice(7)
      )
    ).toEqual(['C', 'B', 'A'])

    if (usesRegistration) {
      expect(zIndexMap(wrapper)).toEqual({ A: 1, B: 2, C: 3 })
    } else {
      expect(zIndexMap(wrapper)).toEqual({ C: 1, B: 2, A: 3 })
    }
  })

  it('隐藏锚点仍参与 App/Web 顺序读取：重排后可见集合随平台策略变化', async () => {
    const { wrapper, items, groupProps } = mountGroup({ items: ['A', 'B', 'C', 'D'], groupProps: { maxCount: 2 } })
    await flush()
    expect(visibleItems(wrapper)).toEqual(['A', 'B'])

    items.value = ['D', 'C', 'B', 'A']
    await flush()
    if (usesRegistration) {
      // 微信以注册顺序为基线，纯重排不改变可见集合（DOM 顺序为 D/C/B/A，故可见项按 DOM 读出 B/A）。
      expect(visibleItems(wrapper).sort()).toEqual(['A', 'B'])
      expect(zIndexMap(wrapper)).toEqual({ A: 1, B: 2, C: 0, D: 0 })
    } else {
      // 零尺寸隐藏锚点也在元素树/VNode 中，顺序完整，可见集合按新顺序取前两项。
      expect(visibleItems(wrapper)).toEqual(['D', 'C'])
      expect(byItem(wrapper).get('D')!.zIndex).toBe(1)
      expect(byItem(wrapper).get('C')!.zIndex).toBe(2)
      expect(byItem(wrapper).get('B')!.zIndex).toBe(0)
    }
    groupProps.value = { maxCount: 4 }
    await flush()
    expect(visibleItems(wrapper)).toEqual(['D', 'C', 'B', 'A'])
  })

  it('首项卸载后剩余成员身份不变；恢复项按失配平台策略排序', async () => {
    const { wrapper, items } = mountGroup({ items: ['A', 'B', 'C'] })
    await flush()
    const before = byItem(wrapper)

    items.value = ['B', 'C']
    await flush()
    expect(visibleItems(wrapper)).toEqual(['B', 'C'])
    expect(byItem(wrapper).get('B')!.id).toBe(before.get('B')!.id)
    expect(byItem(wrapper).get('C')!.id).toBe(before.get('C')!.id)

    items.value = ['A', 'B', 'C']
    await flush()
    const readded = byItem(wrapper).get('A')!
    // 重新挂载会生成新的稳定 id，不能复用已卸载实例的身份。
    expect(readded.id).not.toBe(before.get('A')!.id)
    expect(byItem(wrapper).get('B')!.id).toBe(before.get('B')!.id)

    if (usesRegistration) {
      // 旧版微信：恢复项追加到注册末尾。
      expect(zIndexMap(wrapper)).toEqual({ B: 1, C: 2, A: 3 })
    } else {
      expect(zIndexMap(wrapper)).toEqual({ A: 1, B: 2, C: 3 })
    }
  })
})

describe('AvatarGroup 嵌套与清理', () => {
  it('嵌套头像组各自维护注册集合、顺序和 maxCount', async () => {
    const outerItems = ref(['X', 'Y'])
    const innerItems = ref(['I1', 'I2'])
    const wrapper = mount(
      defineComponent({
        setup() {
          return () =>
            h(
              WdAvatarGroup,
              { maxCount: 1, customClass: 'outer-group' },
              {
                default: () => [
                  ...outerItems.value.map((item) => h(WdAvatar, { key: item, text: item, customClass: 'member-' + item })),
                  h(
                    WdAvatarGroup,
                    { customClass: 'inner-group' },
                    {
                      default: () => innerItems.value.map((item) => h(WdAvatar, { key: item, text: item, customClass: 'member-' + item }))
                    }
                  )
                ]
              }
            )
        }
      }),
      { attachTo: document.body }
    )
    await flush()

    // 外层查询会穿过内层，嵌套集合靠最近父级区分：内层成员只注册到内层。
    const outerMember = (item: string) => wrapper.get<HTMLElement>('.member-' + item)
    const innerMember = (item: string) => wrapper.get<HTMLElement>('.member-' + item)
    expect(outerMember('X').element.style.width).toBe('36px')
    expect(outerMember('Y').element.style.width).toBe('0px')
    expect(outerMember('Y').element.classList.contains('is-hidden')).toBe(true)
    // 外层 maxCount 只作用于自己的成员，内层两名成员都保持可见。
    expect(innerMember('I1').element.style.width).toBe('36px')
    expect(innerMember('I2').element.style.width).toBe('36px')
    expect(innerMember('I1').element.style.zIndex).toBe('1')
    expect(innerMember('I2').element.style.zIndex).toBe('2')
    expect(outerMember('X').element.style.zIndex).toBe('1')

    const inner = wrapper.get('.inner-group')
    innerItems.value = ['I2', 'I1']
    await flush()
    const innerText = inner.findAll('.wd-avatar').map((node) => node.text().trim())
    expect(innerText).toEqual(['I2', 'I1'])
  })

  it('卸载后清理订阅，重新挂载可再次读取顺序', async () => {
    const first = mountGroup({ items: ['A', 'B'], groupProps: { maxCount: 1 } })
    await flush()
    expect(visibleItems(first.wrapper)).toEqual(['A'])
    first.wrapper.unmount()

    const errors = vi.spyOn(console, 'error').mockImplementation(() => {})
    const second = mountGroup({ items: ['C', 'D', 'E'], groupProps: { maxCount: 2, cascading: 'right-up' } })
    await flush()
    expect(visibleItems(second.wrapper)).toEqual(['C', 'D'])
    expect(zIndexMap(second.wrapper)).toEqual({ C: 2, D: 1, E: 0 })
    second.wrapper.unmount()
    expect(errors).not.toHaveBeenCalled()
    errors.mockRestore()
  })

  it.skipIf(platform !== 'app')('App 元素树缺失成员时明确告警并降级为注册顺序，不冒充成功顺序', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper, groupProps } = mountGroup({ items: ['A', 'B', 'C'], groupProps: { maxCount: 2 } })
    await flush()
    expect(visibleItems(wrapper)).toEqual(['A', 'B'])

    // 模拟平台元素查询漏掉已注册成员：手动摘除一个成员锚点，再触发一次顺序刷新。
    memberNodes(wrapper)[2].remove()
    groupProps.value = { maxCount: 3 }
    await flush()
    expect(warn).toHaveBeenCalledWith('[wd-avatar-group] 平台顺序读取失败或不完整，已按注册顺序降级；该回退不代表 App/Web 排序验证通过')
    // 降级仍保持可用布局：注册顺序 A/B/C 的前三项全部可见。
    expect(visibleItems(wrapper)).toEqual(['A', 'B'])
    warn.mockRestore()
  })
})

describe('AvatarGroup 顺序校验纯函数', () => {
  it('缺失、重复都判为不完整；嵌套组的额外 id 会被忽略', () => {
    expect(alignOrder(null, ['a'])).toBeNull()
    expect(alignOrder([], ['a'])).toBeNull()
    expect(alignOrder(['a'], ['a', 'b'])).toBeNull()
    expect(alignOrder(['a', 'a', 'b'], ['a', 'b'])).toBeNull()
    expect(alignOrder(['nested', 'a', 'b'], ['a', 'b'])).toEqual(['a', 'b'])
    expect(alignOrder(['b', 'a'], ['a', 'b'])).toEqual(['b', 'a'])
  })

  it('元素树读取包含零尺寸节点，且空根返回 null', () => {
    const tree = {
      children: [
        { id: 'a', children: [] },
        { id: '', children: [{ id: 'b', children: [] }] }
      ]
    }
    expect(readElementOrder(tree)).toEqual(['a', 'b'])
    expect(readElementOrder(null)).toBeNull()
  })
})
