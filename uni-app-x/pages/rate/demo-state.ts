import { ref, type Ref } from 'vue'

/** 旧 src/subPages/rate/Index.vue 的渐变输入，原样保留。 */
export const SINGLE_GRADIENT = 'linear-gradient(180deg, rgba(255, 238, 0, 1) 0%, rgba(250, 176, 21, 1) 100%)'
export const SEGMENT_GRADIENTS = [
  'linear-gradient(180deg, rgba(255, 238, 0, 1) 0%, rgba(250, 176, 21, 1) 100%)',
  'linear-gradient(315deg, rgba(245, 34, 34, 1) 0%, rgba(255, 117, 102, 1) 100%)'
]

/** 旧示例把主题变量直接写进 active-color；x 在逻辑层解析 var(--wot-*)，三端使用同一输入。 */
export const FIRE_COLOR = 'var(--wot-red-6)'
export const THUMB_COLOR = 'var(--wot-green-6)'

/** 仅 App 展示的降级说明：渐变示例保留输入，组件以渐变首个有效颜色纯色显示。 */
export const APP_GRADIENT_NOTE = 'App 端暂不支持文字渐变：以上两个示例按渐变首个颜色纯色显示（#FFEE00 / #F52222），Web 与微信仍为渐变。'

export interface RateDemoChange {
  value: number
}

export interface RateDemo {
  basicValue: Ref<number>
  readonlyValue: Ref<number>
  disabledValue: Ref<number>
  colorValue: Ref<number>
  gradientValue: Ref<number>
  fireValue: Ref<number>
  thumbValue: Ref<number>
  sizeValue: Ref<number>
  halfValue: Ref<number>
  clearableValue: Ref<number>
  clearableHalfValue: Ref<number>
  changes: RateDemoChange[]
  handleChange: (payload: RateDemoChange) => void
}

/**
 * 复刻旧 Demo 的十一个评分初值：basic 5、readonly 3、disabled 2、color 3、双段渐变 4、
 * Fire 3、thumb 3、size 5、half 2.5、clearable 3、clearableHalf 3.5。
 * 旧 handleChange 只 console.log(value)，这里记录到内存数组，页面不再输出控制台日志；
 * 回调不修改 v-model，分数由父级接收 update:modelValue 后更新。
 */
export function createRateDemo(): RateDemo {
  const basicValue = ref<number>(5)
  const readonlyValue = ref<number>(3)
  const disabledValue = ref<number>(2)
  const colorValue = ref<number>(3)
  const gradientValue = ref<number>(4)
  const fireValue = ref<number>(3)
  const thumbValue = ref<number>(3)
  const sizeValue = ref<number>(5)
  const halfValue = ref<number>(2.5)
  const clearableValue = ref<number>(3)
  const clearableHalfValue = ref<number>(3.5)
  const changes: RateDemoChange[] = []

  return {
    basicValue,
    readonlyValue,
    disabledValue,
    colorValue,
    gradientValue,
    fireValue,
    thumbValue,
    sizeValue,
    halfValue,
    clearableValue,
    clearableHalfValue,
    changes,
    handleChange: (payload) => {
      changes.push({ value: payload.value })
    }
  }
}
