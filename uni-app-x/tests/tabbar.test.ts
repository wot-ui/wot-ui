import { resolve } from 'node:path'
import { compile } from 'sass'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdTabbar from '../uni_modules/wot-ui-x/components/wd-tabbar/wd-tabbar.vue'
import WdTabbarItem from '../uni_modules/wot-ui-x/components/wd-tabbar-item/wd-tabbar-item.vue'

enableAutoUnmount(afterEach)
afterEach(() => {
  vi.unstubAllGlobals()
})

interface Item {
  id: string
  name?: number | string
  title?: string
}

const defaultItems: Item[] = [
  { id: 'a', title: '首页' },
  { id: 'b', title: '分类' },
  { id: 'c', title: '我的' }
]

async function flush(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function deferred() {
  let resolve!: (value: boolean) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<boolean>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function mountTabbar(
  options: {
    modelValue?: number | string
    items?: Item[]
    beforeChange?: (value: number | string) => unknown
    itemSlot?: (item: Item) => unknown
    tabbarProps?: Record<string, unknown>
  } = {}
) {
  const items = ref<Item[]>(options.items || defaultItems)
  const calls: string[] = []
  const wrapper = mount(WdTabbar, {
    props: {
      modelValue: options.modelValue === undefined ? 0 : options.modelValue,
      beforeChange: options.beforeChange as never,
      ...(options.tabbarProps || {}),
      'onUpdate:modelValue': (value: number | string) => calls.push('update:' + String(value)),
      onChange: (payload: { value: number | string }) => calls.push('change:' + String(payload.value))
    },
    slots: {
      default: () =>
        items.value.map((item) =>
          h(
            WdTabbarItem,
            { key: item.id, name: item.name, title: item.title },
            options.itemSlot ? { default: () => options.itemSlot!(item) } : undefined
          )
        )
    },
    global: { config: { warnHandler: () => {} } }
  })
  return { items, wrapper, calls }
}

function itemAt(wrapper: ReturnType<typeof mountTabbar>['wrapper'], index: number) {
  const items = wrapper.findAll('.wd-tabbar-item')
  expect(items.length).toBeGreaterThan(index)
  return items[index]
}

function activeIndexes(wrapper: ReturnType<typeof mountTabbar>['wrapper']): number[] {
  const result: number[] = []
  wrapper.findAll('.wd-tabbar-item').forEach((item, index) => {
    const title = item.find('.wd-tabbar-item__body-title')
    if (title.exists() && title.classes().includes('is-active')) result.push(index)
  })
  return result
}

describe('Tabbar 选中身份与同值语义', () => {
  it('modelValue 默认 0；无 name 子项按平台顺序索引选中', async () => {
    const wrapper = mount(WdTabbar, {
      slots: {
        default: () => defaultItems.map((item) => h(WdTabbarItem, { key: item.id, title: item.title }))
      }
    })
    await flush()
    expect(activeIndexes(wrapper)).toEqual([0])
  })

  it('无 name 时按索引选中，显式 name 优先且区分数字 0 与字符串 0', async () => {
    const named = mountTabbar({
      items: [
        { id: 'zero', name: 0, title: '数字零' },
        { id: 'string', name: '0', title: '字符串零' },
        { id: 'plain', title: '无名' }
      ],
      modelValue: 0
    })
    await flush()
    expect(activeIndexes(named.wrapper)).toEqual([0])

    await named.wrapper.setProps({ modelValue: '0' })
    await flush()
    expect(activeIndexes(named.wrapper)).toEqual([1])
  })

  it('空字符串 name 是显式标识，不回落索引', async () => {
    const { wrapper } = mountTabbar({
      items: [
        { id: 'empty', name: '', title: '空串' },
        { id: 'plain', title: '无名' }
      ],
      modelValue: ''
    })
    await flush()
    expect(activeIndexes(wrapper)).toEqual([0])
    await wrapper.setProps({ modelValue: 0 })
    await flush()
    // 0 不是空串，也不是另一项的 name；无 name 项索引为 1，不应误命中。
    expect(activeIndexes(wrapper)).toEqual([])
  })

  it('active === modelValue 时直接返回：不调用 beforeChange、不发事件', async () => {
    const beforeChange = vi.fn(() => true)
    const { wrapper, calls } = mountTabbar({ modelValue: 1, beforeChange })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    await flush()
    expect(beforeChange).not.toHaveBeenCalled()
    expect(calls).toEqual([])
  })

  it('切换通过后先 update:modelValue 再 change({value})', async () => {
    const beforeChange = vi.fn(() => true)
    const { wrapper, calls } = mountTabbar({ modelValue: 0, beforeChange })
    await flush()
    await itemAt(wrapper, 2).trigger('click')
    await flush()
    expect(beforeChange).toHaveBeenCalledTimes(1)
    expect(beforeChange).toHaveBeenCalledWith(2)
    expect(calls).toEqual(['update:2', 'change:2'])
  })

  it('具名子项把 name 原样传给 beforeChange 与事件', async () => {
    const beforeChange = vi.fn(() => true)
    const { wrapper, calls } = mountTabbar({
      items: [
        { id: 'a', name: 'home', title: '首页' },
        { id: 'b', name: 'cart', title: '分类' }
      ],
      modelValue: 'home',
      beforeChange
    })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    await flush()
    expect(calls).toEqual(['update:cart', 'change:cart'])
  })
})

describe('Tabbar beforeChange 拦截', () => {
  it('同步 false 阻止切换', async () => {
    const { wrapper, calls } = mountTabbar({ modelValue: 0, beforeChange: () => false })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    await flush()
    expect(calls).toEqual([])
  })

  it('Promise resolve(true) 才提交，resolve(false)/reject/同步抛错都安全拒绝', async () => {
    const pass = deferred()
    const passMount = mountTabbar({ modelValue: 0, beforeChange: () => pass.promise })
    await flush()
    await itemAt(passMount.wrapper, 1).trigger('click')
    await flush()
    expect(passMount.calls).toEqual([])
    pass.resolve(true)
    await flush()
    expect(passMount.calls).toEqual(['update:1', 'change:1'])

    const deny = deferred()
    const denyMount = mountTabbar({ modelValue: 0, beforeChange: () => deny.promise })
    await flush()
    await itemAt(denyMount.wrapper, 1).trigger('click')
    deny.resolve(false)
    await flush()
    expect(denyMount.calls).toEqual([])

    const rejectMount = mountTabbar({ modelValue: 0, beforeChange: () => Promise.reject(new Error('no')) })
    await flush()
    await itemAt(rejectMount.wrapper, 1).trigger('click')
    await flush()
    expect(rejectMount.calls).toEqual([])

    const throwMount = mountTabbar({
      modelValue: 0,
      beforeChange: () => {
        throw new Error('boom')
      }
    })
    await flush()
    await itemAt(throwMount.wrapper, 1).trigger('click')
    await flush()
    expect(throwMount.calls).toEqual([])
  })

  it('快速切换只提交最新一次请求', async () => {
    const first = deferred()
    const second = deferred()
    const queue = [first, second]
    const beforeChange = vi.fn(() => queue.shift()!.promise)
    const { wrapper, calls } = mountTabbar({ modelValue: 0, beforeChange })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    await itemAt(wrapper, 2).trigger('click')
    await flush()
    first.resolve(true)
    await flush()
    expect(calls).toEqual([])
    second.resolve(true)
    await flush()
    expect(calls).toEqual(['update:2', 'change:2'])
  })

  it('等待期间父级更新 modelValue 时取消迟到结果', async () => {
    const pending = deferred()
    const { wrapper, calls } = mountTabbar({ modelValue: 0, beforeChange: () => pending.promise })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    await wrapper.setProps({ modelValue: 2 })
    pending.resolve(true)
    await flush()
    expect(calls).toEqual([])
  })

  it('等待期间目标被移除或改名时取消，而不是切到同名位置', async () => {
    const pending = deferred()
    const removed = mountTabbar({ modelValue: 0, beforeChange: () => pending.promise })
    await flush()
    await itemAt(removed.wrapper, 1).trigger('click')
    removed.items.value = [defaultItems[0], defaultItems[2]]
    await flush()
    pending.resolve(true)
    await flush()
    expect(removed.calls).toEqual([])

    const rename = deferred()
    const renamed = mountTabbar({ modelValue: 0, beforeChange: () => rename.promise })
    await flush()
    await itemAt(renamed.wrapper, 1).trigger('click')
    renamed.items.value = [
      { id: 'a', title: '首页' },
      { id: 'b', name: 'renamed', title: '分类' },
      { id: 'c', title: '我的' }
    ]
    await flush()
    rename.resolve(true)
    await flush()
    expect(renamed.calls).toEqual([])
  })

  it('无名项在顺序未就绪时点击会等待结果，不提前猜索引', async () => {
    const { wrapper, calls } = mountTabbar({ modelValue: 0 })
    // 不等顺序查询完成就点击第三项。
    await itemAt(wrapper, 2).trigger('click')
    await flush()
    expect(calls).toEqual(['update:2', 'change:2'])
  })

  it('等待期间无名项索引变化时取消过期目标，而不是切到新索引上的项', async () => {
    const pending = deferred()
    const { items, wrapper, calls } = mountTabbar({ modelValue: 0, beforeChange: () => pending.promise })
    await flush()
    // 点击 B（当时索引 1）。
    await itemAt(wrapper, 1).trigger('click')
    // 删除 A 后 B 变成索引 0，原目标 1 已失效。
    items.value = [defaultItems[1], defaultItems[2]]
    await flush()
    pending.resolve(true)
    await flush()
    expect(calls).toEqual([])
  })

  it('卸载后迟到的 beforeChange 不写回父级', async () => {
    const pending = deferred()
    const calls: string[] = []
    const wrapper = mount(WdTabbar, {
      props: {
        modelValue: 0,
        beforeChange: () => pending.promise,
        'onUpdate:modelValue': (value: number | string) => calls.push('update:' + String(value)),
        onChange: (payload: { value: number | string }) => calls.push('change:' + String(payload.value))
      },
      slots: { default: () => defaultItems.map((item) => h(WdTabbarItem, { key: item.id, title: item.title })) }
    })
    await flush()
    await itemAt(wrapper, 1).trigger('click')
    wrapper.unmount()
    pending.resolve(true)
    await flush()
    expect(calls).toEqual([])
  })
})

describe('Tabbar 插槽、无父级与外观', () => {
  it('default slot 完全替换内置 Badge/图标/标题', async () => {
    const { wrapper } = mountTabbar({
      modelValue: 0,
      itemSlot: () => h('text', { class: 'custom-slot' }, '发布')
    })
    await flush()
    const item = itemAt(wrapper, 0)
    expect(item.find('.custom-slot').text()).toBe('发布')
    expect(item.find('.wd-badge').exists()).toBe(false)
    expect(item.find('.wd-tabbar-item__body-title').exists()).toBe(false)
    expect(item.find('.wd-tabbar-item__body').exists()).toBe(false)
  })

  it('icon slot 得到 active 且优先于 icon prop', async () => {
    const activeTexts: string[] = []
    const iconItems: Item[] = [
      { id: 'a', title: '首页', name: 'a' },
      { id: 'b', title: '分类', name: 'b' }
    ]
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 'b' },
      slots: {
        default: () =>
          iconItems.map((item) =>
            h(
              WdTabbarItem,
              { key: item.id, title: item.title, name: item.name, icon: 'home' },
              {
                icon: ({ active }: { active: boolean }) => {
                  activeTexts.push(String(active))
                  return h('text', { class: 'icon-slot' }, String(active))
                }
              }
            )
          )
      }
    })
    await flush()
    const second = itemAt(wrapper, 1)
    expect(second.find('.icon-slot').exists()).toBe(true)
    // icon slot 存在时不再渲染内置 WdIcon。
    expect(second.find('.wd-tabbar-item__body-icon').exists()).toBe(false)
    expect(activeTexts[activeTexts.length - 1]).toBe('true')
    await wrapper.setProps({ modelValue: 'a' })
    await flush()
    expect(activeTexts[activeTexts.length - 1]).toBe('false')
  })

  it('未提供 icon slot 时才渲染 icon prop', async () => {
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 'a' },
      slots: {
        default: () => [h(WdTabbarItem, { key: 'a', title: '首页', name: 'a', icon: 'home' })]
      }
    })
    await flush()
    const icon = itemAt(wrapper, 0).find('.wd-tabbar-item__body-icon')
    expect(icon.exists()).toBe(true)
    expect(icon.classes()).toContain('is-active')
  })

  it('没有父 Tabbar 时保持未激活且点击无效', async () => {
    const wrapper = mount(WdTabbarItem, { props: { title: '孤立项' } })
    await flush()
    expect(wrapper.find('.wd-tabbar-item__body-title').classes()).toContain('is-inactive')
    await wrapper.trigger('click')
    await flush()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('customClass/customStyle 与 zIndex 生效', async () => {
    const { wrapper } = mountTabbar({ modelValue: 0, tabbarProps: { customClass: 'my-tabbar', customStyle: 'opacity:0.9;', zIndex: 20 } })
    await flush()
    const bar = wrapper.find('.wd-tabbar')
    expect(bar.classes()).toContain('my-tabbar')
    const style = (bar.element as HTMLElement).style
    expect(style.opacity).toBe('0.9')
    expect(style.zIndex).toBe('20')
  })
})

describe('Tabbar 固定定位、占位与安全区', () => {
  function stubMeasure(initialHeight: number) {
    const state = { height: initialHeight, resizes: [] as Array<() => void> }
    const query = {
      in: () => query,
      select: () => ({ boundingClientRect: () => query }),
      exec: (done: (rects: unknown) => void) => done([{ width: 320, height: state.height }])
    }
    vi.stubGlobal('uni', {
      createSelectorQuery: () => query,
      onWindowResize: (callback: () => void) => state.resizes.push(callback),
      offWindowResize: () => {}
    })
    return state
  }

  it('fixed + placeholder + round + safe：外层附加安全区占位，条本身带 wd-tabbar--fixed/--safe', async () => {
    const state = stubMeasure(60)
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0, fixed: true, placeholder: true, safeAreaInsetBottom: true, shape: 'round' },
      slots: { default: () => defaultItems.map((item) => h(WdTabbarItem, { key: item.id, title: item.title })) }
    })
    await flush()
    const outer = wrapper.find('.wd-tabbar__wrapper')
    const bar = wrapper.find('.wd-tabbar')
    expect(outer.classes()).toContain('wd-tabbar__placeholder')
    expect((outer.element as HTMLElement).style.height).toBe('60px')
    expect(bar.classes()).toContain('wd-tabbar--fixed')
    expect(bar.classes()).toContain('wd-tabbar--safe')
    expect(bar.classes()).toContain('wd-tabbar--round')

    // 窗口变化重测并更新占位高度。
    state.height = 72
    state.resizes.forEach((callback) => callback())
    await flush()
    expect((outer.element as HTMLElement).style.height).toBe('72px')
  })

  it('default + safe 不额外加外层安全区 class；bordered 生成真实边框节点', async () => {
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0, fixed: true, placeholder: true, safeAreaInsetBottom: true, bordered: true },
      slots: { default: () => defaultItems.map((item) => h(WdTabbarItem, { key: item.id, title: item.title })) }
    })
    await flush()
    const outer = wrapper.find('.wd-tabbar__wrapper')
    expect(outer.classes()).not.toContain('wd-tabbar__placeholder')
    expect(wrapper.find('.wd-tabbar__border').exists()).toBe(true)
    expect(wrapper.find('.wd-tabbar--default').classes()).toContain('wd-tabbar--safe')
  })

  it('非安全区占位直接消费组件高度变量，局部覆盖后无需依赖缓存测量', async () => {
    const state = stubMeasure(60)
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0, fixed: true, placeholder: true, safeAreaInsetBottom: false },
      slots: { default: () => defaultItems.map((item) => h(WdTabbarItem, { key: item.id, title: item.title })) }
    })
    await flush()
    const outer = wrapper.find('.wd-tabbar__wrapper')
    expect((outer.element as HTMLElement).style.height).toBe('var(--wot-tabbar-height,50px)')

    state.height = 72
    state.resizes.forEach((callback) => callback())
    await flush()
    expect((outer.element as HTMLElement).style.height).toBe('var(--wot-tabbar-height,50px)')
  })

  it('关闭 fixed 或 placeholder 时清理旧占位，不保留上次高度', async () => {
    stubMeasure(60)
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0, fixed: true, placeholder: true, safeAreaInsetBottom: true, shape: 'round' },
      slots: { default: () => defaultItems.map((item) => h(WdTabbarItem, { key: item.id, title: item.title })) }
    })
    await flush()
    expect((wrapper.find('.wd-tabbar__wrapper').element as HTMLElement).style.height).toBe('60px')

    await wrapper.setProps({ fixed: false })
    await flush()
    const outer = wrapper.find('.wd-tabbar__wrapper')
    expect(outer.classes()).not.toContain('wd-tabbar__placeholder')
    expect((outer.element as HTMLElement).style.height).toBe('')

    await wrapper.setProps({ fixed: true, placeholder: false })
    await flush()
    expect((wrapper.find('.wd-tabbar__wrapper').element as HTMLElement).style.height).toBe('')
  })

  it('round 且有边框时不绘制 default 顶部边框', async () => {
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0, bordered: true, shape: 'round' },
      slots: { default: () => defaultItems.map((item) => h(WdTabbarItem, { key: item.id, title: item.title })) }
    })
    await flush()
    expect(wrapper.find('.wd-tabbar__border').exists()).toBe(false)
    expect(wrapper.find('.wd-tabbar').attributes('style')).toContain('box-shadow:')
  })
})

/**
 * 样式级定位契约：jsdom 不加载组件样式，因此直接编译 index.scss 并做简化级联，
 * 断言 fixed + border / round / safe 组合的最终声明，而不是只查类名是否存在。
 */
describe('fixed + border/round/safe 的最终定位（编译后级联）', () => {
  const css = compile(resolve(__dirname, '../uni_modules/wot-ui-x/components/wd-tabbar/index.scss')).css
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match, order) => ({
    selector: match[1].trim(),
    declarations: match[2],
    order
  }))
  /** 本组件只用单类或复合类选择器：按类数量算权重，权重相同取源序后者。 */
  function winning(classes: string[], property: string) {
    let best: { weight: number; order: number; value: string } | undefined
    for (const rule of rules) {
      for (const selector of rule.selector.split(',').map((item) => item.trim())) {
        if (!selector.startsWith('.')) continue
        const names = selector.split('.').filter(Boolean)
        if (!names.every((name) => classes.includes(name))) continue
        const declaration = rule.declarations
          .split(';')
          .map((item) => item.trim())
          .find((item) => item.startsWith(property + ':'))
        if (!declaration) continue
        const value = declaration.slice(property.length + 1).trim()
        if (!best || names.length > best.weight || (names.length === best.weight && rule.order >= best.order)) {
          best = { weight: names.length, order: rule.order, value }
        }
      }
    }
    return best?.value
  }

  it('边框状态不再声明 position，fixed + border 的最终定位仍是 fixed 并占满一行', () => {
    expect(css).not.toMatch(/\.wd-tabbar--border\s*\{[^}]*position/)
    const classes = ['wd-tabbar', 'wd-tabbar--default', 'wd-tabbar--fixed', 'wd-tabbar--border']
    expect(winning(classes, 'position')).toBe('fixed')
    expect(winning(classes, 'width')).toBe('100%')
    expect(winning(classes, 'left')).toBe('0')
    expect(winning(classes, 'bottom')).toBe('0')
  })

  it('fixed + border + safe 保持 fixed，并把安全区计入条内', () => {
    const classes = ['wd-tabbar', 'wd-tabbar--default', 'wd-tabbar--fixed', 'wd-tabbar--safe', 'wd-tabbar--border']
    expect(winning(classes, 'position')).toBe('fixed')
    expect(winning(classes, 'box-sizing')).toBe('content-box')
    expect(winning(classes, 'padding-bottom')).toBe('env(safe-area-inset-bottom)')
  })

  it('round + fixed + border + safe 保持 fixed，并把整条上移安全区距离', () => {
    const classes = ['wd-tabbar', 'wd-tabbar--round', 'wd-tabbar--fixed', 'wd-tabbar--safe', 'wd-tabbar--border']
    expect(winning(classes, 'position')).toBe('fixed')
    expect(winning(classes, 'bottom')).toBe('env(safe-area-inset-bottom)')
  })

  it('只有边框（非 fixed）时仍是 relative 包含块，边框节点绝对定位', () => {
    expect(winning(['wd-tabbar', 'wd-tabbar--default', 'wd-tabbar--border'], 'position')).toBe('relative')
    expect(winning(['wd-tabbar__border'], 'position')).toBe('absolute')
  })

  it('fixed 与 border 组合在 DOM 上同时可达', async () => {
    const wrapper = mount(WdTabbar, {
      props: { modelValue: 0, fixed: true, bordered: true },
      slots: { default: () => defaultItems.map((item) => h(WdTabbarItem, { key: item.id, title: item.title })) }
    })
    await flush()
    const bar = wrapper.get('.wd-tabbar')
    expect(bar.classes()).toContain('wd-tabbar--fixed')
    expect(bar.classes()).toContain('wd-tabbar--border')
    expect(wrapper.find('.wd-tabbar__border').exists()).toBe(true)
  })
})
