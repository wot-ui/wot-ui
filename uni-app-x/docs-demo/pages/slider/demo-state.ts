import { ref, type Ref } from 'vue'

/** 旧 src/subPages/slider/Index.vue 的数组刻度。 */
export const SLIDER_MARKS = [0, 25, 50, 75, 100]

/** 额外演示的对象刻度；文案与旧版对象 marks 文档示例一致。 */
export const SLIDER_OBJECT_MARKS: Record<number, string> = {
  0: '0%',
  25: '25%',
  50: '50%',
  75: '75%',
  100: '100%'
}

export interface SliderDemo {
  basicValue: Ref<number>
  rangeValue: Ref<number[]>
  disabledValue: Ref<number>
  extremeValue: Ref<number>
  capsuleValue: Ref<number>
  stepValue: Ref<number>
  limitValue: Ref<number>
  marksValue: Ref<number>
  marksCapsuleValue: Ref<number>
  verticalValue: Ref<number>
  verticalExtremeValue: Ref<number>
  verticalRangeValue: Ref<number[]>
  verticalMarksValue: Ref<number>
  verticalCapsuleValue: Ref<number>
  verticalCapsuleRangeValue: Ref<number[]>
  verticalCapsuleMarksValue: Ref<number>
  objectMarksValue: Ref<number>
  decimalValue: Ref<number>
  probeValue: Ref<number>
  probeWidth: Ref<string>
  cancelValue: Ref<number>
  toggleProbeWidth: () => void
}

/**
 * 复刻旧 Demo 十六个正式初值，并在其后追加对象 marks、小数步长与零尺寸诊断初值。
 * 正式示例：30、[20,60]、70、25、65、30、5、50、50、30、25、[20,60]、50、65、[20,60]、50。
 */
export function createSliderDemo(): SliderDemo {
  const basicValue = ref<number>(30)
  const rangeValue = ref<number[]>([20, 60])
  const disabledValue = ref<number>(70)

  const extremeValue = ref<number>(25)
  const capsuleValue = ref<number>(65)
  const stepValue = ref<number>(30)
  const limitValue = ref<number>(5)
  const marksValue = ref<number>(50)
  const marksCapsuleValue = ref<number>(50)

  const verticalValue = ref<number>(30)
  const verticalExtremeValue = ref<number>(25)
  const verticalRangeValue = ref<number[]>([20, 60])
  const verticalMarksValue = ref<number>(50)
  const verticalCapsuleValue = ref<number>(65)
  const verticalCapsuleRangeValue = ref<number[]>([20, 60])
  const verticalCapsuleMarksValue = ref<number>(50)

  /** 正式示例之后的诊断初值。 */
  const objectMarksValue = ref<number>(40)
  const decimalValue = ref<number>(0.3)
  const probeValue = ref<number>(30)
  const probeWidth = ref<string>('100%')
  const cancelValue = ref<number>(40)

  /** 诊断用：在 0 宽度与正常宽度之间切换；宽度变化不会自动重测，需要显式 initSlider()。 */
  function toggleProbeWidth() {
    probeWidth.value = probeWidth.value === '0%' ? '100%' : '0%'
  }

  return {
    basicValue,
    rangeValue,
    disabledValue,
    extremeValue,
    capsuleValue,
    stepValue,
    limitValue,
    marksValue,
    marksCapsuleValue,
    verticalValue,
    verticalExtremeValue,
    verticalRangeValue,
    verticalMarksValue,
    verticalCapsuleValue,
    verticalCapsuleRangeValue,
    verticalCapsuleMarksValue,
    objectMarksValue,
    decimalValue,
    probeValue,
    probeWidth,
    cancelValue,
    toggleProbeWidth
  }
}
