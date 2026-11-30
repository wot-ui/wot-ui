import { expectThemeBackground } from './theme-pilot/platform'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdDialog from '../uni_modules/wot-ui-x/components/wd-dialog/wd-dialog.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdIcon from '../uni_modules/wot-ui-x/components/wd-icon/wd-icon.vue'
import WdInput from '../uni_modules/wot-ui-x/components/wd-input/wd-input.vue'
import WdConfigProvider from '../uni_modules/wot-ui-x/components/wd-config-provider/wd-config-provider.vue'
import { useDialog, type Dialog, type DialogResult } from '../uni_modules/wot-ui-x/components/wd-dialog'
import { providePageScrollLock } from '../uni_modules/wot-ui-x/composables/use-page-scroll-lock'

enableAutoUnmount(afterEach)

const noop = () => {}
const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const pageGlobal = { components: { 'scroll-view': scrollViewStub } }

interface MountOptions {
  props?: Record<string, unknown>
  slots?: Record<string, (props: any) => unknown>
  wrapProvider?: boolean
  themeVars?: Record<string, string>
}

function mountDialog(options: MountOptions = {}) {
  let api!: Dialog
  let page!: ReturnType<typeof providePageScrollLock>
  const dialog = () => h(WdDialog, { ...(options.props || {}) }, options.slots)
  const content = options.wrapProvider ? () => h(WdConfigProvider, { themeVars: options.themeVars || {} }, { default: dialog }) : dialog
  const wrapper = mount(
    defineComponent({
      setup() {
        page = providePageScrollLock()
        api = useDialog()
        return content
      }
    }),
    { global: pageGlobal }
  )
  return { wrapper, api, page }
}

async function flush(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

function outcome(promise: Promise<DialogResult>) {
  return promise.then(
    (value) => ({ status: 'resolved' as const, value }),
    (reason) => ({ status: 'rejected' as const, value: reason })
  )
}

async function clickByClass(wrapper: ReturnType<typeof mountDialog>['wrapper'], className: string) {
  await wrapper.get(`${className} .wd-button__native`).trigger('click')
}

describe('WdDialog 组件契约（jsdom 逻辑，不证明 Vapor/原生渲染）', () => {
  it('内置选色与自定义图标的 primary 回退保留，显式颜色优先且主题可更新', async () => {
    const themeVars = ref({
      dialogPrimaryColor: '#112233',
      dialogSuccessColor: '#223344',
      dialogWarningColor: '#334455',
      dialogErrorColor: '#445566'
    })
    let api!: Dialog
    const wrapper = mount(
      defineComponent({
        setup() {
          providePageScrollLock()
          api = useDialog()
          return () => h(WdConfigProvider, { themeVars: themeVars.value }, () => h(WdDialog))
        }
      }),
      { global: pageGlobal }
    )
    const cases = [
      ['success', '#223344'],
      ['warning', '#334455'],
      ['danger', '#445566'],
      ['info', '#112233'],
      ['star-fill', '#112233']
    ] as const
    for (const [icon, color] of cases) {
      api.alert({ icon }).catch(noop)
      await flush()
      expect(wrapper.findComponent(WdIcon).props('color'), icon).toBe(color)
      api.close()
      await flush()
    }
    api.alert({ icon: 'success', iconProps: { color: '#abcdef' } }).catch(noop)
    await flush()
    expect(wrapper.findComponent(WdIcon).props('color')).toBe('#abcdef')
    api.alert({ icon: 'star-fill', iconProps: { color: '' } }).catch(noop)
    await flush()
    expect(wrapper.findComponent(WdIcon).props('color')).toBe('#112233')
    themeVars.value = { ...themeVars.value, dialogPrimaryColor: '#778899' }
    await flush()
    expect(wrapper.findComponent(WdIcon).props('color')).toBe('#778899')
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.runIf(process.env.WOT_X_TEST_PLATFORM === 'app')('App Prompt 避让键盘，关闭或换为 Alert 后忽略旧键盘事件', async () => {
    const { wrapper, api, page } = mountDialog()
    api.prompt({ title: '输入' }).catch(noop)
    await flush()
    const input = wrapper.findComponent(WdInput)
    expect(input.props('adjustPosition')).toBe(false)
    input.vm.$emit('keyboardheightchange', { height: 336 })
    await flush()
    expect(wrapper.findComponent(WdPopup).props('customStyle')).toContain('margin-bottom:336px')
    page.setActive(false)
    await flush()
    input.vm.$emit('keyboardheightchange', { height: 400 })
    await flush()
    page.setActive(true)
    await flush()
    expect(wrapper.findComponent(WdPopup).props('customStyle')).toContain('margin-bottom:0px')
    api.alert({ title: '新的提示' }).catch(noop)
    await flush()
    input.vm.$emit('keyboardheightchange', { height: 400 })
    await flush()
    expect(wrapper.findComponent(WdPopup).props('customStyle')).toContain('margin-bottom:0px')
    api.close()
  })

  it('渲染标题、消息与默认确认按钮；alert 无取消按钮', async () => {
    const { wrapper, api } = mountDialog()
    api.alert({ title: '标题', msg: '正文' }).catch(noop)
    await flush()
    expect(wrapper.find('.wd-dialog__container').exists()).toBe(true)
    expect(wrapper.get('.wd-dialog__title-text').text()).toBe('标题')
    expect(wrapper.get('.wd-dialog__content-text').text()).toBe('正文')
    expect(wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__text').text()).toBe('确定')
    expect(wrapper.find('.wd-dialog__actions-btn--cancel').exists()).toBe(false)
    api.close()
  })

  it('theme=text 时默认按钮与 actions 都强制 variant=text', async () => {
    const { wrapper, api } = mountDialog()
    api.confirm({ title: '文本风格', theme: 'text' }).catch(noop)
    await flush()
    expect(wrapper.get('.wd-dialog__actions').classes()).toContain('is-text')
    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons.length).toBe(2)
    expect(buttons.every((button) => button.props('variant') === 'text')).toBe(true)
    api.close()

    api.show({ title: '动作风格', theme: 'text', actions: [{ text: '动作', type: 'primary', block: true }] }).catch(noop)
    await flush()
    expect(wrapper.findAllComponents(WdButton)[0].props('variant')).toBe('text')
  })

  it('horizontal/vertical 布局与默认按钮顺序保持 cancel → confirm', async () => {
    const { wrapper, api } = mountDialog()
    api.confirm({ title: '水平' }).catch(noop)
    await flush()
    const actions = wrapper.get('.wd-dialog__actions')
    expect(actions.classes()).toContain('wd-dialog__actions--flex')
    expect(actions.classes()).not.toContain('wd-dialog__actions--vertical')
    const texts = wrapper.findAll('.wd-dialog__actions-btn .wd-button__text').map((item) => item.text())
    expect(texts).toEqual(['取消', '确定'])
    api.close()

    api.confirm({ title: '垂直', actionLayout: 'vertical' }).catch(noop)
    await flush()
    expect(wrapper.get('.wd-dialog__actions').classes()).toContain('wd-dialog__actions--vertical')
  })

  it('内置四类图标映射与自定义图标颜色', async () => {
    const { wrapper, api } = mountDialog()
    api.alert({ title: '成功', msg: 'ok', icon: 'success' }).catch(noop)
    await flush()
    expect(wrapper.get('.wd-dialog__icon').classes()).toContain('is-success')
    expect(wrapper.findComponent(WdIcon).props('name')).toBe('check-circle-fill')
    api.close()

    api.alert({ title: '危险', icon: 'danger' }).catch(noop)
    await flush()
    expect(wrapper.get('.wd-dialog__icon').classes()).toContain('is-danger')
    expect(wrapper.findComponent(WdIcon).props('name')).toBe('close-circle-fill')
    api.close()

    api.alert({ title: '自定义', icon: 'star-fill', iconColor: '#FF9500' }).catch(noop)
    await flush()
    expect(wrapper.findComponent(WdIcon).props('name')).toBe('star-fill')
    expect(wrapper.findComponent(WdIcon).props('color')).toBe('#FF9500')
  })

  it('头图、长文本 scroll-view 与最大高度', async () => {
    const { wrapper, api } = mountDialog()
    api.alert({ title: '头图', msg: '内容', headerImage: '/static/black-mao.png' }).catch(noop)
    await flush()
    expect(wrapper.get('.wd-dialog__img').attributes('src')).toBe('/static/black-mao.png')
    expect(wrapper.get('.wd-dialog__scroll').attributes('style')).toContain('max-height: 340px')
    expect(wrapper.get('.wd-dialog__scroll').element.tagName.toLowerCase()).toBe('div')
    api.close()
  })

  it('header/image/title/default/actions 插槽参数与默认内容覆盖', async () => {
    const slots = {
      header: () => h('text', { class: 'slot-header' }, 'HEADER'),
      image: () => h('text', { class: 'slot-image' }, 'IMAGE'),
      title: (slotProps: any) => h('text', { class: 'slot-title' }, `T:${slotProps.title}|I:${slotProps.icon}|N:${slotProps.iconProps?.name}`),
      default: (slotProps: any) =>
        h(
          'text',
          { class: 'slot-default' },
          `D:${slotProps.msg}|${slotProps.type}|${slotProps.inputValue}|${slotProps.showErr}|${slotProps.inputError}`
        ),
      actions: (slotProps: any) =>
        h('view', { class: 'slot-actions' }, [
          h('text', { class: 'slot-confirm', onClick: slotProps.confirm }, 'SLOT_CONFIRM'),
          h('text', { class: 'slot-cancel', onClick: slotProps.cancel }, 'SLOT_CANCEL'),
          h('text', { class: 'slot-close', onClick: slotProps.close }, 'SLOT_CLOSE')
        ])
    }
    const { wrapper, api } = mountDialog({ slots })
    const pending = outcome(api.prompt({ title: '插槽标题', msg: '插槽消息', icon: 'info', inputValue: 'x', inputError: '错误文案' }))
    await flush()
    expect(wrapper.get('.slot-header').text()).toBe('HEADER')
    expect(wrapper.get('.slot-image').text()).toBe('IMAGE')
    expect(wrapper.get('.slot-title').text()).toBe('T:插槽标题|I:info|N:info')
    expect(wrapper.get('.slot-default').text()).toBe('D:插槽消息|prompt|x|false|错误文案')
    expect(wrapper.find('.wd-dialog__actions-btn').exists()).toBe(false)
    // 默认插槽覆盖输入框，直接触发 actions 插槽 confirm 验证真实 slot 参数可用。
    await wrapper.get('.slot-confirm').trigger('click')
    expect(await pending).toEqual({ status: 'resolved', value: { action: 'confirm', value: 'x' } })
  })

  it('actions 插槽 cancel/close 分别拒绝对应 action', async () => {
    const slots = {
      actions: (slotProps: any) =>
        h('view', { class: 'slot-actions' }, [
          h('text', { class: 'slot-cancel', onClick: slotProps.cancel }, 'CANCEL'),
          h('text', { class: 'slot-close', onClick: slotProps.close }, 'CLOSE')
        ])
    }
    const { wrapper, api } = mountDialog({ slots })
    const cancelled = outcome(api.confirm({ title: '取消插槽' }))
    await flush()
    await wrapper.get('.slot-cancel').trigger('click')
    expect(await cancelled).toEqual({ status: 'rejected', value: { action: 'cancel' } })

    const closed = outcome(api.confirm({ title: '关闭插槽' }))
    await flush()
    await wrapper.get('.slot-close').trigger('click')
    expect(await closed).toEqual({ status: 'rejected', value: { action: 'close' } })
  })

  it.runIf((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin')('按钮 OpenType 回调只转发一次，且不从按钮属性双发', async () => {
    const phone = vi.fn()
    const error = vi.fn()
    const { wrapper, api } = mountDialog()
    api
      .confirm({
        title: '开放能力',
        confirmButtonProps: { text: '授权', openType: 'getPhoneNumber', onGetphonenumber: phone, onError: error } as any
      })
      .catch(noop)
    await flush()
    const native = wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__native')
    await native.trigger('getphonenumber', { detail: { errMsg: 'getPhoneNumber:ok' } })
    expect(phone).toHaveBeenCalledTimes(1)
    expect(phone.mock.calls[0][0].detail.errMsg).toBe('getPhoneNumber:ok')
    await native.trigger('error', { detail: { errMsg: '失败' } })
    expect(error).toHaveBeenCalledTimes(1)
  })

  it.runIf((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin')('全部开放能力事件仅通知所属按钮一次，不触发确认或取消', async () => {
    const events = [
      ['getuserinfo', 'onGetuserinfo'],
      ['contact', 'onContact'],
      ['getrealtimephonenumber', 'onGetrealtimephonenumber'],
      ['launchapp', 'onLaunchapp'],
      ['opensetting', 'onOpensetting'],
      ['chooseavatar', 'onChooseavatar'],
      ['agreeprivacyauthorization', 'onAgreeprivacyauthorization']
    ] as const
    const callbacks = Object.fromEntries(events.map(([, callback]) => [callback, vi.fn()]))
    const cancelCallback = vi.fn()
    const { wrapper, api } = mountDialog()
    let settled = false
    const pending = outcome(
      api.confirm({
        title: '事件隔离',
        confirmButtonProps: { text: '授权', ...callbacks },
        cancelButtonProps: { text: '取消', onGetuserinfo: cancelCallback }
      })
    )
    void pending.then(() => {
      settled = true
    })
    await flush()
    const button = wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__native')
    for (const [event, callback] of events) {
      const detail = { errMsg: `${event}:ok` }
      await button.trigger(event, { detail })
      expect(callbacks[callback]).toHaveBeenCalledOnce()
      expect(callbacks[callback].mock.calls[0][0].detail).toEqual(detail)
    }
    expect(cancelCallback).not.toHaveBeenCalled()
    expect(settled).toBe(false)
    api.close()
    await pending
  })

  it.runIf((process.env.WOT_X_TEST_PLATFORM || 'mp-weixin') === 'mp-weixin')('actions 多个开放能力只触发各自回调', async () => {
    const first = vi.fn()
    const second = vi.fn()
    const { wrapper, api } = mountDialog()
    api
      .show({
        title: '多动作',
        actions: [
          { text: '手机号', block: true, openType: 'getPhoneNumber', onGetphonenumber: first },
          { text: '用户信息', block: true, openType: 'getUserInfo', onGetuserinfo: second }
        ]
      })
      .catch(noop)
    await flush()
    const buttons = wrapper.findAll('.wd-dialog__actions-btn')
    await buttons[0].get('.wd-button__native').trigger('getphonenumber', { detail: { errMsg: 'ok' } })
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).not.toHaveBeenCalled()
  })

  it('rootPortal/zIndex/lazyRender 进入 Popup 声明链', async () => {
    const { wrapper, api } = mountDialog({ props: { rootPortal: true } })
    api.alert({ title: '声明链', zIndex: 9999, lazyRender: false }).catch(noop)
    await flush()
    const popup = wrapper.findComponent(WdPopup)
    expect(popup.props('rootPortal')).toBe(true)
    expect(popup.props('zIndex')).toBe(9999)
    expect(popup.props('lazyRender')).toBe(false)
    expect(popup.props('transition')).toBe('zoom-in')
    expect(popup.props('duration')).toBe(200)
  })

  it('ConfigProvider 局部主题覆盖背景、圆角和标题颜色', async () => {
    const { wrapper, api } = mountDialog({
      wrapProvider: true,
      themeVars: { textMain: '#123456', filledOppo: '#F0F0F0', radiusLarge: '12px' }
    })
    api.alert({ title: '主题' }).catch(noop)
    await flush()
    const container = wrapper.get('.wd-dialog__container').element as HTMLElement
    expectThemeBackground(container.style.backgroundColor, 'dialog-bg', 'rgb(240, 240, 240)')
    expect(container.style.borderTopLeftRadius).toBe('12px')
    const title = wrapper.get('.wd-dialog__title-text').element as HTMLElement
    expect(title.style.color).toBe('rgb(18, 52, 86)')
  })

  it('禁用/加载按钮不派发点击，弹窗保持', async () => {
    const { wrapper, api } = mountDialog()
    let settled = false
    const pending = outcome(api.confirm({ title: '禁用', confirmButtonProps: { text: '确定', disabled: true } }))
    pending.then(() => (settled = true))
    await flush()
    const native = wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__native')
    expect((native.element as HTMLButtonElement).disabled).toBe(true)
    await native.trigger('click')
    await flush()
    expect(settled).toBe(false)
    api.close()
    await flush()
    expect(settled).toBe(true)
  })
})
