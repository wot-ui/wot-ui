import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick } from 'vue'
import WdDialog from '../uni_modules/wot-ui-x/components/wd-dialog/wd-dialog.vue'
import WdPopup from '../uni_modules/wot-ui-x/components/wd-popup/wd-popup.vue'
import {
  defaultOptions,
  getDialogDefaultOptionKey,
  useDialog,
  useDialogChannel,
  type Dialog,
  type DialogOptions,
  type DialogResult
} from '../uni_modules/wot-ui-x/components/wd-dialog'

enableAutoUnmount(afterEach)

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const pageGlobal = { components: { 'scroll-view': scrollViewStub } }

type Outcome = { status: 'resolved' | 'rejected'; value: DialogResult | unknown }

/** 立即挂接成功/失败，避免程序 close 的新拒绝变成未处理 rejection。 */
function outcome(promise: Promise<DialogResult>): Promise<Outcome> {
  return promise.then(
    (value) => ({ status: 'resolved' as const, value }),
    (reason) => ({ status: 'rejected' as const, value: reason })
  )
}

async function flush(times = 6) {
  for (let index = 0; index < times; index++) await nextTick()
}

function mountHarness(selector = '') {
  let api!: Dialog
  const wrapper = mount(
    defineComponent({
      setup() {
        api = useDialog(selector)
        return () => h(WdDialog, { selector })
      }
    }),
    { global: pageGlobal }
  )
  return { wrapper, api }
}

function clickSelector(wrapper: { get: (selector: string) => { trigger: (event: string) => Promise<void> } }, selector: string) {
  return wrapper.get(`${selector} .wd-button__native`).trigger('click')
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

async function loadDialogCopy() {
  vi.resetModules()
  const copy = await import('../uni_modules/wot-ui-x/components/wd-dialog')
  expect(copy.useDialogChannel).not.toBe(useDialogChannel)
  return copy
}

describe('useDialog 函数式契约（仅逻辑，不证明 Vapor/原生渲染）', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('调用方和宿主使用独立模块副本时，按最近的 provider 和 selector 分发并随作用域销毁', async () => {
    const caller = await loadDialogCopy()
    const scopes: Dialog[][] = []
    const Page = defineComponent({
      setup() {
        scopes.push([caller.useDialog(), caller.useDialog('extra')])
        return () => h('div', [h(WdDialog), h(WdDialog, { selector: 'extra' })])
      }
    })
    const wrapper = mount(defineComponent({ render: () => [h(Page), h(Page)] }), { global: pageGlobal })
    const [first, second] = wrapper.findAllComponents(Page)
    const late = deferred<boolean>()
    const beforeConfirm = vi.fn(() => late.promise)
    const pending = outcome(scopes[0][0].confirm({ title: '第一页', beforeConfirm }))
    const extra = outcome(scopes[0][1].show('另一通道'))
    const adjacent = outcome(scopes[1][0].show('第二页'))
    await flush()
    expect(first.findAll('.wd-dialog__title-text').map((title) => title.text())).toEqual(['第一页', '另一通道'])
    expect(second.get('.wd-dialog__title-text').text()).toBe('第二页')
    await first.findAll('.wd-dialog__actions-btn--confirm .wd-button__native')[0].trigger('click')
    expect(beforeConfirm).toHaveBeenCalledOnce()
    await clickSelector(second, '.wd-dialog__actions-btn--confirm')
    expect(await adjacent).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
    wrapper.unmount()
    late.resolve(true)
    for (const result of [pending, extra, outcome(scopes[0][0].show('已卸载'))]) {
      expect(await result).toEqual({ status: 'rejected', value: { action: 'close' } })
    }
  })

  it.each(['默认优先', 'extra 优先'])('同一 setup 混用两个副本时保留两个 selector（%s）', async (order) => {
    const copy = await loadDialogCopy()
    let primary!: Dialog
    let extra!: Dialog
    let nested!: Dialog
    const Child = defineComponent({
      setup() {
        nested = copy.useDialog()
        return () => h(WdDialog, { selector: 'extra' })
      }
    })
    const wrapper = mount(
      defineComponent({
        setup() {
          if (order === '默认优先') {
            primary = useDialog()
            extra = copy.useDialog('extra')
          } else {
            extra = copy.useDialog('extra')
            primary = useDialog()
          }
          return () => [h(WdDialog), h(Child)]
        }
      }),
      { global: pageGlobal }
    )
    const late = deferred<boolean>()
    const beforeConfirm = vi.fn(() => late.promise)
    const original = outcome(primary.confirm({ title: '原有通道', beforeConfirm }))
    const other = outcome(extra.show('另一通道'))
    await flush()
    const titles = () => wrapper.findAll('.wd-dialog__title-text').map((title) => title.text())
    expect(titles()).toEqual(['原有通道', '另一通道'])
    await clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    expect(beforeConfirm).toHaveBeenCalledOnce()
    const replacement = outcome(nested.show('后代替换'))
    late.resolve(true)
    await flush()
    expect(titles()).toEqual(['后代替换', '另一通道'])
    expect(await original).toEqual({ status: 'rejected', value: { action: 'close' } })
    wrapper.unmount()
    for (const result of [replacement, other, outcome(primary.show('已卸载')), outcome(extra.show('已卸载'))]) {
      expect(await result).toEqual({ status: 'rejected', value: { action: 'close' } })
    }
  })

  it('保留旧字符串 key 生成器返回值，但内部不再使用全局 key', () => {
    expect(getDialogDefaultOptionKey('')).toBe('__MESSAGE_OPTION__')
    expect(getDialogDefaultOptionKey('abc')).toBe('__MESSAGE_OPTION__abc')
  })

  it('show 的字符串参数是 title 而不是 msg，且不自动补取消按钮', async () => {
    const { wrapper, api } = mountHarness()
    const result = outcome(api.show('标题文本'))
    await flush()
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('标题文本')
    expect(wrapper.find('.wd-dialog__content').exists()).toBe(false)
    expect(wrapper.findAll('.wd-dialog__actions-btn').length).toBe(1)
    expect(wrapper.find('.wd-dialog__actions-btn--cancel').exists()).toBe(false)
    api.close()
    expect(await result).toEqual({ status: 'rejected', value: { action: 'close' } })
  })

  it('show 不经过快捷归一化：confirmButtonText 不生效，alert/confirm/prompt 才有默认按钮', async () => {
    const { wrapper, api } = mountHarness()
    api.show({ title: 'show', confirmButtonText: '知道了' }).catch(() => {})
    await flush()
    expect(wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__text').text()).toBe('确定')
    api.close()

    // show 也不消费 showCancelButton，取消按钮仍隐藏。
    api.show({ title: 'show cancel', showCancelButton: true, cancelButtonText: '取消' }).catch(() => {})
    await flush()
    expect(wrapper.find('.wd-dialog__actions-btn--cancel').exists()).toBe(false)
    api.close()

    api.alert({ title: 'alert' }).catch(() => {})
    await flush()
    expect(wrapper.findAll('.wd-dialog__actions-btn').length).toBe(1)
    api.close()

    const confirmPromise = outcome(api.confirm({ title: 'confirm' }))
    await flush()
    expect(wrapper.findAll('.wd-dialog__actions-btn').length).toBe(2)
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    await flush()
    expect(await confirmPromise).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
  })

  it('按钮 string/object/null 与快捷文案优先级严格按旧分支', async () => {
    const { wrapper, api } = mountHarness()
    // 字符串配置不是对象，快捷文案无法覆盖它。
    api.show({ title: 'a', confirmButtonText: '快捷', confirmButtonProps: '配置' }).catch(() => {})
    await flush()
    expect(wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__text').text()).toBe('配置')
    api.close()

    // 对象配置可被快捷文案覆盖。
    api.confirm({ title: 'b', confirmButtonText: '快捷', confirmButtonProps: { text: '配置' } }).catch(() => {})
    await flush()
    expect(wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__text').text()).toBe('快捷')
    api.close()

    // null 被快捷文案重新启用，旧版分支如此。
    api.confirm({ title: 'c', confirmButtonText: '快捷', confirmButtonProps: null }).catch(() => {})
    await flush()
    expect(wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__text').text()).toBe('快捷')
    api.close()

    // show 不归一化，confirmButtonText 完全被忽略。
    api.show({ title: 'd', confirmButtonText: '快捷' }).catch(() => {})
    await flush()
    expect(wrapper.get('.wd-dialog__actions-btn--confirm .wd-button__text').text()).toBe('确定')
  })

  it('cancelButtonText 先落地字符串后，showCancelButton=false 不再隐藏取消按钮', async () => {
    const { wrapper, api } = mountHarness()
    const result = outcome(api.confirm({ title: '取消语义', cancelButtonText: '再想想', showCancelButton: false }))
    await flush()
    expect(wrapper.get('.wd-dialog__actions-btn--cancel .wd-button__text').text()).toBe('再想想')
    clickSelector(wrapper, '.wd-dialog__actions-btn--cancel')
    expect(await result).toEqual({ status: 'rejected', value: { action: 'cancel' } })

    api.confirm({ title: '隐藏取消', showCancelButton: false }).catch(() => {})
    await flush()
    expect(wrapper.find('.wd-dialog__actions-btn--cancel').exists()).toBe(false)
  })

  it('actions 非空时优先于默认按钮，并保留旧冲突告警', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const { wrapper, api } = mountHarness()
    api
      .confirm({
        title: 'actions',
        confirmButtonProps: '默认',
        actions: [
          { text: '动作一', block: true },
          { text: '动作二', block: true }
        ]
      })
      .catch(() => {})
    await flush()
    const buttons = wrapper.findAll('.wd-dialog__actions-btn')
    expect(buttons.length).toBe(2)
    expect(buttons[0].text()).toContain('动作一')
    expect(buttons[1].text()).toContain('动作二')
    expect(warn.mock.calls.filter(([message]) => String(message).includes('DialogBox')).length).toBe(1)
  })

  it('confirm 结算 {action:confirm,value}；cancel/modal/close 各自拒绝', async () => {
    const { wrapper, api } = mountHarness()
    const confirmed = outcome(api.prompt({ title: '输入' }))
    await flush()
    await wrapper.get('input').trigger('input', { detail: { value: 'abc' } })
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    expect(await confirmed).toEqual({ status: 'resolved', value: { action: 'confirm', value: 'abc' } })

    const cancelled = outcome(api.confirm({ title: '取消' }))
    await flush()
    clickSelector(wrapper, '.wd-dialog__actions-btn--cancel')
    expect(await cancelled).toEqual({ status: 'rejected', value: { action: 'cancel' } })

    const modal = outcome(api.confirm({ title: '遮罩', closeOnClickModal: true }))
    await flush()
    wrapper.findComponent(WdPopup).vm.$emit('click-modal')
    expect(await modal).toEqual({ status: 'rejected', value: { action: 'modal' } })

    const closed = outcome(api.confirm({ title: '关闭按钮', showClose: true }))
    await flush()
    await wrapper.get('.wd-dialog__close').trigger('click')
    expect(await closed).toEqual({ status: 'rejected', value: { action: 'close' } })
  })

  it('程序 close 只拒绝一次；重复 close 无副作用', async () => {
    const { api } = mountHarness()
    const first = outcome(api.show('程序关闭'))
    api.close()
    api.close()
    expect(await first).toEqual({ status: 'rejected', value: { action: 'close' } })
    expect(() => api.close()).not.toThrow()
  })

  it('被新 show 替换时旧 Promise 以 close 拒绝一次，新请求继续可结算', async () => {
    const { wrapper, api } = mountHarness()
    const oldResult = outcome(api.show('旧请求'))
    const newResult = outcome(api.show('新请求'))
    await flush()
    expect(await oldResult).toEqual({ status: 'rejected', value: { action: 'close' } })
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('新请求')
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    expect(await newResult).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
  })

  it('owner 卸载拒绝未完成请求；卸载后旧 handle 直接拒绝且不新建实例', async () => {
    const { wrapper, api } = mountHarness()
    const pending = outcome(api.show('卸载'))
    wrapper.unmount()
    expect(await pending).toEqual({ status: 'rejected', value: { action: 'close' } })
    const afterUnmount = outcome(api.show('之后'))
    expect(await afterUnmount).toEqual({ status: 'rejected', value: { action: 'close' } })
    expect(document.body.querySelector('.wd-dialog__container')).toBeNull()
  })

  it.each(['同一副本', '不同副本'])('同一 setup 重复 useDialog 共享通道且不覆盖第一个 provider（%s）', async (source) => {
    const useSecondDialog = source === '同一副本' ? useDialog : (await loadDialogCopy()).useDialog
    let first!: Dialog
    let second!: Dialog
    const wrapper = mount(
      defineComponent({
        setup() {
          first = useDialog('repeat')
          second = useSecondDialog('repeat')
          return () => h(WdDialog, { selector: 'repeat' })
        }
      }),
      { global: pageGlobal }
    )
    const pending = outcome(first.show('同 setup'))
    await flush()
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('同 setup')
    second.close()
    expect(await pending).toEqual({ status: 'rejected', value: { action: 'close' } })

    const again = outcome(second.show('第二个 handle 可用'))
    await flush()
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('第二个 handle 可用')
    first.close()
    expect(await again).toEqual({ status: 'rejected', value: { action: 'close' } })
  })

  it('后代 inject 共享祖先通道，不另建并行通道', async () => {
    let parentApi!: Dialog
    let childApi!: Dialog
    const Child = defineComponent({
      setup() {
        childApi = useDialog('nested')
        return () => null
      }
    })
    const wrapper = mount(
      defineComponent({
        setup() {
          parentApi = useDialog('nested')
          return () => [h(WdDialog, { selector: 'nested' }), h(Child)]
        }
      }),
      { global: pageGlobal }
    )
    const pending = outcome(childApi.show('后代请求'))
    await flush()
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('后代请求')
    parentApi.close()
    expect(await pending).toEqual({ status: 'rejected', value: { action: 'close' } })
  })

  it('不同页面相同 selector 隔离，关闭一方不影响另一方', async () => {
    const pageA = mountHarness('same')
    const pageB = mountHarness('same')
    const aPending = outcome(pageA.api.show('页面 A'))
    await flush()
    expect(pageA.wrapper.get('.wd-dialog__title-text').text()).toContain('页面 A')
    expect(pageB.wrapper.find('.wd-dialog__container').exists()).toBe(false)

    const bPending = outcome(pageB.api.show('页面 B'))
    await flush()
    expect(pageB.wrapper.get('.wd-dialog__title-text').text()).toContain('页面 B')
    pageB.api.close()
    expect(await bPending).toEqual({ status: 'rejected', value: { action: 'close' } })
    expect(pageA.wrapper.get('.wd-dialog__title-text').text()).toContain('页面 A')
    pageA.api.close()
    expect(await aPending).toEqual({ status: 'rejected', value: { action: 'close' } })
  })

  it('同 provider 不同 selector 隔离', async () => {
    let first!: Dialog
    let second!: Dialog
    const wrapper = mount(
      defineComponent({
        setup() {
          first = useDialog('one')
          second = useDialog('two')
          return () => [h(WdDialog, { selector: 'one' }), h(WdDialog, { selector: 'two' })]
        }
      }),
      { global: pageGlobal }
    )
    const firstPending = outcome(first.show('通道一'))
    await flush()
    expect(wrapper.findAll('.wd-dialog__container').length).toBe(1)
    const secondPending = outcome(second.show('通道二'))
    await flush()
    expect(wrapper.findAll('.wd-dialog__container').length).toBe(2)
    first.close()
    expect(await firstPending).toEqual({ status: 'rejected', value: { action: 'close' } })
    expect(wrapper.text()).toContain('通道二')
    second.close()
    expect(await secondPending).toEqual({ status: 'rejected', value: { action: 'close' } })
  })

  it('actions 不 await click：立即 confirm，异步失败只记录不吞掉', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const click = deferred<void>()
    const clickSpy = vi.fn(() => click.promise)
    const { wrapper, api } = mountHarness()
    const pending = outcome(api.show({ title: '动作', actions: [{ text: '立即', block: true, click: clickSpy }] }))
    await flush()
    clickSelector(wrapper, '.wd-dialog__actions-btn')
    expect(clickSpy).toHaveBeenCalledTimes(1)
    expect(await pending).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
    click.reject(new Error('异步动作失败'))
    await flush()
    expect(error).toHaveBeenCalledTimes(1)
  })

  it('actions disabled/loading 不响应点击也不结算', async () => {
    const { wrapper, api } = mountHarness()
    let settled = false
    const pending = api.show({ title: '禁用动作', actions: [{ text: '禁用', block: true, disabled: true }] })
    pending.then(
      () => (settled = true),
      () => (settled = true)
    )
    await flush()
    await wrapper.get('.wd-dialog__actions-btn .wd-button__native').trigger('click')
    await flush()
    expect(settled).toBe(false)
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('禁用动作')
    api.close()
    await flush()
    expect(settled).toBe(true)
  })

  it('异步 beforeConfirm 双击只触发一次；false 后允许重试', async () => {
    const firstHook = deferred<boolean>()
    const secondHook = deferred<boolean>()
    let calls = 0
    const { wrapper, api } = mountHarness()
    const pending = outcome(
      api.confirm({
        title: '异步确认',
        beforeConfirm: () => {
          calls++
          return calls === 1 ? firstHook.promise : secondHook.promise
        }
      })
    )
    await flush()
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    await flush()
    expect(calls).toBe(1)
    firstHook.resolve(false)
    await flush()
    expect(wrapper.find('.wd-dialog__container').exists()).toBe(true)
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    await flush()
    expect(calls).toBe(2)
    secondHook.resolve(true)
    expect(await pending).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
  })

  it('迟到 beforeConfirm 不得关闭或污染新请求', async () => {
    const late = deferred<boolean>()
    const { wrapper, api } = mountHarness()
    const oldPending = outcome(api.confirm({ title: '旧确认', beforeConfirm: () => late.promise }))
    await flush()
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    const newPending = outcome(api.show('新请求'))
    await flush()
    expect(await oldPending).toEqual({ status: 'rejected', value: { action: 'close' } })
    late.resolve(true)
    await flush()
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('新请求')
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    expect(await newPending).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
  })

  it('异步 beforeConfirm 期间取消或程序 close，迟到结果不污染后续请求', async () => {
    const { wrapper, api } = mountHarness()
    let cancelHook!: (value: boolean) => void
    const cancelled = outcome(
      api.confirm({
        title: '取消中',
        beforeConfirm: () => new Promise<boolean>((resolve) => (cancelHook = resolve))
      })
    )
    await flush()
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    clickSelector(wrapper, '.wd-dialog__actions-btn--cancel')
    expect(await cancelled).toEqual({ status: 'rejected', value: { action: 'cancel' } })
    cancelHook(true)
    await flush()

    const nextPending = outcome(api.show('取消后的新请求'))
    await flush()
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('取消后的新请求')
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    expect(await nextPending).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })

    let closeHook!: (value: boolean) => void
    const closed = outcome(
      api.confirm({
        title: '关闭中',
        beforeConfirm: () => new Promise<boolean>((resolve) => (closeHook = resolve))
      })
    )
    await flush()
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    api.close()
    expect(await closed).toEqual({ status: 'rejected', value: { action: 'close' } })
    closeHook(true)
    await flush()
    const afterClose = outcome(api.show('关闭后的新请求'))
    await flush()
    expect(wrapper.get('.wd-dialog__title-text').text()).toContain('关闭后的新请求')
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    expect(await afterClose).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
  })

  it('beforeConfirm false/reject 阻断并允许再试，异常有可观察记录', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const { wrapper, api } = mountHarness()
    let mode: 'false' | 'reject' | 'true' = 'false'
    const pending = outcome(
      api.confirm({
        title: '阻断',
        beforeConfirm: () => {
          if (mode === 'false') return false
          if (mode === 'reject') return Promise.reject(new Error('校验服务失败'))
          return true
        }
      })
    )
    await flush()
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    await flush()
    expect(wrapper.find('.wd-dialog__container').exists()).toBe(true)
    mode = 'reject'
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    await flush()
    expect(error).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.wd-dialog__container').exists()).toBe(true)
    mode = 'true'
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    expect(await pending).toEqual({ status: 'resolved', value: { action: 'confirm', value: '' } })
  })

  it('不修改调用方 options，保留 false/0/空串/null，并进入 Popup 声明链', async () => {
    const { wrapper, api } = mountHarness()
    const options: DialogOptions = {
      title: '',
      msg: '',
      zIndex: 0,
      lazyRender: false,
      closeOnClickModal: false,
      inputValue: 0,
      inputProps: { modelValue: 0 },
      confirmButtonProps: { text: '确定', disabled: false },
      cancelButtonProps: null
    }
    const snapshot = JSON.parse(JSON.stringify(options))
    const pending = outcome(api.prompt(options))
    await flush()
    expect(options).toEqual(snapshot)
    // 共享默认配置也不被快捷归一化污染。
    expect(defaultOptions.confirmButtonProps).toEqual({})
    expect(defaultOptions.cancelButtonProps).toBeUndefined()
    const popup = wrapper.findComponent(WdPopup)
    expect(popup.props('zIndex')).toBe(0)
    expect(popup.props('lazyRender')).toBe(false)
    expect(wrapper.find('.wd-dialog__actions-btn--cancel').exists()).toBe(false)
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('0')
    clickSelector(wrapper, '.wd-dialog__actions-btn--confirm')
    expect(await pending).toEqual({ status: 'resolved', value: { action: 'confirm', value: 0 } })
  })
})
