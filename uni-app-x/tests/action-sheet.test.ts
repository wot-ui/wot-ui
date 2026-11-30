import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount, type ComponentMountingOptions } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdActionSheet from '../uni_modules/wot-ui-x/components/wd-action-sheet/wd-action-sheet.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdLoading from '../uni_modules/wot-ui-x/components/wd-loading/wd-loading.vue'
import WdTransition from '../uni_modules/wot-ui-x/components/wd-transition/wd-transition.vue'
import type { Action, ActionSheetSelectPayload, Panel, Panels } from '../uni_modules/wot-ui-x/components/wd-action-sheet/types'

enableAutoUnmount(afterEach)

const ScrollViewStub = defineComponent({
  name: 'scroll-view',
  props: { direction: { type: String, default: 'vertical' } },
  setup(props, { slots }) {
    return () => h('div', { class: 'scroll-view-stub', 'data-direction': props.direction }, slots.default?.())
  }
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

async function settle(times = 10) {
  for (let index = 0; index < times; index++) await nextTick()
}

async function mountSheet(props: Record<string, unknown> = {}, slots: ComponentMountingOptions<typeof WdActionSheet>['slots'] = {}) {
  const wrapper = mount(WdActionSheet, {
    props: { duration: 0, modelValue: true, ...props },
    slots,
    global: { stubs: { 'scroll-view': ScrollViewStub } },
    attachTo: document.body
  })
  await settle()
  await vi.advanceTimersByTimeAsync(0)
  await settle()
  return wrapper
}

/** 用父级记录跨事件顺序：直接 mount 只能按事件名分组，无法证明 select→update 的相对次序。 */
function eventFixture(options: { accept?: boolean; props?: Record<string, unknown> } = {}) {
  const log: string[] = []
  const accept = options.accept !== false
  const show = ref(true)
  const wrapper = mount(
    defineComponent({
      setup() {
        return () =>
          h(WdActionSheet, {
            ...options.props,
            modelValue: show.value,
            duration: 0,
            'onUpdate:modelValue': (value: boolean) => {
              log.push(value ? 'update:true' : 'update:false')
              if (accept) show.value = value
            },
            onSelect: (payload: ActionSheetSelectPayload) => log.push(`select:${'index' in payload ? payload.index : 'grid'}`),
            onCancel: () => log.push('cancel'),
            onClose: () => log.push('close'),
            onClickModal: () => log.push('click-modal')
          })
      }
    }),
    { global: { stubs: { 'scroll-view': ScrollViewStub } }, attachTo: document.body }
  )
  return { wrapper, log, show, sheet: () => wrapper.findComponent(WdActionSheet) }
}

async function ready() {
  await settle()
  await vi.advanceTimersByTimeAsync(0)
  await settle()
}

describe('ActionSheet 公共 API 与旧版默认值', () => {
  it('默认值与旧版一致；title/cancelText 不设 default，组件无 expose', () => {
    const wrapper = mount(WdActionSheet)
    expect(wrapper.props()).toMatchObject({
      customClass: '',
      customStyle: '',
      customTitleClass: '',
      modelValue: false,
      actions: [],
      panels: [],
      closeOnClickAction: true,
      closeOnClickModal: true,
      duration: 200,
      zIndex: 10,
      lazyRender: true,
      safeAreaInsetBottom: true,
      rootPortal: false
    })
    expect(wrapper.props().title).toBeUndefined()
    expect(wrapper.props().cancelText).toBeUndefined()
    expect(Reflect.get(wrapper.vm, 'open')).toBeUndefined()
    expect(Reflect.get(wrapper.vm, 'close')).toBeUndefined()
  })

  it('customClass/customStyle/customTitleClass 应用到内容根与标题', async () => {
    const wrapper = await mountSheet({ title: '标题', customClass: 'my-sheet', customStyle: 'margin-bottom:6px;', customTitleClass: 'my-title' })
    const root = wrapper.get('.wd-action-sheet')
    expect(root.classes()).toContain('my-sheet')
    expect((root.element as HTMLElement).style.marginBottom).toBe('6px')
    expect(wrapper.get('.wd-action-sheet__title').classes()).toContain('my-title')
  })

  it('透传给 Popup 的位置/层级/懒渲染/圆角与透明外层；不伪造 Popup 没有的 safeArea prop', async () => {
    const wrapper = await mountSheet({ modelValue: false, lazyRender: false, zIndex: 24, rootPortal: false })
    const popup = wrapper.findComponent(WdPopup)
    expect(popup.props('position')).toBe('bottom')
    expect(popup.props('zIndex')).toBe(24)
    expect(popup.props('lazyRender')).toBe(false)
    expect(popup.props('round')).toBe(true)
    expect(popup.props('closeOnClickModal')).toBe(true)
    expect(popup.props('rootPortal')).toBe(false)
    expect(Object.keys(WdPopup.props)).not.toContain('safeAreaInsetBottom')
    // lazyRender=false 时关闭状态也创建内容；外层透明，背景由内容根节点负责。
    expect(wrapper.find('.wd-action-sheet').exists()).toBe(true)
    const transition = wrapper.findComponent(WdTransition)
    expect(transition.element.style.backgroundColor).toBe('transparent')
  })
})

describe('ActionSheet 结构、slots 与动态数据', () => {
  it('title 仅在非空时渲染，默认关闭图标位于标题内；cancel 位于默认 slot 之外', async () => {
    const wrapper = await mountSheet({ title: '标题', cancelText: '取消', actions: [{ name: 'A' }], panels: [{ icon: 'user', title: 'P' }] })
    expect(wrapper.find('.wd-action-sheet__title').text()).toContain('标题')
    expect(wrapper.find('.wd-action-sheet__title .wd-action-sheet__close .wd-icon').exists()).toBe(true)
    expect(wrapper.find('.wd-action-sheet__gap').exists()).toBe(true)
    expect(wrapper.find('.wd-action-sheet__cancel').text()).toContain('取消')

    const plain = await mountSheet({ actions: [{ name: 'A' }] })
    expect(plain.find('.wd-action-sheet__title').exists()).toBe(false)
    expect(plain.find('.wd-action-sheet__close').exists()).toBe(false)
    expect(plain.find('.wd-action-sheet__gap').exists()).toBe(false)
    expect(plain.find('.wd-action-sheet__cancel').exists()).toBe(false)
    expect(plain.find('.wd-action-sheet__action').classes()).toContain('is-border')
  })

  it('默认 slot 替换 actions 与 panels 两块，cancel 仍独立渲染', async () => {
    const actions: Action[] = [{ name: 'A' }]
    const panels: Panels = [{ icon: 'user', title: 'P' }]
    const wrapper = await mountSheet({ actions, panels, cancelText: '取消' }, { default: () => h('view', { class: 'custom-slot' }, '自定义') })
    expect(wrapper.find('.custom-slot').exists()).toBe(true)
    expect(wrapper.findAll('.wd-action-sheet__action')).toHaveLength(0)
    expect(wrapper.findAll('.wd-action-sheet__panel')).toHaveLength(0)
    expect(wrapper.find('.wd-action-sheet__cancel').exists()).toBe(true)
  })

  it('close slot 收到 close 方法并替换默认关闭图标', async () => {
    const closeSlot = vi.fn()
    const wrapper = await mountSheet(
      { title: '标题' },
      {
        close: (params: { close: () => void }) => {
          closeSlot(params)
          return h('view', { class: 'custom-close', onClick: params.close }, '关闭')
        }
      }
    )
    expect(closeSlot).toHaveBeenCalled()
    closeSlot.mockClear()
    expect(wrapper.find('.wd-action-sheet__close .wd-icon').exists()).toBe(false)
    await wrapper.get('.custom-close').trigger('click')
    await settle()
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
    expect(wrapper.emitted('close')).toEqual([[]])
  })

  it('动态 actions/panels、空数组及一维/二维切换会更新布局', async () => {
    const wrapper = await mountSheet({ actions: [{ name: 'A' }], panels: [{ icon: 'user', title: 'P1' }] })
    expect(wrapper.findAll('.wd-action-sheet__action')).toHaveLength(1)
    expect(wrapper.findAll('.scroll-view-stub[data-direction="horizontal"]')).toHaveLength(1)

    await wrapper.setProps({ actions: [{ name: 'A' }, { name: 'B' }] })
    expect(wrapper.findAll('.wd-action-sheet__action')).toHaveLength(2)

    await wrapper.setProps({
      panels: [
        [
          { icon: 'user', title: 'P1' },
          { icon: 'star-fill', title: 'P2' }
        ],
        [{ icon: 'save', title: 'P3' }]
      ]
    })
    expect(wrapper.findAll('.scroll-view-stub[data-direction="horizontal"]')).toHaveLength(2)
    expect(wrapper.findAll('.wd-action-sheet__panel')).toHaveLength(3)

    await wrapper.setProps({ actions: [], panels: [] })
    expect(wrapper.findAll('.wd-action-sheet__action')).toHaveLength(0)
    expect(wrapper.findAll('.scroll-view-stub[data-direction="horizontal"]')).toHaveLength(0)
    expect(wrapper.find('.wd-action-sheet__actions').exists()).toBe(false)
    expect(wrapper.find('.wd-action-sheet__panels-wrap').exists()).toBe(false)
  })

  it('同一数组原位 push 后布局跟随更新', async () => {
    const actions = ref<Action[]>([{ name: 'A' }])
    const wrapper = mount(
      defineComponent({
        setup() {
          return () => h(WdActionSheet, { modelValue: true, duration: 0, actions: actions.value })
        }
      }),
      { global: { stubs: { 'scroll-view': ScrollViewStub } }, attachTo: document.body }
    )
    await ready()
    expect(wrapper.findAll('.wd-action-sheet__action')).toHaveLength(1)
    actions.value.push({ name: 'B' })
    await settle()
    expect(wrapper.findAll('.wd-action-sheet__action')).toHaveLength(2)
  })
})

describe('ActionSheet 选择载荷与状态', () => {
  it('actions 载荷为 {item,index}，item 保留原对象且不修改', async () => {
    const actions: Action[] = [{ name: 'A', description: '描述' }, { name: 'B' }]
    const snapshot = JSON.parse(JSON.stringify(actions))
    const wrapper = await mountSheet({ actions })
    await wrapper.findAll('.wd-action-sheet__action')[1].trigger('click')
    const payload = wrapper.emitted('select')![0][0] as { item: Action; index: number }
    expect(payload).toEqual({ item: actions[1], index: 1 })
    expect(payload.item).toBe((wrapper.props('actions') as Action[])[1])
    expect(actions).toEqual(snapshot)
  })

  it('一维 panels 载荷为 {item,index}（index 即列下标），不修改原数组', async () => {
    const panels: Panel[] = [
      { icon: 'user', title: 'P1' },
      { icon: 'star-fill', title: 'P2' }
    ]
    const snapshot = JSON.parse(JSON.stringify(panels))
    const wrapper = await mountSheet({ panels })
    await wrapper.findAll('.wd-action-sheet__panel')[1].trigger('click')
    const payload = wrapper.emitted('select')![0][0] as { item: Panel; index: number }
    expect(payload).toEqual({ item: panels[1], index: 1 })
    expect(payload.item).toBe((wrapper.props('panels') as Panel[])[1])
    expect('rowIndex' in payload).toBe(false)
    expect(panels).toEqual(snapshot)
  })

  it('二维 panels 载荷为 {item,rowIndex,colIndex}，不归一成 index', async () => {
    const rows: Panel[][] = [
      [
        { icon: 'user', title: 'P1' },
        { icon: 'star-fill', title: 'P2' }
      ],
      [{ icon: 'save', title: 'P3' }]
    ]
    const snapshot = JSON.parse(JSON.stringify(rows))
    const wrapper = await mountSheet({ panels: rows })
    const panelWrappers = wrapper.findAll('.wd-action-sheet__panel')
    await panelWrappers[1].trigger('click')
    await panelWrappers[2].trigger('click')
    const first = wrapper.emitted('select')![0][0] as Record<string, unknown>
    const second = wrapper.emitted('select')![1][0] as Record<string, unknown>
    expect(first).toEqual({ item: rows[0][1], rowIndex: 0, colIndex: 1 })
    expect(first.item).toBe((wrapper.props('panels') as Panel[][])[0][1])
    expect(second).toEqual({ item: rows[1][0], rowIndex: 1, colIndex: 0 })
    expect('index' in first).toBe(false)
    expect(rows).toEqual(snapshot)
  })

  it('混合形状按首项判型并跳过非法项，不新增 API', async () => {
    const first = { icon: 'user', title: 'P1' }
    const stray = { icon: 'star-fill', title: 'P2' }
    const wrapper = await mountSheet({ panels: [[first], stray] as unknown as Panels })
    expect(wrapper.findAll('.scroll-view-stub[data-direction="horizontal"]')).toHaveLength(1)
    expect(wrapper.findAll('.wd-action-sheet__panel')).toHaveLength(1)
    await wrapper.get('.wd-action-sheet__panel').trigger('click')
    expect(wrapper.emitted('select')![0][0]).toEqual({ item: first, rowIndex: 0, colIndex: 0 })

    const rowMode = await mountSheet({ panels: [first, [stray]] as unknown as Panels })
    expect(rowMode.findAll('.wd-action-sheet__panel')).toHaveLength(1)
    await rowMode.get('.wd-action-sheet__panel').trigger('click')
    expect(rowMode.emitted('select')![0][0]).toEqual({ item: first, index: 0 })
  })

  it('disabled/loading 不选择也不请求关闭；loading 替代名称与描述', async () => {
    const actions: Action[] = [{ name: '禁用', disabled: true }, { name: '加载', description: '描述', loading: true }, { name: '可用' }]
    const wrapper = await mountSheet({ actions })
    const items = wrapper.findAll('.wd-action-sheet__action')
    expect(items[0].classes()).toContain('wd-action-sheet__action--disabled')
    expect(items[1].classes()).toContain('wd-action-sheet__action--loading')
    await items[0].trigger('click')
    await items[1].trigger('click')
    expect(wrapper.emitted('select')).toBeUndefined()
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(items[1].findComponent(WdLoading).exists()).toBe(true)
    expect(items[1].text()).not.toContain('加载')
    expect(items[1].text()).not.toContain('描述')
    await items[2].trigger('click')
    expect(wrapper.emitted('select')).toHaveLength(1)
  })

  it('disabled 与 action.color 的旧优先级：显式 color 覆盖禁用色', async () => {
    const wrapper = await mountSheet({ actions: [{ name: '禁用', disabled: true, color: '#FF0000' }] })
    const name = wrapper.get('.wd-action-sheet__name')
    expect((name.element as HTMLElement).style.color).toBe('rgb(255, 0, 0)')
  })
})

describe('ActionSheet 事件顺序与受控关闭', () => {
  it('select 后请求关闭：select → update(false)，不附加 close', async () => {
    const fixture = eventFixture({ props: { actions: [{ name: 'A' }] } })
    await ready()
    await fixture.sheet().findAll('.wd-action-sheet__action')[0].trigger('click')
    await settle()
    expect(fixture.log).toEqual(['select:0', 'update:false'])
    expect(fixture.show.value).toBe(false)
  })

  it('closeOnClickAction=false 只选择，不请求关闭', async () => {
    const fixture = eventFixture({ props: { actions: [{ name: 'A' }], closeOnClickAction: false } })
    await ready()
    await fixture.sheet().findAll('.wd-action-sheet__action')[0].trigger('click')
    await settle()
    expect(fixture.log).toEqual(['select:0'])
    expect(fixture.show.value).toBe(true)
  })

  it('cancel 先 cancel 后 update(false)，不附加 close', async () => {
    const fixture = eventFixture({ props: { actions: [{ name: 'A' }], cancelText: '取消' } })
    await ready()
    await fixture.sheet().get('.wd-action-sheet__cancel').trigger('click')
    await settle()
    expect(fixture.log).toEqual(['cancel', 'update:false'])
  })

  it('标题关闭先 update(false) 后 close', async () => {
    const fixture = eventFixture({ props: { title: '标题' } })
    await ready()
    await fixture.sheet().get('.wd-action-sheet__close .wd-icon').trigger('click')
    await settle()
    expect(fixture.log).toEqual(['update:false', 'close'])
  })

  it('遮罩总派发 click-modal；closeOnClickModal 决定是否 update/close，且不双发', async () => {
    const closing = eventFixture({ props: { actions: [{ name: 'A' }] } })
    await ready()
    await closing.sheet().get('.wd-overlay').trigger('click')
    await settle()
    expect(closing.log).toEqual(['click-modal', 'update:false', 'close'])
    expect(closing.sheet().emitted('update:modelValue')).toHaveLength(1)
    expect(closing.sheet().emitted('close')).toHaveLength(1)

    const blocked = eventFixture({ props: { closeOnClickModal: false } })
    await ready()
    await blocked.sheet().get('.wd-overlay').trigger('click')
    await settle()
    expect(blocked.log).toEqual(['click-modal'])
    expect(blocked.sheet().emitted('update:modelValue')).toBeUndefined()
    expect(blocked.sheet().emitted('close')).toBeUndefined()
    expect(blocked.show.value).toBe(true)
  })

  it('父级拒绝更新时保持打开；接受后才关闭', async () => {
    const rejected = eventFixture({ accept: false, props: { actions: [{ name: 'A' }] } })
    await ready()
    await rejected.sheet().findAll('.wd-action-sheet__action')[0].trigger('click')
    await settle()
    expect(rejected.sheet().props('modelValue')).toBe(true)
    expect(rejected.sheet().getComponent(WdTransition).props('show')).toBe(true)
    expect(rejected.sheet().emitted('update:modelValue')).toEqual([[false]])

    const accepted = eventFixture({ props: { actions: [{ name: 'A' }] } })
    await ready()
    await accepted.sheet().findAll('.wd-action-sheet__action')[0].trigger('click')
    await settle()
    await vi.advanceTimersByTimeAsync(0)
    await settle()
    expect(accepted.sheet().props('modelValue')).toBe(false)
    expect(accepted.sheet().getComponent(WdTransition).props('show')).toBe(false)
  })

  it('enter/after-enter/leave/after-leave 保留旧事件名并随 Popup 生命周期派发', async () => {
    const wrapper = await mountSheet({ actions: [{ name: 'A' }] })
    expect(wrapper.emitted('enter')).toHaveLength(1)
    expect(wrapper.emitted('after-enter')).toHaveLength(1)
    await wrapper.setProps({ modelValue: false })
    await vi.advanceTimersByTimeAsync(0)
    await settle()
    expect(wrapper.emitted('leave')).toHaveLength(1)
    expect(wrapper.emitted('after-leave')).toHaveLength(1)
  })
})
