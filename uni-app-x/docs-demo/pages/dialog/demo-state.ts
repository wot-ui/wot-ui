import type { ButtonType } from '../../uni_modules/wot-ui-x/components/wd-button/types'
import type { Dialog, DialogAction } from '../../uni_modules/wot-ui-x/components/wd-dialog/types'
import type { Toast } from '../../uni_modules/wot-ui-x/components/wd-toast/types'
import blackMao from '../../static/deepseek-round-4/01/black-mao.png'

/** 旧 src/subPages/dialog/Index.vue 的按钮文案、类型与顺序。 */
export interface DialogDemoEntry {
  /** 动作键，对应 createDialogDemo().actions 中的处理器。 */
  action: string
  /** 按钮文案。 */
  label: string
  /** wd-button type。 */
  type: ButtonType
  /** 是否 plain 按钮。 */
  plain?: boolean
  /** 本轮为 uni-app x 补充的入口，旧页没有。 */
  xOnly?: boolean
}

export interface DialogDemoItem {
  title: string
  /** 平台能力说明，放在通用示例之后。 */
  note?: string
  entries: DialogDemoEntry[]
}

export interface DialogDemoGroup {
  title: string
  items: DialogDemoItem[]
}

const blackMaoPath = blackMao

export const DIALOG_DEMO_GROUPS: DialogDemoGroup[] = [
  {
    title: '组件类型',
    items: [
      {
        title: '基础用法',
        entries: [
          { action: 'basicAlert', label: 'Alert 弹窗', type: 'primary', plain: true },
          { action: 'basicConfirm', label: 'Confirm 弹窗', type: 'primary', plain: true },
          { action: 'basicPrompt', label: 'Prompt 输入框', type: 'primary', plain: true },
          { action: 'withTitleAndContent', label: '标题 + 内容', type: 'primary', plain: true }
        ]
      },
      {
        title: '弹窗类型',
        entries: [
          { action: 'alertType', label: 'Alert 类型', type: 'success', plain: true },
          { action: 'confirmType', label: 'Confirm 类型', type: 'primary', plain: true },
          { action: 'promptType', label: 'Prompt 类型', type: 'warning', plain: true }
        ]
      }
    ]
  },
  {
    title: '组件状态',
    items: [
      {
        title: '输入配置（Prompt）',
        entries: [
          { action: 'promptWithPlaceholder', label: '带占位符', type: 'primary', plain: true },
          { action: 'promptWithDefaultValue', label: '带默认值', type: 'primary', plain: true },
          { action: 'promptTextarea', label: '多行文本输入', type: 'primary', plain: true },
          { action: 'promptWithMaxlength', label: '限制输入长度', type: 'primary', plain: true },
          { action: 'promptRegexValidation', label: '正则校验', type: 'primary', plain: true },
          { action: 'promptFunctionValidation', label: '函数校验', type: 'primary', plain: true },
          { action: 'promptNumberInput', label: '数字输入', type: 'primary', plain: true },
          { action: 'promptPasswordInput', label: '密码输入', type: 'primary', plain: true }
        ]
      },
      {
        title: '交互功能',
        entries: [
          { action: 'withCloseButton', label: '显示关闭按钮', type: 'primary', plain: true },
          { action: 'closeOnClickModal', label: '点击遮罩关闭', type: 'primary', plain: true },
          { action: 'beforeConfirmHook', label: '确认前钩子', type: 'primary', plain: true },
          { action: 'asyncBeforeConfirm', label: '异步确认前钩子', type: 'primary', plain: true },
          { action: 'customZIndex', label: '自定义层级', type: 'primary', plain: true }
        ]
      },
      {
        title: '按钮状态',
        entries: [
          { action: 'loadingButton', label: '按钮加载状态', type: 'primary', plain: true },
          { action: 'disabledButton', label: '禁用按钮', type: 'primary', plain: true }
        ]
      }
    ]
  },
  {
    title: '组件变体',
    items: [
      {
        title: '弹窗风格',
        entries: [
          { action: 'buttonTheme', label: 'Button 风格（默认）', type: 'primary', plain: true },
          { action: 'textTheme', label: 'Text 风格（iOS 风格）', type: 'primary', plain: true },
          { action: 'textThemeVertical', label: 'Text 风格 + 垂直布局', type: 'primary', plain: true }
        ]
      },
      {
        title: '操作按钮配置',
        entries: [
          { action: 'customButtonText', label: '自定义按钮文本', type: 'primary', plain: true },
          { action: 'customButtonStyle', label: '自定义按钮样式', type: 'primary', plain: true },
          { action: 'verticalLayout', label: '垂直排列按钮', type: 'primary', plain: true },
          { action: 'singleButton', label: '单个按钮', type: 'primary', plain: true },
          { action: 'multipleActions', label: '多个按钮（Actions）', type: 'primary', plain: true }
        ]
      }
    ]
  },
  {
    title: '组件样式',
    items: [
      {
        title: '图标与头图',
        entries: [
          { action: 'withSuccessIcon', label: '成功图标', type: 'success', plain: true },
          { action: 'withDangerIcon', label: '危险图标', type: 'danger', plain: true },
          { action: 'withWarningIcon', label: '警告图标', type: 'warning', plain: true },
          { action: 'withInfoIcon', label: '信息图标', type: 'info', plain: true },
          { action: 'withCustomIcon', label: '自定义图标', type: 'primary', plain: true },
          { action: 'headerImageFull', label: '顶部图片（完整）', type: 'primary', plain: true },
          { action: 'headerImageWithTitle', label: '顶部图片 + 标题', type: 'primary', plain: true },
          { action: 'headerImageWithMessage', label: '顶部图片 + 内容', type: 'primary', plain: true },
          { action: 'headerImageOnly', label: '顶部图片（纯图片）', type: 'primary', plain: true },
          { action: 'longTextScroll', label: '长文本滚动', type: 'primary', plain: true }
        ]
      }
    ]
  },
  {
    title: '特殊样式',
    items: [
      {
        title: '插槽能力',
        entries: [
          { action: 'customSlot', label: '默认插槽：自定义内容', type: 'primary', plain: true },
          { action: 'slotHeader', label: 'Header 插槽：顶部图片', type: 'primary', plain: true },
          { action: 'slotTitle', label: 'Title 插槽：自定义标题', type: 'primary', plain: true },
          { action: 'slotActions', label: 'Actions 插槽：多支付方式', type: 'primary', plain: true }
        ]
      },
      {
        title: '业务场景示例',
        entries: [
          { action: 'deleteConfirm', label: '删除确认', type: 'danger', plain: true },
          { action: 'paymentConfirm', label: '支付确认', type: 'success', plain: true },
          { action: 'formSubmit', label: '表单提交', type: 'warning', plain: true },
          { action: 'userFeedback', label: '用户反馈选择', type: 'info', plain: true },
          { action: 'versionUpdate', label: '版本更新', type: 'primary', plain: true },
          { action: 'phoneCall', label: '拨打电话', type: 'warning', plain: true },
          { action: 'addressInput', label: '地址录入', type: 'primary', plain: true },
          { action: 'couponReceive', label: '领取优惠券', type: 'success', plain: true }
        ]
      },
      {
        title: '开放能力（OpenType）',
        note: '开放能力依赖真实平台：微信小程序支持手机号、用户信息、客服与设置页；App 目前只接入隐私协议同意；Web 不支持。授权结果需真机验证，示例不会伪造成功回调。',
        entries: [
          { action: 'getPhoneNumber', label: '获取手机号', type: 'primary', plain: true },
          { action: 'getUserInfo', label: '获取用户信息', type: 'success', plain: true },
          { action: 'contactService', label: '联系客服', type: 'info', plain: true },
          { action: 'openSettings', label: '打开设置页', type: 'warning', plain: true },
          { action: 'multipleOpenTypes', label: '多按钮不同开放能力', type: 'primary', plain: true },
          { action: 'appPrivacyAuthorization', label: 'App 隐私协议同意', type: 'primary', plain: true, xOnly: true }
        ]
      }
    ]
  }
]

/** 旧页 5 个分组、11 个条目、57 个按钮；第 58 项是 x 新增的 App 隐私同意入口。 */
export const DIALOG_LEGACY_ENTRY_COUNT = 57
export const DIALOG_X_ONLY_ENTRY_COUNT = 1

export interface DialogDemoServices {
  dialog: Dialog
  dialog1: Dialog
  dialog2: Dialog
  feedback: Pick<Toast, 'show' | 'success' | 'info' | 'error' | 'loading' | 'close'>
  getRate: () => number
}

export interface DialogDemo {
  groups: DialogDemoGroup[]
  actions: Record<string, () => void>
  run: (action: string) => void
  dispose: () => void
}

const noop = () => {}

/**
 * 旧 Demo 的 57 个交互 + 1 个 App 隐私入口。
 * 所有 Promise 都在调用侧处理正常取消，避免程序 close/替换产生未处理 rejection。
 */
export function createDialogDemo(services: DialogDemoServices): DialogDemo {
  const { dialog, dialog1, dialog2, feedback, getRate } = services
  const timers = new Set<ReturnType<typeof setTimeout>>()

  function schedule(callback: () => void, delay: number) {
    const timer = setTimeout(() => {
      timers.delete(timer)
      callback()
    }, delay)
    timers.add(timer)
  }

  const actions: Record<string, () => void> = {
    // ==================== 1. 基础用法 ====================
    basicAlert() {
      dialog.alert({ title: '提示', msg: '这是一条消息提示' }).catch(noop)
    },
    basicConfirm() {
      dialog
        .confirm({ title: '提示', msg: '确认执行此操作吗？' })
        .then(() => feedback.success('点击了确定'))
        .catch(() => feedback.info('点击了取消'))
    },
    basicPrompt() {
      dialog
        .prompt({ title: '请输入内容', inputProps: { placeholder: '请输入' } })
        .then((resp) => feedback.success(`输入内容：${resp.value}`))
        .catch(() => feedback.info('取消输入'))
    },
    withTitleAndContent() {
      dialog.alert({ title: '操作提示', msg: '您的请求已经提交，我们会尽快处理。' }).catch(noop)
    },

    // ==================== 2. 弹窗类型 ====================
    alertType() {
      dialog.alert({ title: 'Alert 类型', msg: '只有一个确认按钮，用于通知用户重要信息' }).catch(noop)
    },
    confirmType() {
      dialog
        .confirm({ title: 'Confirm 类型', msg: '有确认和取消两个按钮，用于需要用户确认的操作' })
        .then(() => feedback.success('点击了确认'))
        .catch(() => feedback.info('点击了取消'))
    },
    promptType() {
      dialog
        .prompt({
          title: 'Prompt 类型',
          msg: '包含输入框，用于收集用户输入的内容',
          inputProps: { placeholder: '请输入内容' }
        })
        .then((res) => feedback.success(`输入内容：${res.value}`))
        .catch(() => feedback.info('取消输入'))
    },

    // ==================== 3. 弹窗风格 ====================
    buttonTheme() {
      dialog.confirm({ title: 'Button 风格', msg: '这是 Button 风格的弹窗，按钮有背景色和圆角', theme: 'button' }).catch(noop)
    },
    textTheme() {
      dialog.confirm({ title: 'Text 风格', msg: '这是 Text 风格的弹窗，类似 iOS 原生弹窗样式', theme: 'text' }).catch(noop)
    },
    textThemeVertical() {
      dialog
        .confirm({
          title: 'Text 风格 + 垂直布局',
          msg: 'Text 风格搭配垂直布局，适合操作文案较长的场景',
          theme: 'text',
          actionLayout: 'vertical'
        })
        .catch(noop)
    },

    // ==================== 4. 视觉增强 ====================
    withSuccessIcon() {
      dialog.alert({ title: '操作成功', msg: '您的操作已成功完成', icon: 'success' }).catch(noop)
    },
    withDangerIcon() {
      dialog.confirm({ title: '危险操作', msg: '此操作不可撤销，请谨慎操作！', icon: 'danger' }).catch(noop)
    },
    withWarningIcon() {
      dialog.confirm({ title: '警告提示', msg: '该操作存在风险，是否继续？', icon: 'warning' }).catch(noop)
    },
    withInfoIcon() {
      dialog.alert({ title: '温馨提示', msg: '系统将在今晚22:00进行维护', icon: 'info' }).catch(noop)
    },
    withCustomIcon() {
      dialog.alert({ title: '收藏成功', msg: '已添加到我的收藏', icon: 'star-fill', iconColor: 'var(--wot-warning-main, #ff9500)' }).catch(noop)
    },
    headerImageFull() {
      dialog
        .confirm({ title: '活动通知', msg: '双十一活动火热进行中，快来参与吧！', headerImage: blackMaoPath })
        .then(() => feedback.success('立即参与'))
        .catch(noop)
    },
    headerImageWithTitle() {
      dialog
        .confirm({ title: '限时优惠活动', headerImage: blackMaoPath })
        .then(() => feedback.success('立即查看'))
        .catch(() => feedback.info('取消'))
    },
    headerImageWithMessage() {
      dialog.alert({ msg: '恭喜您获得专属优惠券，快来领取吧！', headerImage: blackMaoPath, confirmButtonText: '立即领取' }).catch(noop)
    },
    headerImageOnly() {
      dialog.alert({ headerImage: blackMaoPath, confirmButtonText: '我知道了' }).catch(noop)
    },
    longTextScroll() {
      dialog
        .alert({
          title: '用户协议',
          msg: '本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。本协议是用户与本平台之间的法律协议。'
        })
        .catch(noop)
    },

    // ==================== 5. 按钮配置 ====================
    customButtonText() {
      dialog
        .confirm({
          title: '确认删除',
          msg: '删除后将无法恢复，是否继续？',
          confirmButtonText: '确认删除',
          cancelButtonText: '再考虑一下'
        })
        .then(() => feedback.success('点击了确认'))
        .catch(() => feedback.info('点击了取消'))
    },
    customButtonStyle() {
      dialog
        .confirm({
          title: '自定义按钮样式',
          msg: '可以自定义按钮的样式和类型',
          cancelButtonProps: { text: '取消', round: false, type: 'danger', customClass: 'page-dialog__shadow' },
          confirmButtonProps: { text: '确定', round: false, type: 'success', customClass: 'page-dialog__shadow' }
        })
        .then(() => feedback.success('确认'))
        .catch(() => feedback.info('取消'))
    },
    verticalLayout() {
      dialog
        .confirm({
          title: '版本更新',
          msg: '发现新版本，是否立即更新？',
          actionLayout: 'vertical',
          confirmButtonText: '立即更新',
          cancelButtonText: '稍后再说'
        })
        .catch(noop)
    },
    singleButton() {
      dialog.show({ title: '提示', msg: '这个弹窗只有一个按钮', confirmButtonProps: '知道了', cancelButtonProps: null }).catch(noop)
    },
    multipleActions() {
      dialog
        .show({
          title: '版本更新',
          msg: '发现新版本 v2.0.0',
          actionLayout: 'vertical',
          actions: [
            { text: '立即更新', block: true, type: 'primary', click: () => feedback.success('立即更新') },
            { text: '稍后更新', type: 'info', block: true, variant: 'plain', click: () => feedback.info('稍后更新') },
            { text: '忽略此版本', block: true, click: () => feedback.info('已忽略') }
          ]
        })
        .catch(noop)
    },
    loadingButton() {
      dialog
        .show({
          title: '处理中',
          msg: '正在处理您的请求，请稍候...',
          confirmButtonProps: { text: '处理中', loading: true, disabled: true },
          cancelButtonProps: null
        })
        .catch(noop)
      schedule(() => {
        dialog.close()
        feedback.success('处理完成')
      }, 3000)
    },
    disabledButton() {
      dialog
        .show({
          title: '操作提示',
          msg: '该操作暂时不可用',
          confirmButtonProps: { text: '确定', disabled: true },
          cancelButtonProps: { text: '取消' }
        })
        .catch(noop)
    },

    // ==================== 6. 输入配置（Prompt） ====================
    promptWithPlaceholder() {
      dialog
        .prompt({ title: '请输入内容', inputProps: { placeholder: '请输入您的昵称' } })
        .then((res) => feedback.success(`输入内容：${res.value}`))
        .catch(() => feedback.info('取消输入'))
    },
    promptWithDefaultValue() {
      dialog
        .prompt({ title: '修改昵称', inputValue: '默认昵称', inputProps: { placeholder: '请输入新昵称' } })
        .then((res) => feedback.success(`新昵称：${res.value}`))
        .catch(() => feedback.info('取消修改'))
    },
    promptTextarea() {
      dialog
        .prompt({ title: '请输入反馈', textareaProps: { placeholder: '请输入您的意见或建议', maxlength: 200, showWordLimit: true } })
        .then(() => feedback.success('提交成功'))
        .catch(() => feedback.info('取消输入'))
    },
    promptWithMaxlength() {
      dialog
        .prompt({ title: '请输入验证码', inputProps: { placeholder: '请输入6位验证码', maxlength: 6 } })
        .then((res) => feedback.success(`验证码：${res.value}`))
        .catch(() => feedback.info('取消输入'))
    },
    promptRegexValidation() {
      dialog
        .prompt({
          title: '请输入内容',
          inputProps: { placeholder: '请输入至少5个字符' },
          inputPattern: /.{5,}/,
          inputError: '输入内容不能少于5个字符'
        })
        .then((res) => feedback.success(`输入内容：${res.value}`))
        .catch(() => feedback.info('取消输入'))
    },
    promptFunctionValidation() {
      dialog
        .prompt({
          title: '请输入手机号',
          inputProps: { type: 'tel', placeholder: '请输入11位手机号' },
          inputValidate: (value) => {
            if (!/^1[3-9]\d{9}$/.test(String(value))) return false
            return true
          },
          inputError: '请输入正确的手机号码'
        })
        .then((res) => feedback.success(`手机号：${res.value}`))
        .catch(() => feedback.info('取消输入'))
    },
    promptNumberInput() {
      dialog
        .prompt({ title: '请输入金额', inputProps: { type: 'number', placeholder: '请输入金额' } })
        .then((res) => feedback.success(`金额：¥${res.value}`))
        .catch(() => feedback.info('取消输入'))
    },
    promptPasswordInput() {
      dialog
        .prompt({ title: '请输入密码', inputProps: { showPassword: true, placeholder: '请输入密码' } })
        .then(() => feedback.success('密码验证成功'))
        .catch(() => feedback.info('取消输入'))
    },

    // ==================== 7. 交互功能 ====================
    withCloseButton() {
      dialog
        .confirm({ title: '系统公告', msg: '系统将于今晚22:00进行维护升级', showClose: true, closeOnClickModal: false })
        .catch((res) => feedback.info(`关闭方式：${res.action}`))
    },
    closeOnClickModal() {
      dialog.alert({ title: '点击遮罩可关闭', msg: '试试点击弹窗外的区域', closeOnClickModal: true }).catch(noop)
    },
    beforeConfirmHook() {
      dialog
        .confirm({
          title: '提示',
          msg: '是否删除？',
          beforeConfirm: () => {
            feedback.loading('删除中...')
            return new Promise<boolean>((resolve) => {
              schedule(() => {
                feedback.close()
                feedback.success('删除成功')
                resolve(true)
              }, 2000)
            })
          }
        })
        .catch(() => feedback.info('取消删除'))
    },
    asyncBeforeConfirm() {
      dialog
        .confirm({
          title: '异步验证',
          msg: '将进行异步验证，请稍候',
          beforeConfirm: () => {
            feedback.loading('验证中...')
            return new Promise<boolean>((resolve) => {
              schedule(() => {
                feedback.close()
                const isValid = Math.random() > 0.3
                if (isValid) feedback.success('验证通过')
                else feedback.error('验证失败')
                resolve(isValid)
              }, 2000)
            })
          }
        })
        .catch(() => feedback.info('取消操作'))
    },
    customZIndex() {
      dialog.alert({ title: '高层级弹窗', msg: '此弹窗的 z-index 为 9999', zIndex: 9999 }).catch(noop)
    },

    // ==================== 8. 业务场景示例 ====================
    deleteConfirm() {
      dialog
        .confirm({
          title: '删除确认',
          msg: '确定要删除这条记录吗？删除后将无法恢复。',
          icon: 'warning',
          confirmButtonText: '确认删除',
          confirmButtonProps: { type: 'danger' },
          beforeConfirm: () => {
            feedback.loading('删除中...')
            return new Promise<boolean>((resolve) => {
              schedule(() => {
                feedback.close()
                feedback.success('删除成功')
                resolve(true)
              }, 1500)
            })
          }
        })
        .then(() => console.log('删除完成'))
        .catch(() => feedback.info('取消删除'))
    },
    paymentConfirm() {
      dialog
        .confirm({
          title: '确认支付',
          msg: '您将支付 ¥99.00 元购买会员服务',
          icon: 'info',
          theme: 'text',
          actionLayout: 'vertical',
          confirmButtonText: '确认支付',
          cancelButtonText: '取消',
          beforeConfirm: () => {
            feedback.loading('支付中...')
            return new Promise<boolean>((resolve) => {
              schedule(() => {
                feedback.close()
                feedback.success('支付成功')
                resolve(true)
              }, 2000)
            })
          }
        })
        .then(() => console.log('支付成功'))
        .catch(() => feedback.info('取消支付'))
    },
    formSubmit() {
      dialog
        .prompt({
          title: '提交申请',
          msg: '请输入申请理由（不少于10个字符）',
          icon: 'info',
          textareaProps: { placeholder: '请输入申请理由', maxlength: 100, showWordLimit: true },
          inputPattern: /.{10,}/,
          inputError: '申请理由不能少于10个字符',
          confirmButtonText: '提交申请',
          beforeConfirm: () => {
            feedback.loading('提交中...')
            return new Promise<boolean>((resolve) => {
              schedule(() => {
                feedback.close()
                feedback.success('提交成功')
                resolve(true)
              }, 1500)
            })
          }
        })
        .then((res) => console.log('申请内容：', res.value))
        .catch(() => feedback.info('取消提交'))
    },
    userFeedback() {
      dialog
        .show({
          title: '反馈类型',
          msg: '请选择您要反馈的问题类型',
          icon: 'info',
          theme: 'text',
          actionLayout: 'vertical',
          actions: [
            { text: '功能建议', block: true, click: () => feedback.success('已选择：功能建议') },
            { text: '问题反馈', block: true, click: () => feedback.success('已选择：问题反馈') },
            { text: '其他', block: true, click: () => feedback.success('已选择：其他') },
            { text: '取消', block: true, click: () => feedback.info('取消') }
          ]
        })
        .catch(noop)
    },
    versionUpdate() {
      dialog
        .show({
          title: '版本更新',
          msg: '发现新版本 v2.5.0\n\n更新内容：\n1. 新增 XX 功能\n2. 优化 XX 体验\n3. 修复若干已知问题',
          icon: 'info',
          headerImage: blackMaoPath,
          actionLayout: 'vertical',
          actions: [
            {
              text: '立即更新',
              block: true,
              type: 'primary',
              click: () => {
                feedback.loading('正在更新...')
                schedule(() => {
                  feedback.close()
                  feedback.success('更新成功')
                }, 2000)
              }
            },
            { text: '稍后提醒', block: true, click: () => feedback.info('稍后提醒') },
            { text: '忽略此版本', block: true, click: () => feedback.info('已忽略') }
          ]
        })
        .catch(noop)
    },
    phoneCall() {
      dialog
        .confirm({
          title: '拨打电话',
          msg: '确认拨打 400-123-4567 吗？',
          icon: 'info',
          confirmButtonText: '立即拨打',
          beforeConfirm: () => {
            feedback.loading('正在拨打...')
            return new Promise<boolean>((resolve) => {
              schedule(() => {
                feedback.close()
                feedback.success('拨打成功')
                resolve(true)
              }, 1000)
            })
          }
        })
        .catch(() => feedback.info('取消拨打'))
    },
    addressInput() {
      dialog
        .prompt({
          title: '收货地址',
          msg: '请输入详细地址',
          textareaProps: { placeholder: '请输入街道门牌号等详细信息', maxlength: 100, showWordLimit: true },
          confirmButtonText: '保存地址'
        })
        .then((res) => {
          feedback.success('地址保存成功')
          console.log('地址：', res.value)
        })
        .catch(() => feedback.info('取消输入'))
    },
    couponReceive() {
      dialog
        .alert({
          title: '恭喜您',
          msg: '成功领取满100减20优惠券',
          icon: 'success',
          headerImage: blackMaoPath,
          confirmButtonText: '立即使用'
        })
        .then(() => feedback.success('跳转到商城'))
        .catch(noop)
    },

    // ==================== 9. 高级用法（插槽） ====================
    customSlot() {
      dialog1
        .confirm({ title: '请为我们评分' })
        .then(() => {
          dialog.alert({ title: '感谢评分', msg: `您的评分为 ${getRate()} 分`, icon: 'success' }).catch(noop)
        })
        .catch(noop)
    },
    slotHeader() {
      dialog2
        .confirm({ title: '限时活动', msg: '现在参与活动即可获得专属优惠券，机会难得，不容错过！' })
        .then(() => feedback.success('立即参与'))
        .catch(() => feedback.info('取消'))
    },
    slotTitle() {
      dialog
        .show({
          title: '会员特权',
          msg: '开通会员即可享受以下专属特权：\n\n• 免广告观看\n• 高清画质\n• 离线下载\n• 会员专属内容',
          confirmButtonProps: '立即开通',
          cancelButtonProps: '暂不开通'
        })
        .catch(noop)
    },
    slotActions() {
      dialog
        .show({
          title: '支付方式',
          msg: '请选择支付方式完成购买',
          actionLayout: 'vertical',
          actions: [
            { text: '💳 微信支付', block: true, type: 'success', click: () => feedback.success('微信支付') },
            { text: '💰 支付宝', block: true, type: 'primary', click: () => feedback.success('支付宝') },
            { text: '💵 银行卡', block: true, type: 'info', click: () => feedback.success('银行卡支付') },
            { text: '取消', block: true, click: () => feedback.info('取消') }
          ]
        })
        .catch(noop)
    },

    // ==================== 10. 开放能力（OpenType） ====================
    getPhoneNumber() {
      dialog
        .confirm({
          title: '获取手机号',
          msg: '需要获取您的手机号以便提供更好的服务',
          icon: 'info',
          confirmButtonProps: {
            text: '授权获取',
            openType: 'getPhoneNumber',
            onGetphonenumber: (detail: any) => {
              console.log('获取手机号结果:', detail)
              if (detail.errMsg === 'getPhoneNumber:ok') feedback.success('授权成功')
              else feedback.error('授权失败')
            },
            onError: (detail: any) => {
              console.error('获取手机号错误:', detail)
              feedback.error('获取失败')
            }
          } as any
        })
        .catch(noop)
    },
    getUserInfo() {
      dialog
        .confirm({
          title: '获取用户信息',
          msg: '需要获取您的昵称、头像等信息',
          icon: 'info',
          theme: 'text',
          confirmButtonProps: {
            text: '授权',
            openType: 'getUserInfo',
            lang: 'zh_CN',
            onGetuserinfo: (detail: any) => {
              console.log('用户信息:', detail)
              if (detail.errMsg === 'getUserInfo:ok') feedback.success(`欢迎 ${detail.userInfo?.nickName || '用户'}`)
              else feedback.error('授权失败')
            }
          } as any
        })
        .catch(noop)
    },
    contactService() {
      dialog
        .confirm({
          title: '联系客服',
          msg: '如有问题，请随时联系我们的客服团队',
          icon: 'info',
          confirmButtonProps: {
            text: '进入客服',
            openType: 'contact',
            sessionFrom: 'dialog-demo',
            sendMessageTitle: '咨询问题',
            sendMessagePath: '/pages/index/index',
            showMessageCard: true,
            onContact: (detail: any) => {
              console.log('客服会话:', detail)
              feedback.success('已进入客服会话')
            }
          } as any,
          cancelButtonProps: { text: '暂不需要' }
        })
        .catch(noop)
    },
    openSettings() {
      dialog
        .confirm({
          title: '需要权限',
          msg: '请在设置中开启相关权限以使用完整功能',
          icon: 'warning',
          confirmButtonProps: {
            text: '去设置',
            openType: 'openSetting',
            onOpensetting: (detail: any) => {
              console.log('打开设置结果:', detail)
              if (detail.authSetting) feedback.success('已打开设置页')
            }
          } as any
        })
        .catch(noop)
    },
    multipleOpenTypes() {
      dialog
        .show({
          title: '选择授权方式',
          msg: '请选择您要授权的信息类型',
          icon: 'info',
          theme: 'text',
          actionLayout: 'vertical',
          actions: [
            {
              text: '📱 获取手机号',
              block: true,
              type: 'primary',
              openType: 'getPhoneNumber',
              onGetphonenumber: (detail: any) => {
                console.log('手机号:', detail)
                if (detail.errMsg === 'getPhoneNumber:ok') feedback.success('手机号授权成功')
              }
            } as DialogAction,
            {
              text: '👤 获取用户信息',
              block: true,
              type: 'success',
              openType: 'getUserInfo',
              lang: 'zh_CN',
              onGetuserinfo: (detail: any) => {
                console.log('用户信息:', detail)
                if (detail.userInfo) feedback.success('用户信息获取成功')
              }
            } as DialogAction,
            {
              text: '💬 联系客服',
              block: true,
              type: 'info',
              openType: 'contact',
              sessionFrom: 'multi-dialog',
              onContact: (detail: any) => {
                console.log('客服:', detail)
                feedback.success('进入客服会话')
              }
            } as DialogAction,
            {
              text: '⚙️ 打开设置',
              block: true,
              type: 'warning',
              openType: 'openSetting',
              onOpensetting: (detail: any) => {
                console.log('设置:', detail)
                feedback.success('已打开设置页')
              }
            } as DialogAction,
            { text: '取消', block: true, click: () => feedback.info('取消授权') }
          ]
        })
        .catch(noop)
    },
    appPrivacyAuthorization() {
      dialog
        .confirm({
          title: '隐私协议同意',
          msg: 'App 端使用原生 open-type 发起隐私协议同意，需真机确认结果',
          icon: 'info',
          confirmButtonProps: {
            text: '同意并继续',
            openType: 'agreePrivacyAuthorization',
            onAgreeprivacyauthorization: (detail: any) => {
              console.log('隐私协议结果:', detail)
              if (detail?.errMsg === 'agreePrivacyAuthorization:ok') feedback.success('已同意隐私协议')
              else feedback.info('未同意隐私协议')
            }
          } as any
        })
        .catch(noop)
    }
  }

  function run(action: string) {
    const handler = actions[action]
    if (handler) handler()
  }

  function dispose() {
    for (const timer of timers) clearTimeout(timer)
    timers.clear()
  }

  return { groups: DIALOG_DEMO_GROUPS, actions, run, dispose }
}
