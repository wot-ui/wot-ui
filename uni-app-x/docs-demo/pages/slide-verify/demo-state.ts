import type { ResolvedTheme } from '../../uni_modules/wot-ui-x/styles/theme'
import type { Toast } from '../../uni_modules/wot-ui-x/components/wd-toast/types'

/** 旧 src/subPages/slideVerify/Index.vue 的自定义文案示例参数。 */
export const SLIDE_VERIFY_DEMO_TEXT = '请拖动滑块'
export const SLIDE_VERIFY_DEMO_SUCCESS_TEXT = '验证成功'
/** 旧示例的容错范围。 */
export const SLIDE_VERIFY_DEMO_TOLERANCE = 20
/** 旧插槽示例的四个插槽文案，裸文字在 x 中必须放在 text 内。 */
export const SLIDE_VERIFY_SLOT_TEXT = '滑动验证'
export const SLIDE_VERIFY_SLOT_SUCCESS_TEXT = '验证通过'
export const SLIDE_VERIFY_SLOT_ICON_TEXT = 'drag'
export const SLIDE_VERIFY_SLOT_SUCCESS_ICON_TEXT = 'OK'

/** 旧页 Toast 反馈文案，取自旧库中文 locale。 */
export const SLIDE_VERIFY_FEEDBACK = {
  success: '验证成功',
  fail: '验证失败，请重试',
  reset: '已重置'
} as const

export interface SlideVerifyDemoColors {
  background: string
  activeBackground: string
}

/**
 * 旧示例写的是 `var(--wot-primary-1, #E8F4FF)` / `var(--wot-primary-5, #4D94FF)`。
 * x 原生样式不接受以 var 为值的属性，这里取当前主题解析后的具体颜色：
 * 浅色为 blue-1/blue-5，暗色跟随主题变化；局部覆盖不进公共令牌。
 */
export function resolveSlideVerifyDemoColors(tokens: ResolvedTheme): SlideVerifyDemoColors {
  return {
    background: tokens['primary-1'],
    activeBackground: tokens['primary-5']
  }
}

/** 旧页三个反馈：成功/失败/重置；Toast 是 x 已有实现，只读复用。 */
export function createSlideVerifyFeedback(toast: Toast) {
  return {
    handleSuccess: () => toast.success(SLIDE_VERIFY_FEEDBACK.success),
    handleFail: () => toast.error(SLIDE_VERIFY_FEEDBACK.fail),
    showResetToast: () => toast.info(SLIDE_VERIFY_FEEDBACK.reset)
  }
}
