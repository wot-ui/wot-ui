import DemoGroup from '../components/demo-group/demo-group.vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { enableAutoUnmount, mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, ref } from 'vue'
import WdButton from '../uni_modules/wot-ui-x/components/wd-button/wd-button.vue'
import WdRate from '../uni_modules/wot-ui-x/components/wd-rate/wd-rate.vue'
import WdDialog from '../uni_modules/wot-ui-x/components/wd-dialog/wd-dialog.vue'
import { DIALOG_DEMO_GROUPS, DIALOG_LEGACY_ENTRY_COUNT, DIALOG_X_ONLY_ENTRY_COUNT, createDialogDemo } from '../pages/dialog/demo-state'
import type { Toast } from '../uni_modules/wot-ui-x/components/wd-toast/types'
type DialogFeedbackKind = 'text' | 'success' | 'info' | 'error' | 'loading'
import type { Dialog, DialogOptions, DialogResult } from '../uni_modules/wot-ui-x/components/wd-dialog'
import DialogPage from '../pages/dialog/index.uvue'

enableAutoUnmount(afterEach)

const pageHooks = vi.hoisted(() => ({ show: [] as (() => void)[], hide: [] as (() => void)[], unload: [] as (() => void)[] }))
vi.mock('@dcloudio/uni-app', () => ({
  onShow: (callback: () => void) => pageHooks.show.push(callback),
  onHide: (callback: () => void) => pageHooks.hide.push(callback),
  onUnload: (callback: () => void) => pageHooks.unload.push(callback)
}))

const scrollViewStub = defineComponent({
  name: 'scroll-view',
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'scroll-view-stub' }, slots.default?.())
})
const pageGlobal = { components: { 'scroll-view': scrollViewStub } }

interface PendingCall {
  method: string
  options: DialogOptions | string
  resolve: (result: DialogResult) => void
  reject: (result: DialogResult) => void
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

function createFakeServices() {
  const pending: PendingCall[] = []
  function createMethod(method: string) {
    return (options: DialogOptions | string = {}) => {
      const call = deferred<DialogResult>()
      pending.push({ method, options, resolve: call.resolve, reject: call.reject })
      return call.promise
    }
  }
  const dialog: Dialog = {
    show: createMethod('show'),
    alert: createMethod('alert'),
    confirm: createMethod('confirm'),
    prompt: createMethod('prompt'),
    close: vi.fn()
  }
  const visible = ref(false)
  const message = ref('')
  const kind = ref<DialogFeedbackKind>('text')
  const feedbackCalls: { kind: DialogFeedbackKind; message: string }[] = []
  const record = (nextKind: DialogFeedbackKind, value: string) => {
    feedbackCalls.push({ kind: nextKind, message: value })
    message.value = value
    kind.value = nextKind
    visible.value = true
  }
  const feedback: Pick<Toast, 'show' | 'success' | 'info' | 'error' | 'loading' | 'close'> = {
    show: (value: string) => record('text', value),
    success: (value: string) => record('success', value),
    info: (value: string) => record('info', value),
    error: (value: string) => record('error', value),
    loading: (value: string) => record('loading', value),
    close: vi.fn(() => {
      visible.value = false
    })
  }
  let rate = 1
  const demo = createDialogDemo({
    dialog,
    dialog1: dialog,
    dialog2: dialog,
    feedback,
    getRate: () => rate
  })
  return {
    dialog,
    feedback,
    feedbackCalls,
    pending,
    demo,
    setRate: (value: number) => {
      rate = value
    }
  }
}

async function flush(times = 8) {
  for (let index = 0; index < times; index++) await nextTick()
}

const expectedGroupTitles = ['组件类型', '组件状态', '组件变体', '组件样式', '特殊样式']
const expectedItemTitles = [
  '基础用法',
  '弹窗类型',
  '输入配置（Prompt）',
  '交互功能',
  '按钮状态',
  '弹窗风格',
  '操作按钮配置',
  '图标与头图',
  '插槽能力',
  '业务场景示例',
  '开放能力（OpenType）'
]
const expectedLabels = [
  'Alert 弹窗',
  'Confirm 弹窗',
  'Prompt 输入框',
  '标题 + 内容',
  'Alert 类型',
  'Confirm 类型',
  'Prompt 类型',
  '带占位符',
  '带默认值',
  '多行文本输入',
  '限制输入长度',
  '正则校验',
  '函数校验',
  '数字输入',
  '密码输入',
  '显示关闭按钮',
  '点击遮罩关闭',
  '确认前钩子',
  '异步确认前钩子',
  '自定义层级',
  '按钮加载状态',
  '禁用按钮',
  'Button 风格（默认）',
  'Text 风格（iOS 风格）',
  'Text 风格 + 垂直布局',
  '自定义按钮文本',
  '自定义按钮样式',
  '垂直排列按钮',
  '单个按钮',
  '多个按钮（Actions）',
  '成功图标',
  '危险图标',
  '警告图标',
  '信息图标',
  '自定义图标',
  '顶部图片（完整）',
  '顶部图片 + 标题',
  '顶部图片 + 内容',
  '顶部图片（纯图片）',
  '长文本滚动',
  '默认插槽：自定义内容',
  'Header 插槽：顶部图片',
  'Title 插槽：自定义标题',
  'Actions 插槽：多支付方式',
  '删除确认',
  '支付确认',
  '表单提交',
  '用户反馈选择',
  '版本更新',
  '拨打电话',
  '地址录入',
  '领取优惠券',
  '获取手机号',
  '获取用户信息',
  '联系客服',
  '打开设置页',
  '多按钮不同开放能力',
  'App 隐私协议同意'
]

function allEntries() {
  return DIALOG_DEMO_GROUPS.flatMap((group) => group.items.flatMap((item) => item.entries))
}

describe('Dialog Demo 与旧 uni-app/src/subPages/dialog/Index.vue 对齐（源代码对照）', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('分组、条目、按钮文案与顺序完整保留，仅新增 App 隐私入口', () => {
    expect(DIALOG_DEMO_GROUPS.map((group) => group.title)).toEqual(expectedGroupTitles)
    expect(DIALOG_DEMO_GROUPS.flatMap((group) => group.items.map((item) => item.title))).toEqual(expectedItemTitles)
    const entries = allEntries()
    expect(entries.map((entry) => entry.label)).toEqual(expectedLabels)
    expect(entries.length).toBe(DIALOG_LEGACY_ENTRY_COUNT + DIALOG_X_ONLY_ENTRY_COUNT)
    expect(entries.filter((entry) => entry.xOnly).map((entry) => entry.label)).toEqual(['App 隐私协议同意'])
  })

  it('每个 Demo 条目都有处理器，且 58 个动作可调用不抛错', () => {
    vi.useFakeTimers()
    const services = createFakeServices()
    const entries = allEntries()
    const actionKeys = Object.keys(services.demo.actions)
    expect(actionKeys.sort()).toEqual(entries.map((entry) => entry.action).sort())
    for (const entry of entries) {
      expect(() => services.demo.run(entry.action)).not.toThrow()
    }
    services.demo.dispose()
  })

  it('basicConfirm 正常确认/取消都走页面反馈且 Promise 有 catch', async () => {
    const services = createFakeServices()
    services.demo.run('basicConfirm')
    expect(services.pending[0].method).toBe('confirm')
    expect((services.pending[0].options as DialogOptions).title).toBe('提示')
    services.pending[0].resolve({ action: 'confirm' })
    await flush()
    expect(services.feedbackCalls.at(-1)).toEqual({ kind: 'success', message: '点击了确定' })

    services.demo.run('basicConfirm')
    services.pending[1].reject({ action: 'cancel' })
    await flush()
    expect(services.feedbackCalls.at(-1)).toEqual({ kind: 'info', message: '点击了取消' })
  })

  it('basicPrompt 保留 placeholder 与输入结果文案', async () => {
    const services = createFakeServices()
    services.demo.run('basicPrompt')
    const options = services.pending[0].options as DialogOptions
    expect(services.pending[0].method).toBe('prompt')
    expect(options.title).toBe('请输入内容')
    expect(options.inputProps?.placeholder).toBe('请输入')
    services.pending[0].resolve({ action: 'confirm', value: '张三' })
    await flush()
    expect(services.feedbackCalls.at(-1)).toEqual({ kind: 'success', message: '输入内容：张三' })
  })

  it('withCloseButton 保留 modal/cancel/close 关闭方式文案', async () => {
    const services = createFakeServices()
    services.demo.run('withCloseButton')
    services.pending[0].reject({ action: 'modal' })
    await flush()
    expect(services.feedbackCalls.at(-1)).toEqual({ kind: 'info', message: '关闭方式：modal' })
  })

  it('singleButton/slotTitle/slotActions 保留旧 options 而非改造成别的业务', async () => {
    const services = createFakeServices()
    services.demo.run('singleButton')
    const single = services.pending[0].options as DialogOptions
    expect(services.pending[0].method).toBe('show')
    expect(single.confirmButtonProps).toBe('知道了')
    expect(single.cancelButtonProps).toBeNull()

    services.demo.run('slotTitle')
    const titleSlot = services.pending[1].options as DialogOptions
    expect(services.pending[1].method).toBe('show')
    expect(titleSlot.title).toBe('会员特权')
    expect(titleSlot.confirmButtonProps).toBe('立即开通')
    expect(titleSlot.cancelButtonProps).toBe('暂不开通')

    services.demo.run('slotActions')
    const actionsSlot = services.pending[2].options as DialogOptions
    expect(services.pending[2].method).toBe('show')
    expect(actionsSlot.actions?.map((action) => action.text)).toEqual(['💳 微信支付', '💰 支付宝', '💵 银行卡', '取消'])
  })

  it('loadingButton 3 秒后程序 close 并反馈处理完成', async () => {
    vi.useFakeTimers()
    const services = createFakeServices()
    services.demo.run('loadingButton')
    expect(services.pending[0].method).toBe('show')
    await vi.advanceTimersByTimeAsync(3000)
    expect(services.dialog.close).toHaveBeenCalledTimes(1)
    expect(services.feedbackCalls.at(-1)).toEqual({ kind: 'success', message: '处理完成' })
    services.demo.dispose()
  })

  it('App 隐私同意只转发真实回调，不伪造成功', () => {
    const services = createFakeServices()
    services.demo.run('appPrivacyAuthorization')
    const options = services.pending[0].options as DialogOptions
    expect(services.pending[0].method).toBe('confirm')
    const buttonProps = options.confirmButtonProps as any
    expect(buttonProps.openType).toBe('agreePrivacyAuthorization')
    expect(typeof buttonProps.onAgreeprivacyauthorization).toBe('function')
    expect(services.feedbackCalls.length).toBe(0)
    buttonProps.onAgreeprivacyauthorization({ errMsg: 'agreePrivacyAuthorization:ok' })
    expect(services.feedbackCalls.at(-1)).toEqual({ kind: 'success', message: '已同意隐私协议' })
    buttonProps.onAgreeprivacyauthorization({ errMsg: 'agreePrivacyAuthorization:fail' })
    expect(services.feedbackCalls.at(-1)).toEqual({ kind: 'info', message: '未同意隐私协议' })
  })

  it('页面完整渲染 58 个示例及同路由诊断入口、3 个 selector，并通过真实服务打开/取消', async () => {
    vi.stubGlobal('uni', {
      createSelectorQuery() {
        const query = {
          in: () => query,
          select: () => query,
          boundingClientRect: (callback: (rect: unknown) => void) => {
            callback({ width: 390, height: 800 })
            return query
          },
          exec: () => {}
        }
        return query
      }
    })
    const wrapper = mount(DialogPage, { global: pageGlobal })
    await flush()
    const buttons = wrapper.findAllComponents(WdButton)
    expect(buttons.length).toBe(59)
    const renderedGroups = wrapper.findAllComponents(DemoGroup)
    expect(renderedGroups.slice(0, -1).flatMap((group) => group.findAllComponents(WdButton)).length).toBe(57)
    expect(renderedGroups.at(-1)!.props('title')).toBe('uni-app x 扩展与验证')
    expect(renderedGroups.at(-1)!.text()).toContain('App 隐私协议同意')
    expect(wrapper.findAllComponents(WdDialog).length).toBe(3)
    expect(wrapper.text()).toContain('组件类型')
    expect(wrapper.text()).toContain('开放能力（OpenType）')
    expect(wrapper.text()).toContain('开放能力依赖真实平台')

    const confirmEntry = buttons.find((button) => button.text().includes('Confirm 弹窗'))
    expect(confirmEntry).toBeTruthy()
    await confirmEntry!.get('.wd-button__native').trigger('click')
    await flush()
    expect(wrapper.get('.wd-dialog__title-text').text()).toBe('提示')
    expect(wrapper.get('.wd-dialog__content-text').text()).toBe('确认执行此操作吗？')

    await wrapper.get('.wd-dialog__actions-btn--cancel .wd-button__native').trigger('click')
    await flush(12)
    expect(wrapper.get('.wd-toast__msg').text()).toBe('点击了取消')

    // 默认插槽使用独立 selector，rate 初值仍为 1。
    const slotEntry = buttons.find((button) => button.text().includes('默认插槽：自定义内容'))
    expect(slotEntry).toBeTruthy()
    await slotEntry!.get('.wd-button__native').trigger('click')
    await flush()
    expect(wrapper.findComponent(WdRate).props('modelValue')).toBe(1)
    const slotContainers = wrapper.findAll('.wd-dialog__container')
    const slotDialog = slotContainers[slotContainers.length - 1]
    await slotDialog.get('.wd-dialog__actions-btn--confirm .wd-button__native').trigger('click')
    await flush(12)
    const thanksDialog = wrapper.findAll('.wd-dialog__container').find((container) => container.text().includes('感谢评分'))
    expect(thanksDialog?.text()).toContain('您的评分为 1 分')
    await thanksDialog!.get('.wd-dialog__actions-btn--confirm .wd-button__native').trigger('click')
    await flush()

    for (const unload of pageHooks.unload) unload()
    wrapper.unmount()
    pageHooks.show.length = 0
    pageHooks.hide.length = 0
    pageHooks.unload.length = 0
  })
})
